/* ============================================================
 * Toneviz 新版框架 · 后台日志（Google Apps Script）
 * ------------------------------------------------------------
 * 协议与旧系统完全一致：POST text/plain;charset=utf-8 + JSON
 *   action=log      写一条事件到「事件记录」表 + 更新汇总
 *   action=checkin  写打卡事件 + 更新时间到汇总表
 * 断网时先存 localStorage 队列，恢复后自动补发，不丢数据。
 * ============================================================ */
(function (global) {
  'use strict';

  const SESSION_KEY = 'toneviz_v2_session';
  const QUEUE_KEY = 'toneviz_v2_queue';
  const BACKEND_URL = (typeof FRAMEWORK !== 'undefined' && FRAMEWORK.backendUrl) || '';

  function nowISO() { return new Date().toISOString(); }
  function makeSessionId() {
    const d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    const stamp = '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
      '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
    return stamp + '_' + Math.random().toString(36).slice(2, 7).toUpperCase();
  }

  const BACKEND = {
    session: null,
    enabled: !!BACKEND_URL,
    lastResult: null,

    initSession(profile, order, wordSequence) {
      this.session = {
        sessionId: makeSessionId(),
        name: (profile && profile.name) || '',
        date: new Date().toISOString().slice(0, 10),
        group: (profile && profile.group) || '',
        order: String(order || ''),
        wordSequence: wordSequence || '',
        loginTime: nowISO()
      };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(this.session)); } catch (e) {}
      return this.session;
    },

    loadSession() {
      if (this.session) return this.session;
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) this.session = JSON.parse(raw);
      } catch (e) {}
      return this.session;
    },

    enqueue(p) {
      try {
        const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
        q.push(p);
        localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
      } catch (e) {}
    },
    readQueue() {
      try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
    },
    writeQueue(q) {
      try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
    },

    send(payload) {
      if (!this.enabled) return Promise.resolve({ ok: true, skipped: 'NO_URL' });
      const s = this.loadSession() || {};
      const body = Object.assign({
        sessionId: s.sessionId || '',
        name: s.name || '',
        date: s.date || '',
        group: s.group || '',
        order: s.order || '',
        wordSequence: s.wordSequence || '',
        loginTime: s.loginTime || ''
      }, payload);
      return fetch(BACKEND_URL, {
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

    log(event, detail) {
      const payload = { action: 'log', event: event, detail: detail || '', clientTime: nowISO() };
      const self = this;
      return this.send(payload).then(function (res) {
        self.lastResult = res;
        return self.flushQueue().then(function () { return res; });
      }).catch(function (err) {
        self.lastResult = { ok: false, error: String(err.message || err) };
        self.enqueue(payload);
        return self.lastResult;   // 不抛错，绝不阻断学生流程
      });
    },

    checkin(detail) {
      const payload = { action: 'checkin', event: '完成打卡', detail: detail || '', clientTime: nowISO() };
      const self = this;
      return this.send(payload).then(function (res) {
        self.lastResult = res;
        return self.flushQueue().then(function () { return res; });
      }).catch(function (err) {
        self.lastResult = { ok: false, error: String(err.message || err) };
        self.enqueue(payload);
        return self.lastResult;
      });
    },

    flushQueue() {
      const q = this.readQueue();
      if (!q.length) return Promise.resolve();
      const self = this, item = q[0];
      return this.send(item).then(function () {
        self.writeQueue(q.slice(1));
        if (q.length > 1) return self.flushQueue();
      }).catch(function () { /* 保留队列，下次再试 */ });
    },

    status() {
      return {
        enabled: this.enabled,
        url: BACKEND_URL,
        queued: this.readQueue().length,
        session: this.loadSession(),
        lastResult: this.lastResult
      };
    }
  };

  global.FRAMEWORK_BACKEND = BACKEND;
})(window);
