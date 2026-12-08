/* ============================================================
 * 配置文件 —— 你平时只需要改这个文件
 * ============================================================
 * 1. appsScriptUrl：后端网址（已填好，不用再动）
 * 2. words：训练词表，可以任意个数（用「词语录入.html」生成整段）
 * 3. testWords：测试用的小词表，网址加 ?set=test 时使用
 * 4. qrVoice / qrVoiceByOrder：哪套链接用女声示范、哪套用男声示范
 * 5. teacherEmail：前后测录音 + 系统录屏发给谁
 * 6. testFileNameRule：前后测录音的文件名规则（学生照着改名）
 * ============================================================ */

const CONFIG = {
  // ↓↓↓ Apps Script 部署后的网址（已填好）↓↓↓
  appsScriptUrl: 'https://script.google.com/macros/s/AKfycbwqPA51p2TkP1Fb07oynBLEOUawOrCHvzT7CClqaQ70O0gXbxdOjzyFXMOQiXI-Zzak/exec',

  // 每个词要操作几轮
  roundsPerWord: 4,

  // ---------- 词序设置 ----------
  // 网址加 ?order=1 / ?order=2 ... 同一编号 = 同一顺序，两组用同一链接即同内容
  defaultOrder: '1',
  // 手动指定某编号的精确顺序（填词语的 id）。留空 {} 则按编号自动生成固定顺序。
  // 注意：数组长度必须等于当前词表的词数，否则该条不生效（自动顺序兜底）。
  // test 这套留给「4 词测试链接」用，顺序就是你在 testWords 里写的先后。
  manualOrders: {
    test: [1, 2, 3, 4]
  },
  // 「链接清单」页面要列几套链接
  linkSetCount: 6,

  // ---------- 语音提示预留位（把音频放进 assets/audio/ 再填路径） ----------
  entryAudio: '',   // 进入系统前的说明
  followAudio: '',  // 跟读界面（4-1~4-4）的提示

  // 训练结束后，学生把「手机前后测录音 + 系统录屏」发到这个邮箱
  teacherEmail: 'xiangling.jiang01@unipa.it',

  // ---------- 前后测：学生用手机录音，系统只提示文件名 ----------
  // 文件名规则：姓名_组别_T次数_Pre（前测） / 姓名_组别_T次数_Post（后测）
  // {次数} 自动取本链接的词序编号（?order=1 → T1），和测试链接一一对应
  testFileNameRule: '{姓名}_{组别}_{次数}_{阶段}',
  // 阶段写法（Pre / Post 固定英文，便于老师按文件名排序）
  testFilePhase: { pre: 'Pre', post: 'Post' },

  // ---------- 前测 / 后测要读的词 ----------
  // 留空 [] = 直接用训练词表 words（顺序按你写的先后）
  // 想单独指定，就照 words 的格式写一份，例如：
  //   preTestWords: [ { id: 1, text: '妈妈', pinyin: 'ma ma', it: 'mamma' }, ... ],
  preTestWords: [],
  postTestWords: [],

  // ---------- 二维码（第一步）----------
  // 女声示范 / 男声示范 / 测试（4 词试跑用第三张）
  qrVoice: {
    female: 'assets/qr/female-demo.png',
    male: 'assets/qr/male-demo.png',
    test: 'assets/qr/test-demo.png'
  },
  qrLinkVoice: {
    female: 'https://app.tickwhale.com/h5/toneviz/?id=xph0x08lnqw5',
    male: 'https://app.tickwhale.com/h5/toneviz/?id=7ttacieynn1h',
    test: 'https://app.tickwhale.com/h5/toneviz/?id=ds6uoc8rm3q4'
  },
  // 哪个编号用哪个人声。留空 {} = 奇数编号女声、偶数编号男声（1/3/5 女声，2/4/6 男声）
  // 想单独改某一条，例如：{ '7': 'male', '8': 'female' }
  // 'test' = 测试链接专用二维码
  qrVoiceByOrder: {
    test: 'test'
  },

  // 页面 5：第二步「播放四次」试听提示图
  listenImage: 'assets/steps/play-hint.png',
  // 页面 6：第三步「跟读提示」图
  shadowImage: 'assets/steps/shadow-hint.png',
  // 页面 8：4 轮跟读操作图（4-1 ~ 4-4）
  stepImages: [
    'assets/steps/round1.png',
    'assets/steps/round2.png',
    'assets/steps/round3.png',
    'assets/steps/round4.png'
  ],

  // ---------- 训练词表（个数不限，建议用「词语录入.html」生成整段） ----------
  // 字段：id（1 开始连续编号，不要改）、text（中文）、pinyin、it（意大利语）
  words: [
    { id: 1,  text: '飞机',  pinyin: 'fei ji',  it: 'aereo' },
    { id: 2,  text: '中国',  pinyin: 'zhong guo',  it: 'Cina' },
    { id: 3,  text: '中午',  pinyin: 'zhong wu',  it: 'mezzogiorno' },
    { id: 4,  text: '医院',  pinyin: 'yi yuan',  it: 'ospedale' },
    { id: 5,  text: '明天',  pinyin: 'ming tian',  it: 'domani' },
    { id: 6,  text: '同学',  pinyin: 'tong xue',  it: 'compagno di classe' },
    { id: 7,  text: '苹果',  pinyin: 'ping guo',  it: 'mela' },
    { id: 8,  text: '学校',  pinyin: 'xue xiao',  it: 'scuola' },
    { id: 9,  text: '老师',  pinyin: 'lao shi',  it: 'insegnante' },
    { id: 10, text: '女儿',  pinyin: 'nü er',  it: 'figlia' },
    { id: 11, text: '水果',  pinyin: 'shui guo',  it: 'frutta' },
    { id: 12, text: '米饭',  pinyin: 'mi fan',  it: 'riso' },
    { id: 13, text: '睡衣',  pinyin: 'shui yi',  it: 'pigiama' },
    { id: 14, text: '大人',  pinyin: 'da ren',  it: 'adulto' },
    { id: 15, text: '电脑',  pinyin: 'dian nao',  it: 'computer' },
    { id: 16, text: '电视',  pinyin: 'dian shi',  it: 'televisione' }
  ],

  // ---------- 测试用词表（网址加 ?set=test 时使用） ----------
  // 用于小规模试跑，不影响正式训练词表
  testWords: [
    { id: 1, text: '妈妈', pinyin: 'ma ma', it: 'mamma' },
    { id: 2, text: '骑马', pinyin: 'qi ma', it: 'cavalcare un cavallo' },
    { id: 3, text: '马慢', pinyin: 'ma man', it: 'il cavallo è lento' },
    { id: 4, text: '骂马', pinyin: 'ma ma', it: 'sgridare il cavallo' }
  ]
};

/* ---------- 词表切换：网址加 ?set=test 用测试词表 ---------- */
CONFIG.activeWordSet = 'main';
(function () {
  let set = '';
  try {
    set = new URLSearchParams(window.location.search).get('set') || '';
  } catch (e) { set = ''; }
  if (set === 'test' && Array.isArray(CONFIG.testWords) && CONFIG.testWords.length) {
    CONFIG.words = CONFIG.testWords;
    CONFIG.activeWordSet = 'test';
  }
})();

/* ---------- 某个词序编号用哪套二维码 ---------- */
CONFIG.voiceFor = function (orderId) {
  const map = CONFIG.qrVoiceByOrder || {};
  const key = String(orderId);
  if (map[key] === 'male' || map[key] === 'female' || map[key] === 'test') return map[key];
  // 测试链接默认用测试二维码
  if (key === 'test') return 'test';
  const n = parseInt(key.replace(/[^0-9]/g, ''), 10);
  if (!isNaN(n) && n % 2 === 0) return 'male';
  return 'female';
};
