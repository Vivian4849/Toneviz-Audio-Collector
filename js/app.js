/* ============================================================
 * 主流程控制 —— 11 个页面的切换、试听、前后测词表、词语循环、时间戳记录
 * ============================================================
 * 页面顺序：
 *  1 进入说明/语音/摄像头   2 个人信息   3 前测词表（手机录音）
 *  4 二维码(第一步)   5 试听(第二步)   6 跟读提示   7 当前练习词语   8 四轮操作
 *  9 训练结束   10 后测词表（手机录音）   11 全部结束(完成打卡)
 * 其中 7↔8 循环 16 个词：选词→开始训练→4轮→下一个词
 * 系统内不录音；前测/后测由学生用手机录音，系统只给词表和文件名。
 */

/* 预览模式：网址后加 ?preview=1 即可开启。
   预览模式下：不校验填写、不请求摄像头麦克风、不写 Google 表格，
   并额外显示「快速跳页」导航，方便一次看完全部 11 步。 */
const PREVIEW = (function () {
  try {
    return new URLSearchParams(window.location.search).get('preview') === '1';
  } catch (e) { return false; }
})();

const TOTAL_PAGES = 11;

const STATE = {
  page: 1,
  phase: 'pre',        // 'pre' = 前测(页面3)，'post' = 后测(页面10)
  wordIndex: 0,        // 0 ~ 15，按 ORDER_WORDS 的顺序
  round: 1,            // 1 ~ 4
  listen: { started: false, done: false },  // 页面 5 试听两个按钮的状态
  video: 'idle',       // idle | on | denied | nostupport | skipped
  checkedIn: false,
  busy: false
};

const $ = function (id) { return document.getElementById(id); };

/* ---------- 通用 ---------- */

function applyI18n() {
  const nodes = document.querySelectorAll('[data-i18n]');
  for (let i = 0; i < nodes.length; i++) {
    const key = nodes[i].getAttribute('data-i18n');
    nodes[i].textContent = t(key);
  }
  $('fName').placeholder = ts('p1_name_ph');
  $('fGroup').placeholder = ts('p1_group_ph');
  $('qrImage').alt = ts('p3_qrAlt');
  updateGlobalNextText();
  renderVideoStatus();
  renderDynamic();
}

function updateGlobalNextText() {
  $('btnGlobalNext').textContent = t(STATE.page === TOTAL_PAGES ? 'p10_checkin' : 'next');
}

function setMsg(el, text, ok) {
  el.textContent = text || '';
  el.className = 'msg' + (ok ? ' ok' : '');
}

function showGlobalMsg(text, ok) {
  setMsg($('globalMsg'), text, ok);
  if (text) setTimeout(function () { if ($('globalMsg').textContent === text) $('globalMsg').textContent = ''; }, 4000);
}

function pad2(n) { return String(n).padStart(2, '0'); }
function totalWords() { return ORDER_WORDS.length; }
function currentWord() { return ORDER_WORDS[STATE.wordIndex]; }

/* 词语信息：中文 / 拼音 / 意大利语翻译（词的 it 字段为空时不显示第三行） */
function fillWordInfo(prefix, word) {
  $(prefix + 'InfoText').textContent = word.text || '';
  $(prefix + 'InfoPinyin').textContent = word.pinyin || '';
  $(prefix + 'InfoIt').textContent = word.it ? ('意大利语 / Italiano: ' + word.it) : '';
}
function allRoundsDone() {
  return STATE.wordIndex >= totalWords() - 1 && STATE.round >= CONFIG.roundsPerWord;
}

/* ---------- 前测 / 后测词表 ---------- */

/* 留空 CONFIG.preTestWords / postTestWords 时，直接用训练词表（按你填写的先后） */
function preWords() {
  const a = CONFIG.preTestWords;
  return (Array.isArray(a) && a.length) ? a : CONFIG.words.slice();
}
function postWords() {
  const a = CONFIG.postTestWords;
  return (Array.isArray(a) && a.length) ? a : CONFIG.words.slice();
}

