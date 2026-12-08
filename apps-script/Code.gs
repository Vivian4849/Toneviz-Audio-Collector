/* ============================================================
 * Toneviz 训练系统 —— Google 后端信使
 * ------------------------------------------------------------
 * 这个文件放在 Google Apps Script 里，负责：
 *   1. 把每一次点击、每一个时间戳写入 Google Sheet（事件记录表，新记录追加在最后一行）
 *   2. 把录音文件保存到 Google Drive
 *   3. 记录完成打卡时间、词序编号
 * ============================================================ */

// ↓↓↓ 保持 'AUTO' 即可，不用找 ID ↓↓↓
// AUTO = 自动识别当前表格 / 自动创建「Toneviz 录音」文件夹
// 只有当你想把数据写到别的表格或文件夹时，才把对应 ID 填进引号里
const SHEET_ID = 'AUTO';
const DRIVE_FOLDER_ID = 'AUTO';

// 表名（可以改，但要和下面代码里的名字一致）
const SHEET_LOG = '事件记录';
const SHEET_SUMMARY = '学习者汇总';

const HEADERS_LOG = [
  '会话ID', '姓名', '日期', '组别', '登录时间',
  '事件序号', '事件', '详情', '客户端时间', '服务器时间'
];
const HEADERS_SUMMARY = [
  '会话ID', '姓名', '日期', '组别', '登录时间',
  '最后活动时间', '总时长(秒)', '事件数', '录音数',
  '切屏次数', '离开总秒数', '最长离开秒数', '最短页面停留(秒)',
  '词序编号', '词序', '打卡时间'
];

/* ---------- HTTP 入口 ---------- */

function doGet(e) {
  const action = (e && e.parameter) ? e.parameter.action : '';
  if (action === 'board') {
    try {
      const ss = getSpreadsheet();
      const sh = ss.getSheetByName(SHEET_SUMMARY);
      if (!sh || sh.getLastRow() <= 1) return respond([['暂无数据']]);
      const rows = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
      return respond(rows);
    } catch (err) {
      return respond({ ok: false, error: String(err && err.message ? err.message : err) });
    }
  }
  const html = '<h2>Toneviz 后端已就绪</h2><p>把这个网址填到网页的 config.js 里的 appsScriptUrl。</p>';
  return ContentService.createTextOutput(html).setMimeType(ContentService.MimeType.HTML);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return respond({ ok: false, error: 'EMPTY_BODY' });
    }
    const data = JSON.parse(e.postData.contents);
    const action = data.action || '';

    if (action === 'log') {
      const seq = appendLog(data);
      updateSummary(data, false, seq);
    } else if (action === 'monitor') {
      updateMonitor(data);
    } else if (action === 'audio') {
      saveAudio(data);
      const seq = appendLog({
        sessionId: data.sessionId, name: data.name, date: data.date,
        group: data.group, loginTime: data.loginTime,
        event: '上传录音', detail: data.filename, clientTime: data.clientTime
      });
      updateSummary(data, true, seq);
    } else if (action === 'checkin') {
      // 打卡记录写入「事件记录」表的最后一行
      const seq = appendLog(data);
      updateSummary(data, false, seq);
      updateCheckin(data);
    } else {
      return respond({ ok: false, error: 'UNKNOWN_ACTION' });
    }

    return respond({ ok: true });
  } catch (err) {
    return respond({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Sheet 操作 ---------- */

/* ---------- ID 自动识别 ---------- */

const PROP_SHEET = 'TONEVIZ_SHEET_ID';
const PROP_FOLDER = 'TONEVIZ_FOLDER_ID';

function isAuto_(v) {
  return !v || v === 'AUTO' || String(v).indexOf('PASTE_') === 0;
}

function getSpreadsheet() {
  return SpreadsheetApp.openById(resolveSheetId_());
}

/* 表格 ID：优先用填写的；否则用上次 setupSheets 记下的；再否则取当前绑定表格 */
function resolveSheetId_() {
  if (!isAuto_(SHEET_ID)) return SHEET_ID;
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty(PROP_SHEET);
  if (saved) {
    try { SpreadsheetApp.openById(saved); return saved; } catch (e) {}
  }
  let active = null;
  try { active = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (active) {
    props.setProperty(PROP_SHEET, active.getId());
    return active.getId();
  }
  throw new Error('SHEET_ID_NOT_SET：请从 Google 表格里打开「扩展程序 → Apps Script」，再运行一次 setupSheets');
}

/* 录音文件夹 ID：优先用填写的；否则用记下的；再否则自动找/建「Toneviz 录音」 */
function resolveFolderId_() {
  if (!isAuto_(DRIVE_FOLDER_ID)) return DRIVE_FOLDER_ID;
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty(PROP_FOLDER);
  if (saved) {
    try { DriveApp.getFolderById(saved); return saved; } catch (e) {}
  }
  const name = 'Toneviz 录音';
  const it = DriveApp.getFoldersByName(name);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(name);
  props.setProperty(PROP_FOLDER, folder.getId());
  return folder.getId();
}

function ensureSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sh.setFrozenRows(1);
    setTextColumns_(sh, name);
  } else {
    // 如果表已存在但没有表头，补上
    if (sh.getLastRow() === 0) sh.appendRow(headers);
    // 兼容旧表：表头比新版本少时，在末尾补齐缺失的列（不覆盖已有数据）
    const oldCount = sh.getLastColumn();
    if (oldCount < headers.length) {
      const missing = headers.slice(oldCount);
      sh.getRange(1, oldCount + 1, 1, missing.length).setValues([missing]);
      sh.getRange(1, oldCount + 1, 1, missing.length).setFontWeight('bold');
    }
  }
  return sh;
}

/* 找到某个会话在汇总表里的行号；找不到返回 -1 */
function findSummaryRow(sh, sessionId) {
  const last = sh.getLastRow();
  if (last > 1) {
    const ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (ids[i][0] === sessionId) return i + 2;
    }
  }
  return -1;
}

function appendLog(d) {
  const ss = getSpreadsheet();
  const sh = ensureSheet(ss, SHEET_LOG, HEADERS_LOG);
  const serverTime = new Date();
  const seq = countEvents(d.sessionId) + 1;
  sh.appendRow([
    d.sessionId || '',
    d.name || '',
    d.date || '',
    d.group || '',
    d.loginTime || '',
    seq,
    d.event || '',
    d.detail || '',
    d.clientTime || '',
    formatTime(serverTime)
  ]);
  return seq;
}

function countEvents(sessionId) {
  const ss = getSpreadsheet();
  const sh = ss.getSheetByName(SHEET_LOG);
  if (!sh || sh.getLastRow() <= 1) return 0;
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  let n = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === sessionId) n++;
  }
  return n;
}

