/* ============================================================
 * Toneviz 新版框架 · 流程控制（测试语料示范系统）
 * ------------------------------------------------------------
 * 场景序列：
 *   个人信息 → 前测 → 二维码 →
 *   [词语(纯文字) → 开始训练确认(整屏只有按钮) → 第1轮(15s) → 第2轮(15s) → 第3轮(15s) → 第4轮(15s) → 下一个词] × N 词
 *   → 训练结束 → 后测 → 全部结束
 * 注：跟读说明页已按老师要求去掉，不出现在学生页面。
 * 语音：真人录音优先；未提供的页面用浏览器语音合成朗读中意双语稿。
 * 录制：点“进入系统”时申请摄像头+麦克风权限，全程 MediaRecorder 录制；
 *       最后一页可下载视频（文件名按个人信息自动生成）。
 * ============================================================ */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const qs = new URLSearchParams(location.search);
  const PREVIEW = qs.get('preview') === '1';
  const NO_TTS = qs.get('notts') === '1';
  const COUNT = (function () {
    const n = parseInt(qs.get('t'), 10);
    return n > 0 ? n : FRAMEWORK.countSeconds;
  })();
  const L = FRAMEWORK.LABEL;
  const ORDER_ID = qs.get('order') || qs.get('session') || '';
  const BE = window.FRAMEWORK_BACKEND || null;

  /* 后台日志：所有写操作都吞掉错误，绝不阻断学生流程 */
  function logEvent(event, detail) {
    if (BE && BE.enabled) BE.log(event, detail);
  }

  let words = [], sequence = [], current = -1;
  let timerId = null, renderToken = 0;
  const profile = { name: '', group: '', session: '' };
  const audioPool = {};

  /* ---------- 录制状态 ---------- */
  const rec = {
    stream: null, recorder: null, chunks: [],
    url: null, blob: null, mime: '', ready: false, bytes: 0,
    error: '', onStop: null, started: false,
    key: '', saved: false, seq: 0
  };

  /* 链接号 → 录音版本性别：T1/T2/T5 男声，T3/T4/T6 女声（高变异训练）
     优先取 content.js 的 voiceBySession 表；兜底逻辑与该表保持一致 */
  function voiceFor(session) {
    const s = String(session || ORDER_ID || profile.session || '').toUpperCase();
    if (FRAMEWORK.voiceBySession[s]) return FRAMEWORK.voiceBySession[s];
    const MALE_SESSIONS = { T1: 1, T2: 1, T5: 1 };
    if (MALE_SESSIONS[s]) return 'male';
    const m = s.match(/T([1-6])/);
    if (m) return MALE_SESSIONS['T' + m[1]] ? 'male' : 'female';
    return 'female';
  }

  /* 用信息页填写的内容替换文件名占位符 */
  function resolveRule(rule) {
    return String(rule)
      .replace('{姓名}', profile.name || '')
      .replace('{组别}', profile.group || '')
      .replace('{次数}', profile.session || ORDER_ID || 'T?')
      .replace('{日期}', new Date().toISOString().slice(0, 10));
  }

  function bi(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return (obj.zh || '') + '\n' + (obj.it || '');
  }
  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined ? vars[k] : m;
    });
  }

  /* ---------- 词表 ---------- */
  function activeWords() {
    return (qs.get('set') || FRAMEWORK.set) === 'main'
      ? FRAMEWORK.mainWords : FRAMEWORK.testWords;
  }

  /* ---------- 场景序列 ---------- */
  function buildSequence() {
    words = activeWords();
    const seq = [
      { type: 'profile', label: L.scene.profile },
      { type: 'pre', label: L.scene.pre, key: 'pre' },
      { type: 'qr', label: L.scene.qr, key: 'qr' }
    ];
    words.forEach(function (w, i) {
      seq.push({
        type: 'word', key: 'word', word: w, wi: i,
        label: fmt(L.scene.word, { n: i + 1, t: words.length })
      });
      seq.push({ type: 'startTrain', label: L.scene.startTrain, key: 'round1' });
      for (let r = 1; r <= 4; r++) {
        seq.push({
          type: 'round' + r, key: 'round' + r, word: w, wi: i, round: r, timed: true,
          skipVoice: (r === 1),
          label: fmt(L.scene.round, { n: r, w: w.text })
        });
      }
      seq.push({
        type: 'next', key: 'next', last: i === words.length - 1, label: L.scene.next
      });
    });
    seq.push({ type: 'trainDone', label: L.scene.trainDone, key: 'trainDone' });
    seq.push({ type: 'post', label: L.scene.post, key: 'post' });
    seq.push({ type: 'end', label: L.scene.end, key: 'end' });
    return seq;
  }

  /* ---------- 音频：预加载 + 自动播放 ---------- */
  function preloadAudio() {
    const A = FRAMEWORK.ASSETS.audio;
    Object.keys(A).forEach(function (k) {
      if (!A[k]) return;
      const a = new Audio('assets/' + A[k]);
      a.preload = 'auto';
      a.load();
      audioPool[k] = a;
    });
  }

  function speakBilingual(text, token, onEnded) {
    if (!('speechSynthesis' in window) || NO_TTS || !FRAMEWORK.useTTS || !text) {
      if (onEnded) onEnded();
      return;
    }
    window.speechSynthesis.cancel();
    const lines = String(text).split('\n');
    const zh = lines[0] || '';
    const it = lines[1] || '';
    let finished = false;
    function done() {
      if (finished || token !== renderToken) return;
      finished = true;
      if (onEnded) onEnded();
    }
    function say(t, lang, next) {
      if (!t) { if (next) next(); else done(); return; }
      const u = new SpeechSynthesisUtterance(t);
      u.lang = lang;
      u.rate = 0.95;
      u.onend = next || done;
      u.onerror = next || done;
      window.speechSynthesis.speak(u);
    }
    say(zh, 'zh-CN', function () { say(it, 'it-IT', done); });
    setTimeout(done, 8000);
  }

  function playKey(key, token, onEnded) {
    stopAllAudio();
    const a = audioPool[key];
    const script = bi(FRAMEWORK.SCRIPT[key]);
    if (a) {
      try {
        a.currentTime = 0;
        a.onended = onEnded || null;
        const p = a.play();
        if (p && p.catch) p.catch(function () {
          speakBilingual(script, token, onEnded);
        });
      } catch (e) {
        speakBilingual(script, token, onEnded);
      }
      return;
    }
    speakBilingual(script, token, onEnded);
  }

  function stopAllAudio() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    Object.keys(audioPool).forEach(function (k) {
      try { audioPool[k].pause(); audioPool[k].onended = null; } catch (e) {}
    });
  }

  /* ---------- 本地备份（IndexedDB）：边录边存，下载失败也不丢 ---------- */
  const RECDB = { name: 'toneviz_v2_rec', ver: 1, chunks: 'chunks', meta: 'meta', db: null };

  function recDb() {
    if (RECDB.db) return Promise.resolve(RECDB.db);
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      const req = indexedDB.open(RECDB.name, RECDB.ver);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(RECDB.chunks)) db.createObjectStore(RECDB.chunks, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(RECDB.meta)) db.createObjectStore(RECDB.meta, { keyPath: 'key' });
      };
      req.onsuccess = function () { RECDB.db = req.result; resolve(RECDB.db); };
      req.onerror = function () { reject(req.error || new Error('idb-open')); };
    });
  }
  function idbTx(store, mode, fn) {
    return recDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(store, mode);
        const out = fn(tx.objectStore(store));
        tx.oncomplete = function () { resolve(out && out.result !== undefined ? out.result : true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }
  function idbPut(store, val) { return idbTx(store, 'readwrite', function (s) { return s.put(val); }).catch(function () { return false; }); }
  function idbGet(store, key) { return idbTx(store, 'readonly', function (s) { return s.get(key); }).catch(function () { return null; }); }
  function idbAll(store) { return idbTx(store, 'readonly', function (s) { return s.getAll(); }).catch(function () { return []; }); }
  function idbDropChunks(key) {
    return idbAll(RECDB.chunks).then(function (list) {
      const mine = (list || []).filter(function (x) { return x.key === key; });
      return Promise.all(mine.map(function (x) { return idbTx(RECDB.chunks, 'readwrite', function (s) { return s.delete(x.id); }).catch(function () {}); }));
    }).catch(function () {});
  }
  /* 每次录制用一个独立编号，互不覆盖；刷新/重开也不会把上一段备份冲掉 */
  function newRecKey() { return String(ORDER_ID || 'NA') + '|' + Date.now(); }
  function findLatestUnsaved() {
    return idbAll(RECDB.meta).then(function (list) {
      const pend = (list || []).filter(function (m) { return m && !m.saved && m.bytes > 0; });
      pend.sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); });
      return pend[0] || null;
    }).catch(function () { return null; });
  }
  /* 超过 7 天的旧备份自动清掉，避免占满学生电脑 */
  function pruneOldBackups() {
    const cut = Date.now() - 7 * 86400000;
    idbAll(RECDB.meta).then(function (list) {
      (list || []).forEach(function (m) {
        if (!m || !m.time) return;
        const t = Date.parse(m.time);
        if (!isNaN(t) && t < cut) {
          idbDropChunks(m.key);
          idbTx(RECDB.meta, 'readwrite', function (s) { return s.delete(m.key); }).catch(function () {});
        }
      });
    }).catch(function () {});
  }

  let recKey = '', metaCache = null;
  function persistChunk(blob) {
    if (!recKey) recKey = recKeyOf();
    rec.seq += 1;
    idbPut(RECDB.chunks, { id: recKey + '#' + (Date.now()) + '_' + rec.seq, key: recKey, seq: rec.seq, blob: blob });
    // 元数据跟着更新，找回横幅才能显示真实大小
    if (metaCache) {
      metaCache.bytes = rec.bytes; metaCache.chan = rec.seq; metaCache.time = new Date().toISOString();
      idbPut(RECDB.meta, metaCache);
      pruneOldBackups();
    }
  }
  function persistMeta(extra) {
    if (!recKey) recKey = recKeyOf();
    const meta = {
      key: recKey, filename: videoFilename(), mime: rec.mime, bytes: rec.bytes,
      name: profile.name || '', group: profile.group || '', order: ORDER_ID || '',
      saved: false, time: new Date().toISOString()
    };
    if (extra) Object.keys(extra).forEach(function (k) { meta[k] = extra[k]; });
    rec.key = recKey;
    metaCache = meta;
    return idbPut(RECDB.meta, meta).then(function () { return meta; });
  }
  function loadBackup(key) {
    return Promise.all([idbGet(RECDB.meta, key), idbAll(RECDB.chunks)]).then(function (r) {
      const meta = r[0];
      const mine = (r[1] || []).filter(function (x) { return x.key === key; })
        .sort(function (a, b) { return a.seq - b.seq; });
      if (!meta || !mine.length) return null;
      const blob = new Blob(mine.map(function (x) { return x.blob; }), { type: meta.mime || 'video/webm' });
      return { meta: meta, blob: blob };
    }).catch(function () { return null; });
  }
  function adoptBackup(bk) {
    if (!bk) return false;
    rec.blob = bk.blob; rec.bytes = bk.blob.size;
    rec.mime = bk.meta.mime || rec.mime;
    rec.url = URL.createObjectURL(bk.blob);
    rec.ready = true; rec.key = bk.meta.key; rec.saved = !!bk.meta.saved;
    if (bk.meta.filename) rec.filename = bk.meta.filename;
    return true;
  }

  /* ---------- 摄像头 + 麦克风录制 ---------- */
  function updateRecUi() {
    const box = $('recStatus'), txt = $('recText'), pv = $('recPreview');
    if (!box) return;
    if (rec.started && rec.recorder && rec.recorder.state === 'recording') {
      box.hidden = false;
      box.className = 'rec-status on';
      txt.textContent = L.rec.on;
      if (pv && rec.stream && pv.srcObject !== rec.stream) pv.srcObject = rec.stream;
      if (pv) pv.hidden = false;
    } else if (rec.url) {
      box.hidden = false;
      box.className = 'rec-status done';
      txt.textContent = L.rec.ready;
      if (pv) pv.hidden = true;
    } else {
      box.hidden = true;
    }
  }

  /* 把已收到的分片收尾成可下载的视频；录制被系统中断时用它兜底 */
  function finalizeChunks() {
    if (!rec.url) {
      try {
        if (rec.chunks.length) {
          rec.blob = new Blob(rec.chunks, { type: rec.mime });
          rec.url = URL.createObjectURL(rec.blob);
          rec.ready = true;
          try { persistMeta(); } catch (e) {}
        } else {
          rec.error = 'empty';
        }
      } catch (e) {
        rec.error = 'failed';
      }
    }
    updateRecUi();
    const cb = rec.onStop;
    rec.onStop = null;
    if (cb) cb();
  }

  function startRecording() {
    updateRecUi();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === 'undefined') {
      rec.error = 'unsupported';
      return Promise.resolve(false);
    }
    let p;
    try {
      p = navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true
      });
    } catch (e) {
      rec.error = 'denied';
      return Promise.resolve(false);
    }
    return Promise.resolve(p).then(function (stream) {
      rec.stream = stream;
      const candidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4'
      ];
      let mime = '';
      for (let i = 0; i < candidates.length; i++) {
        try {
          if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(candidates[i])) {
            mime = candidates[i];
            break;
          }
        } catch (e) {}
      }
      const rcfg = FRAMEWORK.record || {};
      const mopts = {};
      if (mime) mopts.mimeType = mime;
      if (rcfg.videoBitsPerSecond) mopts.videoBitsPerSecond = rcfg.videoBitsPerSecond;
      if (rcfg.audioBitsPerSecond) mopts.audioBitsPerSecond = rcfg.audioBitsPerSecond;
      let mr;
      try { mr = new MediaRecorder(stream, mopts); }
      catch (e) {
        try { mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); }
        catch (e2) { mr = new MediaRecorder(stream); mime = ''; }
      }
      rec.mime = mime || mr.mimeType || 'video/webm';
      rec.chunks = []; rec.seq = 0; rec.blob = null; rec.saved = false;
      recKey = newRecKey();
      metaCache = { key: recKey, filename: videoFilename(), mime: rec.mime, bytes: 0,
        name: profile.name || '', group: profile.group || '', order: ORDER_ID || '',
        saved: false, time: new Date().toISOString() };
      idbPut(RECDB.meta, metaCache);
      mr.ondataavailable = function (e) {
        if (e.data && e.data.size) {
          rec.chunks.push(e.data); rec.bytes += e.data.size;
          // 边录边备份到浏览器本地：下载失败、页面被关或浏览器崩溃也能找回
          try { persistChunk(e.data); } catch (err) {}
        }
      };
      mr.onerror = function () {
        rec.error = 'failed';
        logEvent('录制异常', '词序 ' + ORDER_ID + ' / 类型 ' + rec.mime +
          ' / 已收 ' + rec.chunks.length + ' 块 ' + rec.bytes + ' 字节');
      };
      // 手机锁屏、切后台或权限被收回时，系统可能先关掉轨道再停录制：
      // 主动 stop，让已有分片立即落成一个可下载的视频。
      stream.getTracks().forEach(function (track) {
        track.addEventListener('ended', function () {
          if (rec.recorder && rec.recorder.state === 'recording') {
            try { rec.recorder.stop(); } catch (e) {}
          }
        });
      });
      mr.onstop = function () { finalizeChunks(); };
      mr.start(5000);
      rec.recorder = mr;
      rec.started = true;
      updateRecUi();
      return true;
    }).catch(function () {
      rec.error = 'denied';
      updateRecUi();
      return false;
    });
  }

  function stopRecording(done) {
    if (!rec.recorder) { finalizeChunks(); if (done) done(); return; }
    if (rec.recorder.state === 'inactive') {
      // 手机上 MediaRecorder 可能已自行停止且 onstop 不再触发：
      // 直接用现有分片收尾，避免下载按钮永远停在「视频保存中」。
      finalizeChunks();
      if (done) done();
      return;
    }
    rec.onStop = done || null;
    try { rec.recorder.stop(); }
    catch (e) { finalizeChunks(); if (done) done(); }
  }

  function videoFilename() {
    const ext = String(rec.mime).indexOf('mp4') >= 0 ? '.mp4' : '.webm';
    return resolveRule(FRAMEWORK.fileRule.video) + ext;
  }

  /* 复制上传链接：优先 Clipboard API，失败则选中文字让用户手动复制 */
  function copyUploadLink(token) {
    const u = FRAMEWORK.uploadUrl || '';
    const box = $('uploadCopied');
    const show = function (msg, ok) {
      if (!box) return;
      box.textContent = msg;
      box.className = 'upload-copied ' + (ok ? 'ok' : 'err');
      box.hidden = false;
      if (token === renderToken) {
        setTimeout(function () { box.hidden = true; }, 4000);
      }
    };
    const fallback = function () {
      const el = $('uploadLink');
      if (el && window.getSelection && document.createRange) {
        try {
          const r = document.createRange(); r.selectNodeContents(el);
          const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        } catch (e) {}
      }
      show(L.upload.fail, false);
    };
    if (navigator.clipboard && navigator.clipboard.writeText && u) {
      navigator.clipboard.writeText(u).then(function () { show(L.upload.copied, true); }).catch(fallback);
    } else {
      fallback();
    }
  }

  /* 下载按钮下方的双语反馈：成功显示文件名与下载栏位置，失败说明原因 */
  function showDlTip(text, kind) {
    const btn = document.getElementById('btnDownloadVideo');
    if (!btn) return;
    let tip = document.getElementById('dlTip');
    if (!tip) {
      tip = document.createElement('p');
      tip.id = 'dlTip';
      btn.parentNode.appendChild(tip);
    }
    tip.className = 'dl-tip ' + (kind === 'ok' ? 'ok' : 'err');
    tip.style.whiteSpace = 'pre-line';
    tip.textContent = text;
  }

  function fmtSize(n) {
    n = Number(n) || 0;
    if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB';
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function dlProgress(pct) {
    const wrap = document.getElementById('dlProgress');
    if (!wrap) return;
    wrap.hidden = false;
    const bar = wrap.firstElementChild;
    if (bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  /* 把 blob 分块写进学生选好的文件，边写边报进度 */
  function writeBlobToHandle(handle, blob) {
    const SLICE = 4 * 1024 * 1024;
    let off = 0;
    return handle.createWritable().then(function (w) {
      function step() {
        if (off >= blob.size) return w.close();
        const part = blob.slice(off, Math.min(off + SLICE, blob.size));
        return w.write(part).then(function () {
          off += part.size;
          const pct = blob.size ? Math.round(off / blob.size * 100) : 100;
          dlProgress(pct);
          const tip = document.getElementById('dlTip');
          if (tip) { tip.className = 'dl-tip ok'; tip.textContent = L.dl.saving.split('{pct}').join(pct); }
          return step();
        });
      }
      return step();
    });
  }

  function legacyDownload(name) {
    if (!rec.url) return false;
    const a = document.createElement('a');
    a.href = rec.url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  function downloadVideo() {
    if (!rec.url) {
      // 录过但没拿到数据 → 保留「录制中断」的具体原因；其余情况给通用提示
      const lost = rec.error === 'empty' || rec.error === 'failed';
      showDlTip(lost ? L.dl.lost : L.dl.noVideo, 'err');
      return;
    }
    const name = videoFilename();
    const blob = rec.blob;
    dlProgress(0);

    // 首选：让学生选保存位置，直接写入磁盘（不走浏览器下载栏，不会一直卡在 downloading）
    if (blob && window.showSaveFilePicker) {
      window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'Video', accept: { 'video/webm': ['.webm'], 'video/mp4': ['.mp4'] } }]
      }).then(function (handle) {
        return writeBlobToHandle(handle, blob);
      }).then(function () {
        rec.saved = true;
        markSavedInDb(name);
        dlProgress(100);
        showDlTip(L.dl.saved.split('{name}').join(name).split('{size}').join(fmtSize(blob.size)), 'ok');
        logEvent('下载录屏视频(直存)', name + ' / ' + blob.size + ' bytes');
      }).catch(function (err) {
        if (err && err.name === 'AbortError') {
          showDlTip(L.dl.cancel, 'err');
          return;
        }
        // 直存失败（磁盘满、权限、浏览器限制）→ 退回下载栏方式，并说明视频仍有本地备份
        if (legacyDownload(name)) {
          showDlTip(L.dl.started.split('{name}').join(name), 'ok');
        } else {
          showDlTip(L.dl.saveFail.split('{msg}').join((err && err.message) || 'unknown'), 'err');
        }
      });
      return;
    }

    // 不支持直存的浏览器（Safari/Firefox 等）：退回下载栏
    if (legacyDownload(name)) {
      showDlTip(L.dl.started.split('{name}').join(name), 'ok');
    }
    logEvent('下载录屏视频', name);
  }

  function markSavedInDb(name, onlyKey) {
    const k = onlyKey || rec.key || recKey;
    return idbGet(RECDB.meta, k).then(function (meta) {
      if (!meta) return null;
      meta.saved = true;
      meta.savedName = name || meta.filename;
      meta.savedTime = new Date().toISOString();
      return idbPut(RECDB.meta, meta);
    }).catch(function () {});
  }

  /* ---------- 上次没保存成功的录屏：启动时找回 ---------- */
  function checkLeftoverBackup() {
    findLatestUnsaved().then(function (meta) {
      if (meta) showRecoverBanner(meta);
    }).catch(function () {});
  }

  function showRecoverBanner(meta) {
    if (document.getElementById('recBanner')) return;
    const t = String(meta.time || '').replace('T', ' ').slice(0, 16);
    const bar = document.createElement('div');
    bar.id = 'recBanner';
    bar.className = 'rec-banner';
    bar.innerHTML =
      '<div class="rb-text">' +
        L.recover.title.split('{name}').join(meta.name || meta.filename || '')
          .split('{size}').join(fmtSize(meta.bytes)).split('{time}').join(t) +
      '</div>' +
      '<button type="button" class="rb-save" id="rbSave">' + L.recover.save + '</button>' +
      '<button type="button" class="rb-drop" id="rbDrop">' + L.recover.discard + '</button>';
    document.body.appendChild(bar);

    document.getElementById('rbSave').addEventListener('click', function () {
      const btn = this;
      btn.disabled = true;
      loadBackup(meta.key).then(function (bk) {
        if (!bk || !bk.blob || !bk.blob.size) { btn.disabled = false; bar.remove(); return; }
        bar.remove();
        saveBackupDirect(bk.meta, bk.blob);
      });
    });
    document.getElementById('rbDrop').addEventListener('click', function () {
      idbDropChunks(meta.key);
      idbTx(RECDB.meta, 'readwrite', function (s) { return s.delete(meta.key); }).catch(function () {});
      bar.remove();
    });
  }

  /* 横幅里直接保存：用同一个直存流程，不依赖流程走到了末页 */
  function saveBackupDirect(meta, blob) {
    const name = meta.filename || ('toneviz_' + Date.now() + '.webm');
    if (window.showSaveFilePicker) {
      window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'Video', accept: { 'video/webm': ['.webm'], 'video/mp4': ['.mp4'] } }]
      }).then(function (handle) {
        return writeBlobToHandle(handle, blob);
      }).then(function () {
        markSavedInDb(name, meta.key);
        alert(L.recover.done);
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (legacyDownload(name)) alert(L.dl.started.split('{name}').join(name));
      });
      return;
    }
    if (legacyDownload(name)) alert(L.dl.started.split('{name}').join(name));
  }

  /* 末页发现没有视频：先看浏览器本地有没有备份，有就直接接上 */
  function tryRestoreBackup(dl, token) {
    findLatestUnsaved().then(function (meta) {
      return meta ? loadBackup(meta.key) : null;
    }).then(function (bk) {
      if (token !== renderToken) return;
      if (!bk || !adoptBackup(bk)) { dl.disabled = true; return; }
      dl.disabled = false;
      dl.textContent = L.btn.downloadVideo;
      showDlTip(L.dl.recovered.split('{size}').join(fmtSize(rec.bytes)), 'ok');
    }).catch(function () {
      /* 末页不再显示“视频未能保存”长提示 */
    });
  }

  /* ---------- 倒计时 ---------- */
  function clearTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    $('timerBadge').hidden = true;
  }
  function startTimer(sec, onDone, token) {
    clearTimer();
    let left = sec;
    const badge = $('timerBadge');
    badge.hidden = false;
    badge.textContent = left;
    timerId = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearTimer();
        if (token === undefined || token === renderToken) onDone();
      } else {
        badge.textContent = left;
      }
    }, 1000);
  }

  /* ---------- 占位块 / 图片 ---------- */
  function slotHtml(label, sub) {
    return '<div class="slot"><div class="slot-inner"><span class="slot-title">' + label +
      '</span><span class="slot-sub">' + (sub || '待提供素材 / Materiale da fornire') + '</span></div></div>';
  }
  function mediaHtml(src, label, sub) {
    return src
      ? '<div class="media"><img src="assets/' + src + '" alt="' + label + '"></div>'
      : slotHtml(label, sub);
  }

  /* ---------- 按钮 ---------- */
  function addBtn(text, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls || 'btn-main';
    b.textContent = text;
    b.addEventListener('click', onClick || next);
    $('actions').appendChild(b);
    return b;
  }

  /* ---------- 渲染 ---------- */
  /* 场景 → 后台事件名 */
  const SCENE_EVENT = {
    pre: '前测词表', qr: '进入Toneviz', word: '词语讲解',
    startTrain: '开始训练', trainDone: '训练完成', post: '后测词表', end: '全部结束'
  };

  function render(sc) {
    const token = ++renderToken;
    const scene = $('scene'), actions = $('actions'), bottom = $('bottom');

    /* 后台埋点：每个场景进入都记录（倒计时轮次自动流转也覆盖） */
    let ev = SCENE_EVENT[sc.type];
    let detail = '';
    if (sc.type === 'word') detail = '第 ' + (sc.wi + 1) + ' 词：' + sc.word.text;
    else if (/^round[1-4]$/.test(sc.type)) {
      ev = '第' + sc.round + '轮练习';
      detail = '第 ' + (sc.wi + 1) + ' 词：' + sc.word.text;
    } else if (sc.type === 'next') {
      ev = sc.last ? '最后一个词完成' : '下一个词';
    }
    if (ev) logEvent(ev, detail);

    scene.innerHTML = '';
    actions.innerHTML = '';
    clearTimer();
    stopAllAudio();

    const isStart = (sc.type === 'startTrain');
    bottom.hidden = (sc.type === 'next' || sc.type === 'profile' || isStart);
    bottom.classList.toggle('end-only', sc.type === 'end');
    $('topbar').hidden = isStart;
    $('sceneLabel').textContent = sc.label || '';
    $('progress').textContent = (current + 1) + ' / ' + sequence.length;
    $('scriptText').textContent = bi(FRAMEWORK.SCRIPT[sc.key]);

    const aSrc = FRAMEWORK.ASSETS.audio[sc.key] || '';
    const tag = $('audioTag');
    tag.hidden = !PREVIEW;
    if (aSrc) {
      tag.textContent = L.audioOn;
      tag.className = 'audio-tag ok';
    } else if (FRAMEWORK.useTTS && !NO_TTS && FRAMEWORK.SCRIPT[sc.key]) {
      tag.textContent = L.audioTTS;
      tag.className = 'audio-tag ok';
    } else {
      tag.textContent = L.audioOff + (FRAMEWORK.SLOT_LABEL.audio[sc.key] || sc.key);
      tag.className = 'audio-tag wait';
    }

    const IMG = FRAMEWORK.ASSETS.image;
    const SL = FRAMEWORK.SLOT_LABEL.image;
    const order = ORDER_ID || 'T?';

    if (sc.type === 'profile') {
      const f = FRAMEWORK.profile;
      const rows = f.fields.map(function (field) {
        let ctrl;
        if (field.type === 'select') {
          const opts = field.options.map(function (o) {
            const val = (typeof o === 'string') ? o : o.value;
            const lab = (typeof o === 'string') ? o : o.label;
            return '<option value="' + val + '">' + lab + '</option>';
          }).join('');
          ctrl = '<select id="pf-' + field.key + '"><option value="">—</option>' + opts + '</select>';
        } else if (field.type === 'auto') {
          // 训练次数由链接 order 自动匹配，学生不可选择/修改
          const av = ORDER_ID || '';
          const mm = /^T(\d+)$/.exec(av);
          const show = av === 'TEST' ? 'TEST / 测试'
            : (mm ? av + ' / 第' + parseInt(mm[1], 10) + '次' : (av || '—'));
          ctrl = '<div class="pf-auto" id="pf-' + field.key +
            '" data-value="' + av + '">' + show + '</div>';
        } else {
          ctrl = '<input id="pf-' + field.key + '" type="text" placeholder="' +
            (field.placeholder || '') + '">';
        }
        return '<div class="pf-row"><label for="pf-' + field.key + '">' +
          field.label + '</label>' + ctrl + '</div>';
      }).join('');
      scene.innerHTML = '<div class="profile-card"><h2>' + f.title + '</h2>' +
        '<p>' + f.hint + '</p>' + rows +
        '<div class="pf-error" id="pfError" hidden>' + f.error + '</div>' +
        '<button type="button" class="btn-next" id="pfSubmit">' + L.btn.submit + '</button></div>';
      $('pfSubmit').addEventListener('click', function () {
        let ok = true;
        f.fields.forEach(function (field) {
          if (field.type === 'auto') {
            profile[field.key] = ORDER_ID || '';
            return;
          }
          const el = $('pf-' + field.key);
          profile[field.key] = (el && el.value || '').trim();
          if (field.required && !profile[field.key]) ok = false;
        });
        if (!ok) { $('pfError').hidden = false; return; }
        if (BE) {
          BE.initSession(profile, profile.session || ORDER_ID,
            words.map(function (w) { return w.text; }).join(' / '));
        }
        logEvent('进入系统', '姓名 ' + profile.name + ' / 组别 ' + profile.group +
          ' / 次数 ' + (profile.session || ORDER_ID) + ' / 词序 ' + ORDER_ID);
        next();
      });
    }

    else if (sc.type === 'pre' || sc.type === 'post') {
      const list = (sc.type === 'pre'
        ? (FRAMEWORK.preWords.length ? FRAMEWORK.preWords : words)
        : (FRAMEWORK.postWords.length ? FRAMEWORK.postWords : words));
      // 前测 / 后测：无调拼音
      const rows = list.map(function (w, i) {
        return '<div class="wl-row"><span class="wl-n">' + (i + 1) + '.</span>' +
          '<span class="wl-cn">' + w.text + '</span><span class="wl-py">' + (w.pinyin || '') + '</span>' +
          '<span class="wl-it">' + (w.it || '') + '</span></div>';
      }).join('');
      scene.innerHTML = '<div class="wordlist-wrap' + (list.length > 6 ? ' dense' : '') + '">' +
        '<div class="wordlist">' + rows + '</div>' +
        '<div class="fnbox"><span class="fn-label">' + L.fnLabel[sc.type] + '</span><code>' +
        resolveRule(FRAMEWORK.fileRule[sc.type]) + '</code></div></div>';
      addBtn(L.btn.next);
    }

    else if (sc.type === 'qr') {
      // 高变异训练：按 order 分流二维码与链接（T1/T2/T5 男声，T3/T4/T6 女声），TEST 用示范码
      const sess = String(ORDER_ID || profile.session || '').toUpperCase();
      const qrImg = (FRAMEWORK.ASSETS.image.qrBySession || {})[sess] || IMG.qr;
      const qrLink = (FRAMEWORK.linkBySession || {})[sess] || FRAMEWORK.link;
      scene.innerHTML = '<div class="qr-wrap">' +
        mediaHtml(qrImg, SL.qr, '建议：方形 PNG，白底黑码 / PNG quadrato, fondo bianco') +
        '<div class="qr-link">' + qrLink + '</div>' +
        '<div class="qr-voice">' + (FRAMEWORK.voiceLabel[voiceFor()] || '') + '</div></div>';
      addBtn(L.btn.next);
    }

    else if (sc.type === 'word') {
      // 词语页：纯文字，中文 + 带调拼音 + 意大利语
      scene.innerHTML = '<div class="word-card">' +
        '<div class="wc-cn">' + sc.word.text + '</div>' +
        '<div class="wc-py">' + (sc.word.pinyinTone || sc.word.pinyin || '') + '</div>' +
        '<div class="wc-it">' + (sc.word.it || '') + '</div></div>';
      addBtn(L.btn.next);
    }

    else if (sc.type === 'startTrain') {
      scene.innerHTML = '<div class="next-wrap"></div>';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-next';
      b.textContent = L.btn.startTrain;
      b.addEventListener('click', next);
      scene.firstChild.appendChild(b);
    }

    else if (/^round[1-4]$/.test(sc.type)) {
      const r = sc.round - 1;
      scene.innerHTML = '<div class="curve-wrap">' +
        mediaHtml(IMG.roundCurves[r] || '', SL.roundCurves[r] || '', '') + '</div>';
      if (!FRAMEWORK.autoStartRound) {
        addBtn(L.btn.start, 'btn-main', function () { startTimer(COUNT, next, token); });
      }
    }

    else if (sc.type === 'next') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-next';
      b.textContent = sc.last ? L.btn.finishWord : L.btn.nextWord;
      b.addEventListener('click', next);
      scene.innerHTML = '<div class="next-wrap"></div>';
      scene.firstChild.appendChild(b);
    }

    else if (sc.type === 'trainDone') {
      scene.innerHTML = '<div class="done-wrap"><div class="done-emoji">✓</div>' +
        '<h2>' + L.doneTitle + '</h2><p>' +
        fmt(L.doneSub, { n: words.length }) + '</p></div>';
      addBtn(L.btn.trainDone);
    }

    else if (sc.type === 'end') {
      let note = '';
      if (!rec.recorder && !rec.url) {
        note = '<p class="rec-note">' +
          (rec.error === 'unsupported' ? L.rec.unsupported : L.rec.denied) + '</p>';
      }
      const emph = function (txt, key) {
        const em = (L.endEm && L.endEm[key]) || '';
        if (!em || String(txt).indexOf(em) < 0) return String(txt);
        return String(txt).replace(em, '<strong class="hl-red">' + em + '</strong>');
      };
      const leadZh = String(L.endSub).split(' / ')[0];
      const leadIt = String(L.endSub).split(' / ')[1] || '';
      scene.innerHTML = '<div class="end-wrap end-v2">' +
        '<h2>' + L.endTitle + '</h2>' +
        '<p class="end-lead">' + emph(leadZh, 'zh') + '</p>' +
        '<p class="end-lead it">' + emph(leadIt, 'it') + '</p>' +
        '<div class="upload-box upload-box-v2">' +
          '<div class="ub-cols">' +
            '<div class="ub-col ub-files">' +
              '<div class="upload-title">' + L.endFiles.title + '</div>' +
              '<ul class="file-list">' +
                '<li><span class="fl-name">' + L.endFiles.pre + '</span><code>' + resolveRule(FRAMEWORK.fileRule.pre) + '</code></li>' +
                '<li><span class="fl-name">' + L.endFiles.post + '</span><code>' + resolveRule(FRAMEWORK.fileRule.post) + '</code></li>' +
                '<li><span class="fl-name">' + L.endFiles.video + '</span><code>' + videoFilename() + '</code></li>' +
              '</ul>' +
              '<div class="ub-mail">' + L.upload.emailLabel + '：' + FRAMEWORK.email + '</div>' +
            '</div>' +
            '<div class="ub-col ub-side">' +
              '<button type="button" class="btn-main" id="btnDownloadVideo">' + L.btn.downloadVideo + '</button>' +
              '<div class="dl-progress" id="dlProgress" hidden><i></i></div>' +
              '<button type="button" class="btn-main btn-upload" id="btnUploadFile">' + L.btn.uploadFile + '</button>' +
              '<div class="upload-hint">' + L.upload.hint + '</div>' +
              '<div class="upload-copied" id="uploadCopied" hidden></div>' +
            '</div>' +
          '</div>' +
          '<div class="ub-linkbar">' +
            '<span class="lb-label">' + L.upload.title + '</span>' +
            '<div class="upload-link" id="uploadLink" title="' + L.upload.hint + '">' + FRAMEWORK.uploadUrl + '</div>' +
            '<button type="button" class="copy-link" id="btnCopyLink">' + L.btn.copyLink + '</button>' +
          '</div>' +
        '</div>' + note + '</div>';

      const dl = $('btnDownloadVideo');
      dl.addEventListener('click', downloadVideo);

      if (!rec.url) {
        dl.disabled = true;
        dl.textContent = L.btn.videoSaving;
        if (rec.recorder) {
          stopRecording(function () {
            if (token !== renderToken) return;
            dl.disabled = false;
            dl.textContent = L.btn.downloadVideo;
            if (!rec.url) { tryRestoreBackup(dl, token); return; }
            // 录像刚收尾：明确告诉学生已自动留了本地备份
            if (rec.bytes) {
              const ck3 = rec.saved ? L.dl.cachedSaved : L.dl.cached;
              showDlTip(ck3.split('{size}').join(fmtSize(rec.bytes)), 'ok');
            }
          });
        } else {
          // 权限被拒或浏览器不支持：上方 note 已双语说明，按钮别再写“保存中”
          dl.textContent = L.btn.downloadVideo;
          tryRestoreBackup(dl, token);
        }
      } else if (rec.bytes) {
        const ck2 = rec.saved ? L.dl.cachedSaved : L.dl.cached;
        showDlTip(ck2.split('{size}').join(fmtSize(rec.bytes)), 'ok');
      }

      const upBtn = $('btnUploadFile');
      upBtn.addEventListener('click', function () {
        const u = FRAMEWORK.uploadUrl;
        if (!u) return;
        const w = window.open(u, '_blank');
        if (!w) { // 弹窗被拦截时，复制链接文字兜底
          copyUploadLink(token);
        }
      });

      // 复制上传链接（点击链接文字或复制按钮）
      const linkEl = $('uploadLink');
      if (linkEl) linkEl.addEventListener('click', function () { copyUploadLink(token); });
      const copyBtn = $('btnCopyLink');
      if (copyBtn) copyBtn.addEventListener('click', function () { copyUploadLink(token); });

      addBtn(L.btn.checkin, 'btn-main', function () {
        clearTimer();
        this.disabled = true;
        this.textContent = L.btn.checked;
        const detail = '词序 ' + ORDER_ID + ' / 录像 ' + (rec.url ? ('已录制 ' + videoFilename()) : '未录制') +
          ' / 下载 ' + (rec.url ? '是' : '否');
        if (BE) BE.checkin(detail);
        else logEvent('完成打卡', detail);
      });
    }

    if (sc.timed && FRAMEWORK.autoStartRound) {
      if (sc.skipVoice) {
        startTimer(COUNT, next, token);
      } else {
        playKey(sc.key, token, function () {
          if (token === renderToken) startTimer(COUNT, next, token);
        });
      }
    } else {
      playKey(sc.key, token);
    }

    updateDebugBar();
  }

  /* ---------- 流转 ---------- */
  function go(i) {
    if (i < 0 || i >= sequence.length) return;
    current = i;
    render(sequence[i]);
  }
  function next() { go(current + 1); }

  /* ---------- 预览跳页条 ---------- */
  function buildDebugBar() {
    if (!PREVIEW) return;
    const bar = $('debugBar');
    bar.hidden = false;
    sequence.forEach(function (sc, i) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = (i + 1) + ' ' + sc.label;
      b.dataset.i = i;
      b.addEventListener('click', function () { go(i); });
      bar.appendChild(b);
    });
  }
  function updateDebugBar() {
    if (!PREVIEW) return;
    Array.prototype.forEach.call($('debugBar').children, function (b) {
      b.classList.toggle('cur', Number(b.dataset.i) === current);
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    sequence = buildSequence();
    preloadAudio();
    buildDebugBar();
    checkLeftoverBackup();
    $('audioTag').hidden = !PREVIEW;

    $('startTitle').textContent = L.startTitle;
    $('startHint').textContent = L.startHint;
    $('startSub').textContent = L.startSub;
    $('btnStart').textContent = L.startBtn;

    $('btnStart').addEventListener('click', function () {
      const btn = this;
      const original = L.startBtn;
      btn.disabled = true;
      btn.textContent = L.rec.starting;
      startRecording().then(function () {
        btn.disabled = false;
        btn.textContent = original;
        $('startMask').hidden = true;
        go(0);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') go(current - 1);
    });

    // 供测试 / 老师核对用：当前链接的示范音性别与录制状态
    window.__toneviz = {
      voice: function () { return voiceFor(); },
      session: function () { return profile.session || ORDER_ID || ''; },
      recording: function () { return !!(rec.recorder && rec.recorder.state === 'recording'); },
      hasVideo: function () { return !!rec.url; },
      saved: function () { return rec.saved; },
      bytes: function () { return rec.bytes; },
      backup: function () {
        return idbAll(RECDB.meta).then(function (l) { return l || []; }).catch(function () { return []; });
      },
      restore: function () { return findLatestUnsaved().then(function (m) { return m ? loadBackup(m.key) : null; }).then(function (bk) { return adoptBackup(bk); }); },
      videoName: function () { return videoFilename(); },
      record: function () {
        return {
          started: rec.started,
          state: rec.recorder ? rec.recorder.state : 'none',
          chunks: rec.chunks.length, bytes: rec.bytes,
          hasVideo: !!rec.url, mime: rec.mime, error: rec.error
        };
      },
      backend: function () { return BE ? BE.status() : null; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
