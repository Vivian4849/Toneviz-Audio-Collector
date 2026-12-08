/* ============================================================
 * 词序模块 —— 一个链接编号对应一套固定词序
 * ------------------------------------------------------------
 * 规则：
 *   网址加 ?order=1 / ?order=2 / ?order=A ... 同一编号永远同一顺序
 *   不同编号 → 不同的 16 词顺序（所有人看到的一致）
 *   如果 CONFIG.manualOrders 里手动写了某编号的顺序，优先用手动的
 * ============================================================ */

const ORDER = {
  /* 从网址读取编号；没写就默认 1（这样同一个裸链接也是固定顺序） */
  fromUrl() {
    try {
      const v = new URLSearchParams(window.location.search).get('order');
      const d = CONFIG.defaultOrder || '1';
      return (v === null || v === '') ? String(d) : v;
    } catch (e) { return String(CONFIG.defaultOrder || '1'); }
  },

  /* 字符串哈希 → 数字种子（FNV-1a），保证同编号同结果 */
  seedOf(id) {
    const s = String(id);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  },

  /* 伪随机数发生器（mulberry32），同一 seed 输出同一序列 */
  rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  /* 返回这一套顺序：词语对象数组（长度 = CONFIG.words.length） */
  wordsFor(id) {
    const all = CONFIG.words.slice();
    const n = all.length;
    const manual = (CONFIG.manualOrders || {})[String(id)];
    if (Array.isArray(manual) && manual.length === n) {
      const byId = {};
      all.forEach(function (w) { byId[String(w.id)] = w; });
      const out = manual.map(function (x) { return byId[String(x)]; });
      if (out.every(Boolean)) return out; // 手动顺序有效则用手动
    }
    // 自动洗牌：Fisher-Yates，同一编号永远同一结果
    const idx = all.map(function (_, i) { return i; });
    const rand = this.rng(this.seedOf(id));
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp;
    }
    return idx.map(function (i) { return all[i]; });
  },

  /* 返回词 id 的逗号串（写进表格，方便老师核对） */
  sequenceFor(id) {
    return this.wordsFor(id).map(function (w) { return w.id; }).join(',');
  },

  /* 返回可读的词语顺序说明 */
  describeFor(id) {
    return this.wordsFor(id).map(function (w, i) { return (i + 1) + '.' + w.text; }).join('  ');
  }
};

/* 当前这套（页面加载时算一次，全程固定） */
const ORDER_ID = ORDER.fromUrl();
const ORDER_WORDS = ORDER.wordsFor(ORDER_ID);
