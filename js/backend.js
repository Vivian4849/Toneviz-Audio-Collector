/* ============================================================
 * 与 Google 后端通信
 * - 所有点击事件都写入 Google Sheet
 * - 录音写入 Google Drive
 * - 网络失败时先存本地队列，恢复后自动补发，不丢数据
 * ============================================================ */

const SESSION_KEY = 'tone_training_session_v1';
const QUEUE_KEY = 'tone_training_queue_v1';

function makeSessionId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate())
    + '_' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return stamp + '_' + rand;
}

function nowISO() {
  return new Date().toISOString();
}

const BACKEND = {
  session: null,

  initSession(name, date, group) {
    this.session = {
      sessionId: makeSessionId(),
      name: name,
      date: date,
      group: group,
      order: String(ORDER_ID),
      wordSequence: ORDER.sequenceFor(ORDER_ID),
      loginTime: nowISO(),
      logoutTime: ''
    };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(this.session)); } catch (e) {}
    return this.session;
  },

  loadSession() {
    if (this.session) return this.session;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) { this.session = JSON.parse(raw); }
    } catch (e) {}
    return this.session;
  },

  updateSession(patch) {
    if (!this.session) this.loadSession();
    if (!this.session) return;
    Object.assign(this.session, patch);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(this.session)); } catch (e) {}
  },

  clearSession() {
    this.session = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  },

  /* 把一条事件放进本地队列（防止断网丢失） */
  enqueue(payload) {
    try {
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      q.push(payload);
      localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
    } catch (e) {}
  },

  readQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  },

  writeQueue(q) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
  },

  /* 真正发送（不重试，由调用方决定是否入队） */
  send(payload) {
    const url = CONFIG.appsScriptUrl;
    if (!url || url.indexOf('PASTE_') === 0) {
      return Promise.reject(new Error('CONFIG_URL_MISSING'));
    }
    const s = this.loadSession() || {};
    const body = Object.assign({
      sessionId: s.sessionId || '',
      name: s.name || '',
      date: s.date || '',
      group: s.group || '',
      order: s.order || String(ORDER_ID),
      wordSequence: s.wordSequence || ORDER.sequenceFor(ORDER_ID),
      loginTime: s.loginTime || ''
    }, payload);

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP_' + r.status);
      return r.text();
    }).then(function (text) {
      let data = null;
      try { data = JSON.parse(text); } catch (e) {}
      if (data && data.ok === false) throw new Error(data.error || 'SERVER_ERROR');
      return data || { ok: true };
    });
  },

  /* 记录点击事件；失败时排队，下次成功后一起补发 */
  log(event, detail) {
    const payload = {
      action: 'log',
      event: event,
      detail: detail || '',
      clientTime: nowISO()
    };
    const self = this;
    return this.send(payload).then(function (res) {
      return self.flushQueue().then(function () { return res; });
    }).catch(function (err) {
      self.enqueue(payload);
      throw err;
    });
  },

  /* 上传录音到 Drive（base64），同时记一条日志 */
  uploadAudio(blob, filename, detail) {
    const self = this;
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        const base64 = String(reader.result).split(',')[1] || '';
        const payload = {
          action: 'audio',
          filename: filename,
          mimeType: blob.type || 'audio/webm',
          base64: base64,
          detail: detail || '',
          clientTime: nowISO()
        };
        self.send(payload).then(function (res) {
          return self.flushQueue().then(function () { return res; });
        }).then(resolve).catch(function (err) {
          self.enqueue({ action: 'log', event: '录音上传失败', detail: filename + ' / ' + (err.message || ''), clientTime: nowISO() });
          reject(err);
        });
      };
      reader.onerror = function () { reject(new Error('READ_FILE_FAILED')); };
      reader.readAsDataURL(blob);
    });
  },

  /* 补发队列里滞留的事件 */
  flushQueue() {
    const q = this.readQueue();
    if (!q.length) return Promise.resolve();
    const self = this;
    const item = q[0];
    return this.send(item).then(function () {
      self.writeQueue(q.slice(1));
      if (q.length > 1) return self.flushQueue();
    }).catch(function () {
      return; // 保持队列，下次再试
    });
  },

  /* 上报过程监测统计（切屏次数、离开时长等） */
  updateMonitor(stats) {
    const payload = {
      action: 'monitor',
      stats: stats,
      clientTime: nowISO()
    };
    const self = this;
    return this.send(payload).then(function (res) {
      return self.flushQueue().then(function () { return res; });
    }).catch(function (err) {
      self.enqueue(payload);
      throw err;
    });
  },

  /* 完成打卡：在事件记录表最后追加一条记录 */
  checkin(detail) {
    const payload = {
      action: 'checkin',
      event: '完成打卡',
      detail: detail || '',
      clientTime: nowISO()
    };
    const self = this;
    return this.send(payload).then(function (res) {
      return self.flushQueue().then(function () { return res; });
    }).catch(function (err) {
      self.enqueue(payload);
      throw err;
    });
  },

  /* 结束时间写一次 */
  finish() {
    const t = nowISO();
    this.updateSession({ logoutTime: t });
    return this.log('训练结束', '总时长见表格');
  }
};