/* 把词表画成文字表格：中文不会因为缺字体变成方块，词数也不限
   compact = true 时只显示中文 + 拼音（前后测朗读用，不显示意大利语，一行能多放几个词） */
function renderWordTable(el, words, compact) {
  el.innerHTML = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const cell = document.createElement('div');
    cell.className = 'wt-cell';

    const n = document.createElement('span');
    n.className = 'wt-n';
    n.textContent = (i + 1) + '.';

    const cn = document.createElement('span');
    cn.className = 'wt-cn';
    cn.textContent = w.text || '';

    cell.appendChild(n);
    cell.appendChild(cn);

    if (w.pinyin) {
      const py = document.createElement('span');
      py.className = 'wt-py';
      py.textContent = w.pinyin;
      cell.appendChild(py);
    }
    if (w.it && !compact) {
      const it = document.createElement('span');
      it.className = 'wt-it';
      it.textContent = w.it;
      cell.appendChild(it);
    }
    el.appendChild(cell);
  }
}

/* ---------- 二维码：按词序编号选女声 / 男声 ---------- */

function qrFor() {
  const voice = (typeof CONFIG.voiceFor === 'function') ? CONFIG.voiceFor(ORDER_ID) : 'female';
  const imgs = CONFIG.qrVoice || {};
  const links = CONFIG.qrLinkVoice || {};
  return {
    voice: voice,
    img: imgs[voice] || '',
    link: links[voice] || ''
  };
}

function safeLog(event, detail) {
  if (PREVIEW) return; // 预览模式不写任何数据
  BACKEND.log(event, detail).catch(function () {
    showGlobalMsg(t('saveFailed'), false);
  });
}

/* ---------- 页面切换 ---------- */

/* 页码 → section id（11 页）；前测 3 / 后测 10 共用 testPage */
const PAGE_IDS = ['introPage', 'page1', 'testPage', 'page3', 'page4', 'page5',
                  'wordPage', 'stepPage', 'page8', 'testPage', 'page10'];

