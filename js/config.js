/* ============================================================
 * 配置文件 —— 你平时只需要改这个文件
 * ============================================================
 * 1. appsScriptUrl：把 Google Apps Script 部署后的网址粘到下面引号里
 * 2. words：16 个词的信息。词语文字和图片文件名都在这里改
 * 3. namingRule：录音文件的命名规则（页面 2 和页面 7 会显示给学习者看）
 * ============================================================ */

const CONFIG = {
  // ↓↓↓ 把 Apps Script Web App 的网址粘贴到这里（部署后会得到）↓↓↓
  appsScriptUrl: 'https://script.google.com/macros/s/AKfycbwqPA51p2TkP1Fb07oynBLEOUawOrCHvzT7CClqaQ70O0gXbxdOjzyFXMOQiXI-Zzak/exec',

  // 每个词要操作几轮（你要求的是 4 轮）
  roundsPerWord: 4,

  // ---------- 词序设置 ----------
  // 网址加 ?order=1 / ?order=2 ... 同一编号 = 同一顺序，两组用同一链接即同内容
  // 默认编号（网址没写 order 时用）：
  defaultOrder: '1',
  // 手动指定某编号的顺序（填词语的 id，1~16）。留空 {} 则自动按编号生成固定顺序。
  // 例：'1': [3, 7, 1, 12, 5, 9, 2, 15, 4, 11, 6, 16, 8, 13, 10, 14]
  manualOrders: {},

  // ---------- 语音提示预留位（把音频文件放进 assets/audio/ 再填路径） ----------
  // 进入系统前播放的要求说明（摄像头录像要求）
  entryAudio: '',
  // 跟读界面（4-1~4-4 那页）的语音提示
  followAudio: '',

  // 录像结束后提示学生把视频发到这个邮箱
  teacherEmail: '',

  // 录音文件命名规则说明（前测/后测各录一次，一张图片读完所有词）
  namingRule: '{组别}_{姓名}_{阶段}_{日期}',
  namingRuleNote: {
    zh: '例如：G1_张三_前测_2026-12-08。录音时你可以修改文件名。',
    it: 'Esempio: G1_ZhangSan_pre_2026-12-08. Puoi modificare il nome durante la registrazione.'
  },

  // 前测 / 后测的词语图片（一张图片包含所有词语，学生按顺序朗读）
  preImage: 'assets/words/pre-words.png',
  postImage: 'assets/words/post-words.png',

  // 阶段代码（用于文件名）
  phaseCode: {
    pre: '前测',
    post: '后测'
  },

  // Toneviz 二维码图片路径（页面 3）
  qrImage: 'assets/qr/qr-toneviz.png',
  qrLink: 'https://app.tickwhale.com/h5/toneviz/?id=nbpk242t18bp',

  // 页面 4：第二步「播放四次」试听提示图
  listenImage: 'assets/steps/play-hint.png',

  // 页面 5：第三步「跟读提示」图
  shadowImage: 'assets/steps/shadow-hint.png',

  // 页面 7：4 轮跟读操作图（4-1 ~ 4-4）
  stepImages: [
    'assets/steps/round1.png',
    'assets/steps/round2.png',
    'assets/steps/round3.png',
    'assets/steps/round4.png'
  ],

  // 16 个词：只需要 id / 中文词语 / 拼音 / 意大利语翻译，不需要配图片
  // it = 意大利语翻译，会显示在「当前练习词语」页和四轮跟读页
  // 建议用「词语录入.html」生成整段，避免手写格式出错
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
    { id: 10,  text: '女儿',  pinyin: 'nü er',  it: 'figlia' },
    { id: 11,  text: '水果',  pinyin: 'shui guo',  it: 'frutta' },
    { id: 12,  text: '米饭',  pinyin: 'mi fan',  it: 'riso' },
    { id: 13,  text: '睡衣',  pinyin: 'shui yi',  it: 'pigiama' },
    { id: 14,  text: '大人',  pinyin: 'da ren',  it: 'adulto' },
    { id: 15,  text: '电脑',  pinyin: 'dian nao',  it: 'computer' },
    { id: 16,  text: '电视',  pinyin: 'dian shi',  it: 'televisione' }
  ]
};
