/* ============================================================
 * Toneviz 新版框架 · 内容配置（测试语料示范系统）
 * ============================================================
 * 1. ASSETS 填素材文件名（相对 assets/）；留空 = 占位框
 * 2. SCRIPT 是双语配音稿：zh 中文 / it 意大利语
 * 3. LABEL 是所有界面文字：按钮、标题、提示，全部中意双语
 * 4. useTTS=true 时，没有真人语音的页面用浏览器语音合成朗读双语稿
 *    （正式录音到位后，填 ASSETS.audio 路径即自动优先用真人语音）
 * 5. 默认 ?set=test 为 4 词示范；?set=main 切到 16 词正式版
 * 6. pinyin = 不带声调（前测/后测词表）；pinyinTone = 带声调（练习词语页）
 * 7. 录音版本男女声：T1/T3/T5 女声、T2/T4/T6 男声（高变异训练，链接/二维码/标签一致）
 * ============================================================ */

const FRAMEWORK = {
  /* ---------- 基本设置 ---------- */
  set: 'test',
  countSeconds: 15,
  autoStartRound: true,        // 语音播完自动开始倒计时
  // 录制参数：分辨率保持现状（摄像头 1280×720）不变，只压码率以减小体积
  // 20 分钟录制约 180-220MB（原来不设上限可达 300-400MB）；两项都设为 0 则用浏览器默认
  record: {
    videoBitsPerSecond: 1200000,
    audioBitsPerSecond: 64000
  },
  useTTS: true,                // 无真人语音时用浏览器朗读双语指导语
  link: 'https://app.tickwhale.com/h5/toneviz/?id=7ttacieynn1h',
  // 高变异训练：T1/T3/T5 女声，T2/T4/T6 男声；TEST 为 4 词示范，用另一套链接
  linkBySession: {
    T1: 'https://app.tickwhale.com/h5/toneviz/?id=xph0x08lnqw5', T3: 'https://app.tickwhale.com/h5/toneviz/?id=xph0x08lnqw5', T5: 'https://app.tickwhale.com/h5/toneviz/?id=xph0x08lnqw5',
    T2: 'https://app.tickwhale.com/h5/toneviz/?id=7ttacieynn1h', T4: 'https://app.tickwhale.com/h5/toneviz/?id=7ttacieynn1h', T6: 'https://app.tickwhale.com/h5/toneviz/?id=7ttacieynn1h',
    TEST: 'https://app.tickwhale.com/h5/toneviz/?id=ds6uoc8rm3q4'
  },
  email: 'xiangling.jiang01@unipa.it',
  // 视频素材上传链接（SharePoint，末页单独按钮 + 可复制文字）
  uploadUrl: 'https://unipa-my.sharepoint.com/:f:/g/personal/xiangling_jiang01_unipa_it/IgDS58Q5qwHASpO5AdDUx3DqATJGDfzqgWhnmOia54L2cm0',
  backendUrl: 'https://script.google.com/macros/s/AKfycbwqPA51p2TkP1Fb07oynBLEOUawOrCHvzT7CClqaQ70O0gXbxdOjzyFXMOQiXI-Zzak/exec',

  /* ---------- 词表 ---------- */
  // pinyin：无调拼音，用于前测/后测词表；pinyinTone：带调拼音，用于练习词语页
  testWords: [
    { id: 1, text: '妈妈', pinyin: 'ma ma',   pinyinTone: 'mā ma',  it: 'mamma' },
    { id: 2, text: '骑马', pinyin: 'qi ma',   pinyinTone: 'qí mǎ',  it: 'cavalcare un cavallo' },
    { id: 3, text: '马慢', pinyin: 'ma man',  pinyinTone: 'mǎ màn', it: 'il cavallo è lento' },
    { id: 4, text: '骂马', pinyin: 'ma ma',   pinyinTone: 'mà mǎ',  it: 'sgridare il cavallo' }
  ],
  mainWords: [
    { id: 1,  text: '飞机',  pinyin: 'fei ji',    pinyinTone: 'fēi jī',    it: 'aereo' },
    { id: 2,  text: '中国',  pinyin: 'zhong guo', pinyinTone: 'zhōng guó', it: 'Cina' },
    { id: 3,  text: '中午',  pinyin: 'zhong wu',  pinyinTone: 'zhōng wǔ',  it: 'mezzogiorno' },
    { id: 4,  text: '医院',  pinyin: 'yi yuan',   pinyinTone: 'yī yuàn',   it: 'ospedale' },
    { id: 5,  text: '明天',  pinyin: 'ming tian', pinyinTone: 'míng tiān', it: 'domani' },
    { id: 6,  text: '同学',  pinyin: 'tong xue',  pinyinTone: 'tóng xué',  it: 'compagno di classe' },
    { id: 7,  text: '苹果',  pinyin: 'ping guo',  pinyinTone: 'píng guǒ',  it: 'mela' },
    { id: 8,  text: '学校',  pinyin: 'xue xiao',  pinyinTone: 'xué xiào',  it: 'scuola' },
    { id: 9,  text: '老师',  pinyin: 'lao shi',   pinyinTone: 'lǎo shī',   it: 'insegnante' },
    { id: 10, text: '女儿',  pinyin: 'nü er',     pinyinTone: 'nǚ ér',     it: 'figlia' },
    { id: 11, text: '水果',  pinyin: 'shui guo',  pinyinTone: 'shuǐ guǒ',  it: 'frutta' },
    { id: 12, text: '米饭',  pinyin: 'mi fan',    pinyinTone: 'mǐ fàn',    it: 'riso' },
    { id: 13, text: '睡衣',  pinyin: 'shui yi',   pinyinTone: 'shuì yī',   it: 'pigiama' },
    { id: 14, text: '大人',  pinyin: 'da ren',    pinyinTone: 'dà ren',    it: 'adulto' },
    { id: 15, text: '电脑',  pinyin: 'dian nao',  pinyinTone: 'diàn nǎo',  it: 'computer' },
    { id: 16, text: '电视',  pinyin: 'dian shi',  pinyinTone: 'diàn shì',  it: 'televisione' }
  ],
  preWords: [],
  postWords: [],

  /* ---------- 录音版本男女声：T1/T3/T5 女声，T2/T4/T6 男声（与链接/二维码一致） ---------- */
  voiceBySession: {
    T1: 'female', T3: 'female', T5: 'female',
    T2: 'male',   T4: 'male',   T6: 'male', TEST: 'female'
  },
  voiceLabel: {
    female: '女声版录音 / Registrazione femminile',
    male:   '男声版录音 / Registrazione maschile'
  },

  /* ---------- 文件名规则（{姓名}{组别}{次数} 由信息页自动替换） ---------- */
  fileRule: {
    pre:   '{姓名}_{组别}_{次数}_Pre',
    post:  '{姓名}_{组别}_{次数}_Post',
    video: '{组别}_{姓名}_{次数}_录屏_{日期}'
  },

  /* ---------- 个人信息页 ---------- */
  profile: {
    title: '请填写个人信息 / Compila i dati personali',
    hint:  '训练次数已根据链接自动匹配，填写姓名和组别后点击下一步，进入前测词语朗读 / La sessione è compilata automaticamente in base al link: inserisci nome e gruppo, poi clicca “Avanti” per entrare nel pre-test',
    fields: [
      { key: 'name',    label: '姓名 / Nome',        type: 'text',   required: true, placeholder: '请输入姓名 / Inserisci il nome' },
      { key: 'group',   label: '组别 / Gruppo',      type: 'select', required: true,
        options: [
          { value: 'A组', label: 'A组 / Gruppo A' },
          { value: 'B组', label: 'B组 / Gruppo B' }
        ] },
      { key: 'session', label: '训练次数 / Sessione', type: 'auto' }
    ],
    error: '请完整填写姓名和组别 / Compila nome e gruppo'
  },

  /* ---------- 双语指导语（页面显示 + 语音朗读） ---------- */
  SCRIPT: {
    pre: {
      zh: '请大家朗读下面的词语，用手机自带录音设备进行录音，完成之后将录音文件按照要求命名并保存在手机上。',
      it: 'Leggi ad alta voce le parole qui sotto e registra con il registratore del telefono. Al termine, rinomina il file secondo le indicazioni e salvalo sul telefono.'
    },
    qr: {
      zh: '请大家扫描这个二维码，或者通过这个链接进入到 Toneviz 系统。',
      it: 'Scansiona il codice QR oppure apri questo link per entrare nel sistema Toneviz.'
    },
    word: {
      zh: '请大家进入 Toneviz 的词语列表，选择你看到的这个词，然后点击绿色的按钮播放四次示范读音。完成之后在这个在线系统中点击下一步按钮进入正式练习。在正式练习的过程中，你们将不再播放和听示范音，而是根据发音曲线判断并调整你们的发音。',
      it: 'Entra nell’elenco delle parole di Toneviz, seleziona la parola che vedi e clicca sul pulsante verde per ascoltare quattro volte la pronuncia modello. Al termine, clicca su “Avanti” in questo sistema online per iniziare l’esercizio. Durante l’esercizio vero e proprio, non ascolterete più la pronuncia modello: dovrete giudicare e adattare la vostra pronuncia basandovi sulla curva di pronuncia.'
    },
    round1: { zh: '请开始第一轮练习。', it: 'Inizia il primo esercizio.' },
    round2: { zh: '请开始第二轮练习。', it: 'Inizia il secondo esercizio.' },
    round3: { zh: '请开始第三轮练习。', it: 'Inizia il terzo esercizio.' },
    round4: { zh: '请开始第四轮练习。', it: 'Inizia il quarto esercizio.' },
    next: {
      zh: '本词练习结束，接下来请点击下一个词进行练习。',
      it: 'Esercizio per questa parola concluso. Clicca su “Parola successiva” per continuare.'
    },
    trainDone: {
      zh: '本次词语练习到此结束，请在这个在线系统中点击训练完成，进入下一步按钮。',
      it: 'L’esercizio sulle parole è terminato. In questo sistema online, clicca sul pulsante “Completa allenamento, continua” per andare al passaggio successivo.'
    },
    post: {
      zh: '请大家朗读下面的词语，用手机自带录音设备进行录音，完成之后将录音文件按照要求命名并保存在手机上。',
      it: 'Leggi ad alta voce le parole qui sotto e registra con il registratore del telefono. Al termine, rinomina il file secondo le indicazioni e salvalo sul telefono.'
    },
    end: {
      zh: '请点击页面的下载视频按钮，将所有视频和音频按照规定重命名，并把所有文件通过下面的按钮或者链接进行上传。如果你们没有办法通过这个链接上传，请将视频文件上传到 Google Drive 上，之后将下载链接跟其他的音频文件一起发送到老师的邮箱，然后点击已完成打卡按钮。',
      it: 'Clicca il pulsante “Scarica video” nella pagina, rinomina tutti i video e gli audio secondo le indicazioni e carica tutti i file tramite il pulsante o il link qui sotto. Se non riesci a caricare tramite questo link, carica il file video su Google Drive, poi invia il link di download insieme agli altri file audio all’indirizzo email dell’insegnante e infine clicca il pulsante “Check-in completato”.'
    }
  },

  /* ---------- 界面文字：全部中意双语 ---------- */
  LABEL: {
    scene: {
      profile:   '个人信息 / Dati personali',
      pre:       '前测词语 / Parole pre-test',
      qr:        '进入系统 / Entra nel sistema',
      startTrain:'开始训练 / Inizia allenamento',
      word:      '词语 {n}/{t} / Parola {n}/{t}',
      round:     '第 {n} 轮 · {w} / Turno {n} · {w}',
      next:      '下一个词 / Parola successiva',
      trainDone: '训练结束 / Fine allenamento',
      post:      '后测词语 / Parole post-test',
      end:       '全部结束 / Fine'
    },
    btn: {
      next:      '下一步 / Avanti',
      submit:    '下一步 / Avanti',
      start:     '开始训练 / Inizia allenamento',
      startTrain:'开始训练 / Inizia allenamento',
      nextWord:  '下一个词 / Parola successiva',
      finishWord:'完成训练 / Completa allenamento',
      trainDone: '完成训练，进入下一步 / Completa allenamento, continua',
      checkin:   '完成打卡 / Check-in completato',
      checked:   '✓ 已完成打卡，可以关闭系统 / ✓ Check-in completato, puoi chiudere il sistema',
      downloadVideo: '下载视频 / Scarica video',
      videoSaving:   '视频保存中… / Salvataggio video…',
      saveAgain:     '重新保存视频 / Salva di nuovo il video',
      uploadFile:    '上传文件 / Carica file',
      copyLink:      '复制上传链接 / Copia link'
    },
    rec: {
      on:          '● 录制中 / Registrazione',
      off:         '○ 未录制 / Nessuna registrazione',
      starting:    '正在申请摄像头和麦克风权限… / Richiesta di autorizzazione a fotocamera e microfono…',
      denied:      '未获得摄像头/麦克风权限，无法下载录屏 / Autorizzazione negata: registrazione non disponibile',
      unsupported: '当前浏览器不支持录制 / Registrazione non supportata da questo browser',
      ready:       '视频已录制完成，可以下载 / Video pronto, puoi scaricarlo'
    },
    dl: {
      saving:   '正在保存到本地… {pct}% / Salvataggio in corso… {pct}%',
      saved:    '已保存：“{name}”（{size}）。请到你选择的位置或浏览器下载栏查看 / Salvato: “{name}” ({size}). Controlla la cartella scelta o la barra dei download',
      saveFail: '保存没成功：{msg}。视频仍备份在浏览器本地，点“重新保存视频”可以再试一次 / Salvataggio non riuscito: {msg}. Il video resta conservato nel browser: clicca “Salva di nuovo il video” per riprovare',
      cancel:   '你取消了保存。视频已备份在浏览器本地，随时可以再保存 / Salvataggio annullato. Il video è comunque conservato nel browser: puoi salvarlo quando vuoi',
      cached:   '本浏览器另存了一份保险副本（{size}），只用于“下载失败 / 误关页面”时补救，不能代替下载：请点上方【下载视频】存到电脑后再重命名上传。\nNel browser c’è una copia di sicurezza ({size}) solo per il caso di download fallito o pagina chiusa: non sostituisce il download. Salva il video con 【Scarica video】, rinominalo e caricalo.',
      recovered:'已从浏览器本地找回上次的录屏（{size}），现在可以保存了 / Registrazione precedente recuperata dal browser ({size}): ora puoi salvarla',
      cachedSaved:'视频已保存；本浏览器另存了一份保险副本（{size}），仅在原文件丢失时可点“重新保存视频”再取。\nVideo salvato; nel browser resta una copia di sicurezza ({size}): se il file si perde, clicca “Salva di nuovo il video”.',
      started: '视频已开始下载：“{name}”。请到浏览器右上角的下载栏查看 / Download di “{name}” avviato. Controlla la barra dei download in alto a destra del browser',
      noVideo: '视频尚未准备好，暂时无法下载。请稍等片刻或告知老师 / Video non ancora pronto, download non disponibile. Attendi un momento o avvisa l’insegnante',
      lost: '视频未能保存（录制可能被中断）。请用电脑或手机自带的录屏功能备份，并告知老师 / Video non salvato (registrazione interrotta). Usa la registrazione dello schermo del computer o dello smartphone e avvisa l’insegnante'
    },
    recover: {
      title:   '检测到上次没有保存成功的录屏（{name} {size} {time}），要不要现在保存？ / È stata trovata una registrazione non salvata ({name} {size} {time}). Vuoi salvarla ora?',
      save:    '保存这个视频 / Salva questo video',
      discard: '不要了，删除本地备份 / Elimina la copia locale',
      done:    '已保存，可以关闭本页了 / Salvato: puoi chiudere la pagina',
      gone:    '本地备份已删除 / Copia locale eliminata'
    },
    fnLabel: {
      pre:  '前测录音文件名（照此改名） / Nome file pre-test (rinomina così)',
      post: '后测录音文件名（照此改名） / Nome file post-test (rinomina così)'
    },
    doneTitle: '训练到此结束 / Allenamento concluso',
    doneSub:   '{n} 个词全部练习完成 / Tutte le {n} parole completate',
    endEm: {
      zh: '并把所有文件通过下面的按钮或者链接进行上传。',
      it: 'e carica tutti i file tramite il pulsante o il link qui sotto.'
    },
    endTitle:  '本次训练到此全部结束 / Allenamento concluso',
    endSub:    '请点击页面的下载视频按钮，将所有视频和音频按照规定重命名，并把所有文件通过下面的按钮或者链接进行上传。如果你们没有办法通过这个链接上传，请将视频文件上传到 Google Drive 上，之后将下载链接跟其他的音频文件一起发送到老师的邮箱，然后点击已完成打卡按钮。 / Clicca il pulsante “Scarica video” nella pagina, rinomina tutti i video e gli audio secondo le indicazioni e carica tutti i file tramite il pulsante o il link qui sotto. Se non riesci a caricare tramite questo link, carica il file video su Google Drive, poi invia il link di download insieme agli altri file audio all’indirizzo email dell’insegnante e infine clicca il pulsante “Check-in completato”.',
    endFiles:  {
      title: '需提交的文件与命名 / File da consegnare e nomi',
      pre:   '前测录音 / Registrazione pre-test',
      post:  '后测录音 / Registrazione post-test',
      video: '系统录屏 / Registrazione schermo'
    },
    upload: {
      title:  '文件上传链接 / Link per caricare i file',
      hint:   '点击下面的链接即可复制，粘贴到浏览器打开 / Clicca il link qui sotto per copiarlo, poi incollalo nel browser',
      emailLabel: '老师邮箱 / Email dell’insegnante',
      copied: '✓ 链接已复制 / Link copiato',
      fail:   '复制失败，请长按或手动选择链接文字 / Copia non riuscita: seleziona il testo manualmente'
    },
    startTitle:'Toneviz 训练流程 / Flusso di allenamento Toneviz',
    startHint: '请先点击下面的按钮进入系统 / Clicca il pulsante qui sotto per entrare',
    startSub:  '（首次点击用于开启语音自动播放，并申请摄像头 / 麦克风权限）/(Il primo clic attiva l’audio e richiede l’autorizzazione a fotocamera e microfono)',
    startBtn:  '进入系统 / Entra nel sistema',
    audioOn:   '🔊 语音自动播放 / Riproduzione automatica',
    audioTTS:  '🔊 浏览器语音朗读 / Voce del browser',
    audioOff:  '🔇 语音待提供：'
  },

  /* ---------- 素材位（路径相对 assets/；留空=占位框） ---------- */
  ASSETS: {
    audio: {
      pre: 'audio/pre.mp3', qr: 'audio/qr.mp3', word: 'audio/word.mp3',
      round1: 'audio/round1.mp3', round2: 'audio/round2.mp3',
      round3: 'audio/round3.mp3', round4: 'audio/round4.mp3',
      next: 'audio/next.mp3', trainDone: 'audio/trainDone.mp3',
      post: 'audio/post.mp3', end: 'audio/end.mp3'
    },
    demoAudio: {
      female: '',   // T1 / T3 / T5 女声示范音
      male:   ''    // T2 / T4 / T6 男声示范音
    },
    image: {
      qr: 'qr/qr.png',
      // 高变异训练二维码：T1/T3/T5 女声用 qr-female.png，T2/T4/T6 男声用 qr.png，TEST 用示范码
      qrBySession: {
        T1: 'qr/qr-female.png', T3: 'qr/qr-female.png', T5: 'qr/qr-female.png',
        T2: 'qr/qr.png', T4: 'qr/qr.png', T6: 'qr/qr.png',
        TEST: 'qr/qr-test.png'
      },
      roundCurves: ['curves/round1.png','curves/round2.png','curves/round3.png','curves/round4.png'],
      words: []                                                  // 词语页已改为纯文字，不再用图
    }
  },

  /* ---------- 占位框说明 ---------- */
  SLOT_LABEL: {
    audio: {
      pre: '语音 01｜前测指导语 / Istruzioni pre-test',
      qr: '语音 02｜二维码指导语 / Istruzioni QR',
      word: '语音 03｜词语页指导语 / Istruzioni parola',
      round1: '语音 04｜第一轮 / Turno 1',
      round2: '语音 05｜第二轮 / Turno 2',
      round3: '语音 06｜第三轮 / Turno 3',
      round4: '语音 07｜第四轮 / Turno 4',
      next: '语音 08｜下一个词 / Parola successiva',
      trainDone: '语音 09｜本次词语练习结束 / Fine esercizio sulle parole',
      post: '语音 10｜后测指导语 / Istruzioni post-test',
      end: '语音 11｜全部结束 / Fine'
    },
    demoAudio: {
      female: '示范音 A｜女声 / Modello femminile',
      male:   '示范音 B｜男声 / Modello maschile'
    },
    image: {
      qr: '二维码图片 / Codice QR',
      roundCurves: ['第 1 轮练习 / Esercizio turno 1','第 2 轮练习 / Esercizio turno 2','第 3 轮练习 / Esercizio turno 3','第 4 轮练习 / Esercizio turno 4'],
      words: []
    }
  }
};