function updateSummary(d, isAudio, events) {
  const ss = getSpreadsheet();
  const sh = ensureSheet(ss, SHEET_SUMMARY, HEADERS_SUMMARY);
  const sessionId = d.sessionId || '';
  if (!sessionId) return;

  const row = findSummaryRow(sh, sessionId);
  const endIso = d.clientTime || new Date().toISOString();
  const loginMs = Date.parse(d.loginTime || '');
  const endMs = Date.parse(endIso);
  const seconds = (isNaN(loginMs) || isNaN(endMs)) ? '' : Math.max(0, Math.round((endMs - loginMs) / 1000));
  const order = d.order || '';
  const sequence = d.wordSequence || '';

  if (row === -1) {
    sh.appendRow([
      sessionId, d.name || '', d.date || '', d.group || '', d.loginTime || '',
      formatTime(new Date()), seconds, events, isAudio ? 1 : 0,
      '', '', '', '', order, sequence, ''
    ]);
  } else {
    const old = sh.getRange(row, 1, 1, HEADERS_SUMMARY.length).getValues()[0];
    sh.getRange(row, 1, 1, HEADERS_SUMMARY.length).setValues([[
      sessionId, d.name || old[1], d.date || old[2], d.group || old[3], d.loginTime || old[4],
      formatTime(new Date()), seconds, events,
      (Number(old[8]) || 0) + (isAudio ? 1 : 0),
      old[9] === undefined ? '' : old[9],
      old[10] === undefined ? '' : old[10],
      old[11] === undefined ? '' : old[11],
      old[12] === undefined ? '' : old[12],
      order || old[13] || '',
      sequence || old[14] || '',
      old[15] === undefined ? '' : old[15]
    ]]);
  }
}