function goToPage(n) {
  const prev = STATE.page;
  MONITOR.notePage(n);
  STATE.page = n;
  const target = PAGE_IDS[n - 1];
  document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
  $(target).classList.add('active');

  $('progressFill').style.width = (n / TOTAL_PAGES * 100) + '%';
  $('progressText').textContent = t('pageIndicator', { n: n });
  updateGlobalNextText();
  $('globalMsg').textContent = '';

  // 各页进入时的状态初始化
  if (n === 3) { STATE.phase = 'pre'; }
  if (n === 10) { STATE.phase = 'post'; }
  if (n === 5) { STATE.listen = { started: false, done: false }; }
  // 从页面 8 回到页面 7 是「下一个词」，不重置；其他路径进入页面 7 都从第 1 词开始
  if (n === 7 && prev !== 8) { STATE.wordIndex = 0; STATE.round = 1; }

  renderDynamic();
  applyGlobalNextVisibility();
  if (PREVIEW) updatePreviewNav(n);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* 底部全局「下一步」：进入说明页、试听页、当前词语页、四轮操作页都隐藏；
   试听页只能用「试听完成」推进，四轮操作页全部 16 词 × 4 轮完成后才重新出现。 */
function applyGlobalNextVisibility() {
  const p = STATE.page;
  let show = true;
  if (p === 1) show = false;
  if (p === 5) show = false;
  if (p === 7) show = false;
  if (p === 8) show = allRoundsDone();
  if (p === TOTAL_PAGES) show = !STATE.checkedIn;
  $('btnGlobalNext').style.display = show ? '' : 'none';
  $('btnGlobalNext').disabled = false;
}

/* 预览模式：生成快速跳页按钮（中意双语，11 个） */
function buildPreviewNav() {
  const nav = $('previewNav');
  nav.innerHTML = '';
  const label = document.createElement('span');
  label.className = 'preview-nav-label';
  label.textContent = ts('pv_navLabel');
  nav.appendChild(label);
  const zh = I18N.zh.pv_steps || [];
  const it = I18N.it.pv_steps || [];
  for (let i = 0; i < TOTAL_PAGES; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preview-step';
    b.dataset.step = String(i + 1);
    b.textContent = (i + 1) + '. ' + zh[i] + '\n' + (it[i] || '');
    nav.appendChild(b);
  }
}

/* 预览模式：高亮当前步骤的导航按钮 */
function updatePreviewNav(n) {
  const items = document.querySelectorAll('.preview-step');
  for (let i = 0; i < items.length; i++) {
    items[i].classList.toggle('active', Number(items[i].dataset.step) === n);
  }
}

/* ---------- 动态文本渲染 ---------- */

function renderDynamic() {
  const p = STATE.page;

  // 页面 2：个人信息（显示词序编号）
  if (p === 2) {
    $('orderChip').textContent = t('p1_order', { id: ORDER_ID });
  }

  // 页面 4：二维码（按编号自动切女声 / 男声 / 测试专用）+ 可点击链接
  if (p === 4) {
    const q = qrFor();
    $('qrImage').src = q.img;
    $('qrImage').alt = q.voice === 'male' ? '男声示范二维码 / Codice QR voce maschile'
                      : q.voice === 'test' ? '测试二维码 / Codice QR di prova'
                      : '女声示范二维码 / Codice QR voce femminile';
    let link = $('qrLink');
    if (!link) {
      link = document.createElement('a');
      link.id = 'qrLink';
      link.target = '_blank';
      link.rel = 'noopener';
      link.className = 'qr-link';
      $('qrImage').parentNode.appendChild(link);
    }
    if (q.link) {
      link.href = q.link;
      link.textContent = q.link;
      link.style.display = '';
    } else {
      link.style.display = 'none';
    }
  }

  // 页面 5：第二步 试听
  if (p === 5) {
    $('listenImage').src = CONFIG.listenImage;
    $('listenImage').alt = t('p4_listenAlt');
    const started = STATE.listen.started;
    $('btnStartListen').textContent = started ? t('p4_started') : t('p4_startListen');
    $('btnStartListen').disabled = started;
    $('btnListenDone').style.display = started ? '' : 'none';
    $('btnListenDone').textContent = t('p4_listenDone');
    $('listenStatus').textContent = started ? t('p4_startedHint') : '';
  }

  // 页面 6：跟读提示
  if (p === 6) {
    $('shadowImage').src = CONFIG.shadowImage;
    $('shadowImage').alt = t('p5_shadowAlt');
  }

  // 页面 7：当前练习词语（按本链接的词序取词）
  if (p === 7) {
    const word = currentWord();
    $('wordProgress').textContent = t('word_progress', { n: STATE.wordIndex + 1, total: totalWords() });
    fillWordInfo('word', word);
    $('btnStartTraining').textContent = t('word_start');
  }

  // 页面 8：四轮操作（4-1 ~ 4-4）
  if (p === 8) {
    $('stepWordProgress').textContent = t('p7_wordProgress', { n: STATE.wordIndex + 1, total: totalWords() });
    fillWordInfo('step', currentWord());
    // 序号从每个词的第一轮重新开始：4-1、4-2、4-3、4-4
    $('stepRoundProgress').textContent = t('p7_roundLabel') + ' 4-' + STATE.round;
    $('stepImage').src = CONFIG.stepImages[STATE.round - 1];
    $('stepImage').alt = t('p7_stepAlt', { n: STATE.round });
    const lastWord = STATE.wordIndex >= totalWords() - 1;
    const lastRound = STATE.round >= CONFIG.roundsPerWord;
    $('btnNextRound').textContent = t('p7_nextRound');
    $('btnNextRound').style.display = lastRound ? 'none' : '';
    $('btnNextWordStep').style.display = lastRound ? '' : 'none';
    $('btnNextWordStep').textContent = lastWord ? t('p7_finishTraining') : t('p7_nextWord');
    if (PREVIEW) {
      const done = lastWord && lastRound;
      $('previewStepTools').style.display = '';
      $('btnPreviewFinishAll').style.display = done ? 'none' : '';
      $('previewStepDone').style.display = done ? '' : 'none';
    } else {
      $('previewStepTools').style.display = 'none';
      $('previewStepDone').style.display = 'none';
    }
    // 跟读语音提示预留位
    if (CONFIG.followAudio) {
      const fa = $('followAudio');
      if (fa.getAttribute('src') !== CONFIG.followAudio) fa.src = CONFIG.followAudio;
      $('followAudioBox').style.display = '';
    } else {
      $('followAudioBox').style.display = 'none';
    }
  }

  // 前后测页（页面 3 / 10）—— 只显示词表 + 手机录音文件名，系统内不录音
  if (p === 3 || p === 10) {
    renderTestPage();
  }

  // 页面 11：结束页显示词序
  if (p === TOTAL_PAGES) {
    $('summaryBox').innerHTML = '';
    const line = document.createElement('div');
    line.textContent = t('p10_order', { id: ORDER_ID });
    $('summaryBox').appendChild(line);
  }
}

/* ---------- 摄像头录像 ---------- */

function renderVideoStatus() {
  const key = {
    idle: 'intro_cameraIdle',
    on: 'intro_cameraOn',
    denied: 'intro_cameraDenied',
    nostupport: 'intro_cameraNoSupport',
    skipped: 'intro_cameraSkipped'
  }[STATE.video] || 'intro_cameraIdle';
  $('cameraStatus').textContent = t(key);
  $('cameraStatus').className = 'camera-status' + (STATE.video === 'on' ? ' ok' : (STATE.video === 'denied' || STATE.video === 'nostupport' ? ' warn' : ''));
  $('btnRetryCamera').style.display = (STATE.video === 'denied' || STATE.video === 'nostupport') ? '' : 'none';
  $('btnSkipCamera').style.display = (STATE.video === 'denied' || STATE.video === 'nostupport') ? '' : 'none';
  $('btnBegin').textContent = STATE.video === 'on' ? t('intro_begin') : t('intro_begin');
  $('btnBegin').disabled = STATE.video === 'on';
}

function beginSession() {
  if (PREVIEW) {
    STATE.video = 'skipped';
    renderVideoStatus();
    goToPage(2);
    return;
  }
  if (STATE.video === 'on') { goToPage(2); return; }
  if (STATE.busy) return;
  STATE.busy = true;
  $('btnBegin').disabled = true;
  VIDEO.start(function (why) {
    STATE.video = why === 'DENIED' ? 'denied' : (why === 'NO_SUPPORT' ? 'nostupport' : 'denied');
    renderVideoStatus();
    safeLog('摄像头授权失败', STATE.video);
  }).then(function () {
    STATE.video = 'on';
    STATE.busy = false;
    renderVideoStatus();
    // 会话从这里开始：SessionId / 登录时间 / 词序编号
    const d = new Date();
    const today = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    BACKEND.initSession('', today, '');
    safeLog('进入系统', '摄像头录像已开启 / 词序 ' + ORDER_ID + ' / 人声示范 ' + qrFor().voice +
                       ' / 词表 ' + CONFIG.activeWordSet + '（' + totalWords() + '词）');
    goToPage(2);
  }).catch(function () {
    STATE.busy = false;
    renderVideoStatus();
  });
}

function retryCamera() {
  STATE.video = 'idle';
  renderVideoStatus();
  beginSession();
}

function skipCamera() {
  STATE.video = 'skipped';
  renderVideoStatus();
  if (!PREVIEW) {
    const d = new Date();
    const today = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    BACKEND.initSession('', today, '');
    safeLog('跳过摄像头录像', '词序 ' + ORDER_ID);
  }
  goToPage(2);
}

/* ---------- 前后测页：词表 + 手机录音文件名 ---------- */

/* 训练次数：直接用本链接的编号（?order=1 → T1，和测试链接一一对应） */
function sessionCode() {
  const id = String(ORDER_ID);
  if (id === 'test') return 'TEST';
  const n = id.replace(/[^0-9]/g, '');
  return n ? ('T' + n) : ('T' + id);
}

/* 学生手机上要改成这个文件名：姓名_组别_T次数_Pre / Post */
function testFileName(phase) {
  const s = BACKEND.loadSession() || {};
  const clean = function (x, dft) {
    return String(x || dft || '').replace(/[\\/:*?"<>|]/g, '').trim();
  };
  const phaseCode = (CONFIG.testFilePhase || {})[phase] || (phase === 'pre' ? 'Pre' : 'Post');
  const rule = CONFIG.testFileNameRule || '{姓名}_{组别}_{次数}_{阶段}';
  return rule
    .replace('{姓名}', clean(s.name, '姓名'))
    .replace('{组别}', clean(s.group, 'G'))
    .replace('{次数}', sessionCode())
    .replace('{阶段}', phaseCode);
}

/* 画前测 / 后测页：标题 + 整张词表 + 该用的文件名 */
function renderTestPage() {
  const isPre = STATE.phase === 'pre';
  $('testTitle').textContent = t(isPre ? 'p2_title_pre' : 'p2_title_post');
  renderWordTable($('wordTable'), isPre ? preWords() : postWords(), true);
  $('fileNameValue').textContent = testFileName(STATE.phase);
  $('btnCopyFileName').textContent = ts('p2_copyName');
  $('fnMsg').textContent = '';
}

/* 复制到剪贴板（不支持时退回显示文本，让学生自己抄） */
function copyText(text, okMsg, msgEl) {
  if (!text) return;
  const done = function (msg) {
    if (!msgEl) return;
    msgEl.textContent = msg;
    setTimeout(function () { if (msgEl.textContent === msg) msgEl.textContent = ''; }, 4000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { done(okMsg); })
      .catch(function () { done(text); });
  } else {
    done(text);
  }
}

/* ---------- 试听 / 开始训练 ---------- */

function startListening() {
  if (STATE.listen.started) return;
  STATE.listen.started = true;
  safeLog('第二步-开始试听', '页面5 开始试听按钮');
  renderDynamic();
}

function finishListening() {
  if (!STATE.listen.started || STATE.listen.done) return;
  STATE.listen.done = true;
  safeLog('第二步-试听完成', '页面5→页面6');
  goToPage(6);
}

function startTraining() {
  const w = currentWord();
  safeLog('开始训练-第' + (STATE.wordIndex + 1) + '词',
          '词序' + ORDER_ID + ' / 第' + (STATE.wordIndex + 1) + '词：' + w.text + ' (id ' + w.id + ')');
  goToPage(8);
}

/* ---------- 完成打卡 + 录像收尾 ---------- */

function checkIn() {
  if (PREVIEW) {
    STATE.checkedIn = true;
    updateGlobalNextText();
    applyGlobalNextVisibility();
    $('btnGlobalNext').textContent = t('p10_checked');
    showGlobalMsg(t('pv_endHint'), true);
    openFinishModal(false);
    return;
  }
  if (STATE.busy || STATE.checkedIn) return;
  STATE.busy = true;
  $('btnGlobalNext').disabled = true;
  $('btnGlobalNext').textContent = t('p10_checking');

  MONITOR.finish();
  BACKEND.finish().catch(function () {});
  const sec = VIDEO.durationSec();
  BACKEND.checkin('词序 ' + ORDER_ID + ' / 录像 ' + (VIDEO.hasBlob() ? ('已录制 ' + sec + ' 秒') : '未录制'))
    .catch(function () {});

  STATE.checkedIn = true;
  STATE.busy = false;
  updateGlobalNextText();
  applyGlobalNextVisibility();
  $('btnGlobalNext').textContent = t('p10_checked');
  showGlobalMsg(t('p10_doneHint'), true);

  if (VIDEO.isRecording()) {
    VIDEO.stop().then(function () {
      const name = videoFilename();
      VIDEO.download(name);
      safeLog('录像已保存到本地', name + ' / ' + sec + '秒');
      openFinishModal(true);
    });
  } else {
    openFinishModal(VIDEO.hasBlob());
  }
}

/* 系统录屏文件名：组别_姓名_T次数_录屏_日期 */
function videoFilename() {
  const s = BACKEND.loadSession() || {};
  const clean = function (x) { return String(x || 'X').replace(/[\\/:*?"<>|]/g, ''); };
  const date = (s.date || '').replace(/-/g, '');
  return clean(s.group) + '_' + clean(s.name) + '_' + sessionCode() + '_录屏_' + date + VIDEO.extension();
}

/* 弹窗里列出的三个文件：前测录音 / 后测录音 / 系统录屏 */
function modalFileList(hasVideo) {
  const list = [
    { label: t('modal_fPre'), name: testFileName('pre') },
    { label: t('modal_fPost'), name: testFileName('post') }
  ];
  if (hasVideo && VIDEO.hasBlob()) {
    list.push({ label: t('modal_fVideo'), name: videoFilename() });
  }
  return list;
}

function openFinishModal(hasVideo) {
  $('modal_hint1').textContent = hasVideo ? t('modal_hint1') : t('modal_hint1_nv');

  const box = $('modalFiles');
  box.innerHTML = '';
  modalFileList(hasVideo).forEach(function (f) {
    const row = document.createElement('div');
    row.className = 'modal-file';
    const b = document.createElement('b');
    b.textContent = f.label;
    const c = document.createElement('code');
    c.textContent = f.name;
    row.appendChild(b);
    row.appendChild(c);
    box.appendChild(row);
  });

  const email = CONFIG.teacherEmail || '';
  $('modalEmail').textContent = t('modal_email') + '：' + (email || t('modal_noEmail'));
  $('btnMailTo').style.display = email ? '' : 'none';
  $('btnDownloadVideo').style.display = (hasVideo && VIDEO.hasBlob()) ? '' : 'none';
  $('btnCopyEmail').style.display = email ? '' : 'none';
  $('modalMsg').textContent = '';
  $('finishModal').style.display = 'flex';
}

/* 邮件主题和正文：把三个文件名都写进去，老师一看就知道谁交了什么 */
function mailDraft() {
  const s = BACKEND.loadSession() || {};
  const ses = sessionCode();
  const hasVideo = VIDEO.hasBlob();
  const subject = 'Toneviz训练材料_' + (s.group || '') + '_' + (s.name || '') + '_' + ses;
  const lines = [
    '老师您好：',
    '附件是本次 Toneviz 训练的材料，共 ' + (hasVideo ? '3' : '2') + ' 个文件：',
    '1. 前测录音：' + testFileName('pre'),
    '2. 后测录音：' + testFileName('post')
  ];
  if (hasVideo) lines.push('3. 系统录屏：' + videoFilename());
  lines.push('');
  lines.push('学生：' + (s.name || ''));
  lines.push('组别：' + (s.group || ''));
  lines.push('训练次数：' + ses + '（词序 ' + ORDER_ID + '）');
  lines.push('日期：' + (s.date || ''));
  return { subject: subject, body: lines.join('\n') };
}

function videoMailto() {
  const email = CONFIG.teacherEmail || '';
  if (!email) return;
  const d = mailDraft();
  window.location.href = 'mailto:' + encodeURIComponent(email) +
    '?subject=' + encodeURIComponent(d.subject) +
    '&body=' + encodeURIComponent(d.body);
  $('modalMsg').textContent = t('modal_attachTip');
}

/* ---------- 事件绑定 ---------- */

function bindEvents() {
  // 页面 1：进入说明 + 摄像头
  $('btnBegin').addEventListener('click', beginSession);
  $('btnRetryCamera').addEventListener('click', retryCamera);
  $('btnSkipCamera').addEventListener('click', skipCamera);

  $('btnGlobalNext').addEventListener('click', onGlobalNext);

  // 页面 5：试听两个按钮
  $('btnStartListen').addEventListener('click', startListening);
  $('btnListenDone').addEventListener('click', finishListening);

  // 页面 7：开始训练
  $('btnStartTraining').addEventListener('click', startTraining);

  // 前后测页：复制手机录音要用的文件名
  $('btnCopyFileName').addEventListener('click', function () {
    const name = $('fileNameValue').textContent || '';
    copyText(name, t('p2_copied', { name: name }), $('fnMsg'));
  });

  // 页面 8：下一轮 / 进入下一个词
  $('btnNextRound').addEventListener('click', function () {
    if (STATE.round >= CONFIG.roundsPerWord) return; // 防止连点越界
    const w = currentWord();
    safeLog('Toneviz训练-第' + STATE.round + '轮', '第' + (STATE.wordIndex + 1) + '词 / ' + w.text + ' / 4-' + STATE.round);
    STATE.round++;
    renderDynamic();
    applyGlobalNextVisibility();
  });
  $('btnNextWordStep').addEventListener('click', function () {
    const lastWord = STATE.wordIndex >= totalWords() - 1;
    if (lastWord) {
      const w = currentWord();
      safeLog('Toneviz训练-全部完成', '共 ' + totalWords() + ' 词 / 词序 ' + ORDER_ID + ' / 末词 ' + w.text);
      goToPage(9);
    } else {
      const from = currentWord();
      STATE.wordIndex++;
      STATE.round = 1;
      const to = currentWord();
      safeLog('Toneviz训练-进入下一个词', '从 ' + from.text + ' 到 ' + to.text + ' / 词序 ' + ORDER_ID);
      goToPage(7); // 回到「当前练习词语」页，学生去 Toneviz 选词
    }
    applyGlobalNextVisibility();
  });

  // 预览专用按钮
  if (PREVIEW) {
    $('btnPreviewFinishAll').addEventListener('click', function () {
      STATE.wordIndex = totalWords() - 1;
      STATE.round = CONFIG.roundsPerWord;
      renderDynamic();
      applyGlobalNextVisibility();
    });
    const steps = document.querySelectorAll('.preview-step');
    for (let i = 0; i < steps.length; i++) {
      steps[i].addEventListener('click', function () {
        goToPage(Number(this.dataset.step));
      });
    }
  }

  // 结束对话框按钮
  $('btnCloseModal').addEventListener('click', function () { $('finishModal').style.display = 'none'; });
  $('btnDownloadVideo').addEventListener('click', function () { VIDEO.download(videoFilename()); });
  $('btnMailTo').addEventListener('click', videoMailto);
  $('btnCopyEmail').addEventListener('click', function () {
    const email = CONFIG.teacherEmail || '';
    if (!email) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(function () {
        $('modalMsg').textContent = t('modal_copied', { email: email });
      });
    } else {
      $('modalMsg').textContent = email;
    }
  });
}

/* ---------- 全局下一步 ---------- */

const PAGE_NAMES = {
  2: '个人信息→前测', 3: '前测→二维码', 4: '二维码→试听',
  5: '试听→跟读提示', 6: '跟读提示→当前词语', 7: '当前词语→四轮操作',
  8: '四轮操作→训练结束', 9: '训练结束→后测', 10: '后测→全部结束'
};

function onGlobalNext() {
  const p = STATE.page;

  // 页面 1：由专门的按钮处理（开启摄像头），全局按钮在这一页隐藏
  if (p === 1) return;

  // 页面 2：保存个人信息
  if (p === 2) {
    const name = $('fName').value.trim();
    const date = $('fDate').value;
    const group = $('fGroup').value.trim();
    if (PREVIEW) {
      if (!name) $('fName').value = '演示用户';
      if (!group) $('fGroup').value = 'G-DEMO';
      setMsg($('p1Msg'), '');
      goToPage(3);
      return;
    }
    if (!name || !date || !group) {
      setMsg($('p1Msg'), t('required'), false);
      return;
    }
    setMsg($('p1Msg'), '');
    BACKEND.updateSession({ name: name, date: date, group: group });
    safeLog('填写个人信息', name + ' / ' + group + ' / ' + date);
    goToPage(3);
    return;
  }

  // 页面 3 / 10：系统内不录音，学生用手机录完点「下一步」即可，只记一条时间戳
  if (p === 3 || p === 10) {
    const phaseName = p === 3 ? '前测' : '后测';
    safeLog(phaseName + '-手机录音页已读', '词序 ' + ORDER_ID + ' / 建议文件名 ' + testFileName(STATE.phase));
  }

  // 页面 5：必须先点「开始试听」和「试听完成」
  if (p === 5) {
    if (!STATE.listen.started) { showGlobalMsg(ts('p4_needStart'), false); return; }
    if (!STATE.listen.done) { showGlobalMsg(ts('p4_needDone'), false); return; }
  }

  // 页面 7 / 8：训练循环中，全局下一步隐藏，只用页面内按钮推进
  if (p === 7) return;
  if (p === 8) {
    if (allRoundsDone()) goToPage(9);
    else showGlobalMsg(ts('p7_needFinish'), false);
    return;
  }

  // 页面 11：完成打卡
  if (p === TOTAL_PAGES) { checkIn(); return; }

  safeLog('下一步-' + PAGE_NAMES[p], '页面 ' + p + ' → ' + (p + 1));
  goToPage(p + 1);
}

/* ---------- 启动 ---------- */

function init() {
  const d = new Date();
  $('fDate').value = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

  // 进入前语音提示预留位
  if (CONFIG.entryAudio) {
    const ea = $('entryAudio');
    ea.src = CONFIG.entryAudio;
    $('entryAudioBox').style.display = '';
  }
  if (CONFIG.teacherEmail) {
    $('btnMailTo').href = 'mailto:' + CONFIG.teacherEmail;
  }

  if (PREVIEW) {
    document.body.classList.add('preview-mode');
    buildPreviewNav();
    $('previewBar').style.display = '';
    $('previewNav').style.display = '';
    $('fName').value = '演示用户';
    $('fGroup').value = 'G-DEMO';
    $('btnPreviewFinishAll').textContent = t('pv_finishAll', { n: totalWords() });
  } else {
    MONITOR.start();
  }
  bindEvents();
  applyI18n();
  goToPage(1);

  const s = PREVIEW ? null : BACKEND.loadSession();
  if (s && s.name) {
    $('fName').value = s.name || '';
    $('fDate').value = s.date || $('fDate').value;
    $('fGroup').value = s.group || '';
  }

  const imgs = [$('qrImage'), $('stepImage')];
  imgs.forEach(function (img) {
    img.addEventListener('error', function () {
      img.style.border = '2px dashed #f59e0b';
      img.style.minHeight = '60px';
    });
  });

  initZoom();
}

/* ---------- 提示图点击放大（一屏放得下，但图上的字可能小，点一下看全屏） ---------- */

function initZoom() {
  let mask = null;

  function close() {
    if (!mask) return;
    mask.parentNode.removeChild(mask);
    mask = null;
  }

  function open(src, alt) {
    close();
    mask = document.createElement('div');
    mask.className = 'zoom-mask';
    const big = document.createElement('img');
    big.src = src;
    big.alt = alt || '';
    const tip = document.createElement('div');
    tip.className = 'zoom-tip';
    tip.textContent = '点击任意处关闭 / Clicca per chiudere';
    mask.appendChild(big);
    mask.appendChild(tip);
    mask.addEventListener('click', close);
    document.body.appendChild(mask);
  }

  document.addEventListener('click', function (e) {
    const img = e.target.closest ? e.target.closest('.hint-image, .step-image, .qr-image') : null;
    if (!img || !img.getAttribute('src')) return;
    open(img.getAttribute('src'), img.getAttribute('alt'));
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
}

document.addEventListener('DOMContentLoaded', init);
