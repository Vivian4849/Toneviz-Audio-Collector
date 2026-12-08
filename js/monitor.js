/* ============================================================
 * 过程监测 —— 记录切屏、离开时长、每页停留时长
 * 只记录行为数据，不录像、不拍照、不采集人脸或声音内容
 * ============================================================ */

const MONITOR = {
  enabled: false,
  focused: true,
  awayStart: 0,
  pageStart: 0,
  currentPage: 0,
  stats: null,

  freshStats() {
    return { awayCount: 0, awayTotal: 0, awayMax: 0, pageMin: null, pageCount: 0 };
  },

  start() {
    if (this.enabled) return;
    this.stats = this.freshStats();
    this.focused = (typeof document.hasFocus === 'function') ? document.hasFocus() : true;
    this.awayStart = 0;
    this.pageStart = Date.now();
    this.currentPage = 0;
    this.enabled = true;
    const self = this;

    document.addEventListener('visibilitychange', function () { self.check(); });
    window.addEventListener('blur', function () { self.focused = false; self.check(); });
    window.addEventListener('focus', function () { self.focused = true; self.check(); });
  },

  /* 判断是否离开：标签页隐藏 或 窗口失焦。两个事件可能同时来，用 awayStart 去重 */
  check() {
    if (!this.enabled) return;
    const away = document.hidden || !this.focused;
    if (away && !this.awayStart) {
      this.awayStart = Date.now();
      this.stats.awayCount++;
      safeLog('切走页面', '第' + this.stats.awayCount + '次 / 页面' + this.currentPage);
    } else if (!away && this.awayStart) {
      const sec = Math.max(0, Math.round((Date.now() - this.awayStart) / 1000));
      this.awayStart = 0;
      this.stats.awayTotal += sec;
      if (sec > this.stats.awayMax) this.stats.awayMax = sec;
      safeLog('返回页面', '离开 ' + sec + ' 秒 / 页面' + this.currentPage);
      this.flush();
    }
  },

  /* 每次翻页结算上一页停留时长 */
  notePage(n) {
    if (!this.enabled) return;
    const now = Date.now();
    if (this.currentPage > 0) {
      const dur = Math.max(0, Math.round((now - this.pageStart) / 1000));
      this.stats.pageCount++;
      if (this.stats.pageMin === null || dur < this.stats.pageMin) this.stats.pageMin = dur;
      safeLog('页面停留', '第' + this.currentPage + '页 / ' + dur + '秒');
    }
    this.currentPage = n;
    this.pageStart = now;
  },

  /* 训练结束：结算最后一页，写最终统计 */
  finish() {
    if (!this.enabled) return;
    if (this.currentPage > 0) {
      const dur = Math.max(0, Math.round((Date.now() - this.pageStart) / 1000));
      this.stats.pageCount++;
      if (this.stats.pageMin === null || dur < this.stats.pageMin) this.stats.pageMin = dur;
      safeLog('页面停留', '第' + this.currentPage + '页 / ' + dur + '秒');
      this.pageStart = Date.now();
    }
    this.flush();
  },

  flush() {
    if (!this.enabled) return;
    BACKEND.updateMonitor({
      awayCount: this.stats.awayCount,
      awayTotal: this.stats.awayTotal,
      awayMax: this.stats.awayMax,
      pageMin: this.stats.pageMin,
      pageCount: this.stats.pageCount
    }).catch(function () {});
  }
};