/* 写入过程监测统计：切屏次数 / 离开总秒数 / 最长离开 / 最短页面停留 */
function updateMonitor(d) {
  const ss = getSpreadsheet();
  const sh = ensureSheet(ss, SHEET_SUMMARY, HEADERS_SUMMARY);
  const sessionId = d.sessionId || '';
  if (!sessionId) return;

  const row = findSummaryRow(sh, sessionId);
  const st = d.stats || {};
  const values = [
    st.awayCount || 0,
    st.awayTotal || 0,
    st.awayMax || 0,
    (st.pageMin === null || st.pageMin === undefined) ? '' : st.pageMin
  ];

  if (row === -1) {
    sh.appendRow([sessionId, '', '', '', '', formatTime(new Date()), '', '', 0,
      values[0], values[1], values[2], values[3], d.order || '', d.wordSequence || '', '']);
    return;
  }

  sh.getRange(row, 10, 1, 4).setValues([values]);
}

/* 完成打卡：写汇总表最后一列「打卡时间」 */
function updateCheckin(d) {
  const ss = getSpreadsheet();
  const sh = ensureSheet(ss, SHEET_SUMMARY, HEADERS_SUMMARY);
  const sessionId = d.sessionId || '';
  if (!sessionId) return;
  const row = findSummaryRow(sh, sessionId);
  if (row === -1) return;
  sh.getRange(row, 14, 1, 3).setValues([[
    d.order || '',
    d.wordSequence || '',
    formatTime(new Date())
  ]]);
}

/* 日期/时间列强制为纯文本，避免 Google Sheets 自动解析成日期对象（会因时区显示成前一天 16:00） */
function setTextColumns_(sh, name) {
  if (!sh) return;
  const cols = (name === SHEET_LOG) ? [3, 5, 9]
             : (name === SHEET_SUMMARY ? [3, 5, 6] : []);
  const rows = Math.max(sh.getMaxRows(), 2);
  cols.forEach(function (c) {
    sh.getRange(1, c, rows, 1).setNumberFormat('@');
  });
}

function formatTime(date) {
  const tz = Session.getScriptTimeZone() || 'Asia/Shanghai';
  return Utilities.formatDate(date, tz, 'yyyy-MM-dd HH:mm:ss');
}

/* ---------- Drive 操作 ---------- */

function saveAudio(d) {
  if (!d.base64) throw new Error('NO_AUDIO_DATA');

  const bytes = Utilities.base64Decode(d.base64);
  const mime = d.mimeType || 'audio/webm';
  const name = sanitizeFilename(d.filename || ('recording_' + Date.now()));

  const folder = DriveApp.getFolderById(resolveFolderId_());

  // 同名文件先移入回收站，避免重录留下多份
  const existing = folder.getFilesByName(name);
  while (existing.hasNext()) {
    const f = existing.next();
    try { f.setTrashed(true); } catch (e) {}
  }

  const blob = Utilities.newBlob(bytes, mime, name);
  folder.createFile(blob);
}

function sanitizeFilename(name) {
  // 去掉路径符号，保留中文、字母、数字、下划线和点
  return String(name).replace(/[\\/:*?"<>|]/g, '_').slice(0, 180);
}

/* ---------- 一次性初始化：在 Apps Script 编辑器里运行这个函数 ---------- */

function setupSheets() {
  const ss = getSpreadsheet();
  ensureSheet(ss, SHEET_LOG, HEADERS_LOG);
  ensureSheet(ss, SHEET_SUMMARY, HEADERS_SUMMARY);
  const folderId = resolveFolderId_();
  // 把日期列设为纯文本（旧表也一并修正）
  setTextColumns_(ss.getSheetByName(SHEET_LOG), SHEET_LOG);
  setTextColumns_(ss.getSheetByName(SHEET_SUMMARY), SHEET_SUMMARY);
  Logger.log('✅ 表格已就绪：' + ss.getName());
  Logger.log('✅ 工作表：' + SHEET_LOG + ' / ' + SHEET_SUMMARY);
  Logger.log('✅ 录音文件夹已就绪：Toneviz 录音（ID: ' + folderId + '）');
  Logger.log('下一步：部署 → 新建部署 → 类型「Web 应用」→ 执行身份「我」→ 访问权限「任何人」→ 部署，然后把 /exec 网址填到 config.js。');
}
