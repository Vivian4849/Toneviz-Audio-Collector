/* ============================================================
 * 双语文本 —— 中文 / 意大利语
 * 页面上所有提示和按钮都从这里读取
 * ============================================================ */

const I18N = {
  zh: {
    appTitle: '汉语声调训练系统',
    appSubtitle: 'Toneviz 语音练习',
    progress: '进度',
    pageIndicator: '第 {n} 页 / 共 11 页',
    next: '下一步',
    loading: '处理中，请稍候…',
    error: '出了点问题，请重试。如果一直失败，请刷新页面。',
    saved: '已保存',
    saveFailed: '保存失败，请检查网络后重试',
    required: '请先填写完整信息',

    // 页面 1：进入前说明 + 摄像头
    intro_title: '进入系统前请阅读',
    intro_hint1: '请先听下面的语音说明，了解今天的训练要求。',
    intro_hint2: '训练全程会打开摄像头和麦克风，录制你本人练习的过程。视频只保存在你自己的电脑上，训练结束后由你用邮件发给老师。请不要分段录制，中途不要关闭摄像头。',
    intro_audioLabel: '语音说明（点下方播放按钮收听）',
    intro_cameraIdle: '摄像头尚未开启。点击「我已了解，开启摄像头」后开始全程录像。',
    intro_cameraOn: '摄像头与麦克风已开启，正在全程录像。',
    intro_cameraDenied: '没有获得摄像头权限。请允许浏览器使用摄像头和麦克风后点「重试」，或选择跳过录像继续（会被记录）。',
    intro_cameraNoSupport: '当前浏览器不支持录像，请使用 Chrome 或 Edge。',
    intro_cameraSkipped: '已选择不录像继续，系统会记录这个情况。',
    intro_begin: '我已了解，开启摄像头并开始',
    intro_retry: '重试开启摄像头',
    intro_skip: '跳过录像，继续训练',
    intro_cameraNote: '录像只拍你本人和你的声音，不录制电脑屏幕。视频不会自动上传，只保存在你的电脑里。',

    // 页面 2
    p1_title: '个人信息',
    p1_subtitle: '请填写你的信息，然后点击下一步',
    p1_name: '姓名',
    p1_name_ph: '请输入姓名',
    p1_date: '日期',
    p1_group: '组别',
    p1_group_ph: '例如：G1',
    p1_order: '本次词序方案：{id}',

    // 页面 3 / 10 前后测词表（学生用手机录音，系统内不录音）
    p2_title_pre: '前测：用手机录音',
    p2_title_post: '后测：用手机录音',
    p2_hint: '请打开手机的录音机，按顺序把下面的词读一遍，只录一段。',
    p2_fileLabel: '录完把文件名改成（点右侧按钮复制）：',
    p2_copyName: '复制文件名',
    p2_copied: '已复制文件名：{name}',
    p2_sendHint: '训练全部结束后，把这段录音和系统录屏一起发到老师邮箱。',

    // 页面 4
    p3_title: '第一步：打开 Toneviz',
    p3_hint1: '请用手机扫描下面的二维码，或点击下方链接进入 Toneviz。',
    p3_hint2: '打开后把手机放在旁边，下一步开始试听。',
    p3_qrAlt: 'Toneviz 二维码',

    // 页面 5：第二步 试听
    p4_title: '第二步：试听',
    p4_hint: '请先看下面的提示，然后点击「开始试听」，在 Toneviz 里仔细听单词的发音。听完后点击「试听完成」。',
    p4_listenAlt: '第二步：播放四次提示图',
    p4_startListen: '开始试听',
    p4_started: '正在试听…',
    p4_listenDone: '试听完成，进入下一步',
    p4_startedHint: '试听完成后点击上面的按钮，系统会自动带你进入下一步。',
    p4_needStart: '请先点击「开始试听」',
    p4_needDone: '请先点击「试听完成」',

    // 页面 6：跟读提示（无序号）
    p5_shadowTitle: '跟读提示',
    p5_shadowHint: '请按下面的提示，在 Toneviz 里跟读练习。看完后点击「开始训练」，按顺序完成每个词的 4 轮练习。',
    p5_shadowAlt: '跟读提示图',

    // 页面 7：当前练习词语
    word_title: '当前练习词语',
    word_hint: '请打开 Toneviz 的词语列表，切换到这个词语即可。',
    word_progress: '第 {n} 个词 / 共 {total} 个',
    word_start: '开始训练',

    // 页面 8：四轮操作
    p7_title: '操作步骤',
    p7_wordProgress: '第 {n} 个词 / 共 {total} 个',
    p7_roundLabel: '轮次',
    p7_nextRound: '下一轮',
    p7_nextWord: '进入下一个词',
    p7_finishTraining: '完成训练，进入下一步',
    p7_needFinish: '请先完成本词的 4 轮，再进入下一个词',
    p7_stepAlt: '操作步骤图 {n}',
    p7_audioLabel: '语音提示（点下方播放按钮收听）',

    // 页面 9：训练结束
    p8_trainTitle: 'Toneviz 训练结束',
    p8_trainHint1: '你已经完成了所有词语的 Toneviz 训练。',
    p8_trainHint2: '接下来进行后测：打开手机录音机，按提示朗读词语。',

    // 页面 11：全部结束
    p10_title: '训练结束',
    p10_hint1: '感谢你的参与！',
    p10_hint2: '你的操作记录已经保存。请点击「完成打卡」，然后按提示把手机录音和系统录屏发给老师。',
    p10_checkin: '完成打卡',
    p10_checked: '已打卡',
    p10_checking: '正在打卡…',
    p10_doneHint: '打卡已记录。请按弹出的提示，把手机录音和系统录屏发到老师邮箱。',
    p10_order: '本次词序方案：{id}',

    // 结束对话框
    modal_title: '训练完成 · 请把文件发给老师',
    modal_hint1: '请把下面这些文件作为附件发给老师：手机录音在手机的录音机里，录屏在电脑的「下载」文件夹里。',
    modal_hint1_nv: '本次没有录到系统录屏。请把手机上的前测、后测录音发给老师，并说明录屏缺失的原因。',
    modal_fPre: '前测录音',
    modal_fPost: '后测录音',
    modal_fVideo: '系统录屏',
    modal_email: '老师邮箱',
    modal_mailto: '打开邮件（已填好内容）',
    modal_download: '重新下载录屏',
    modal_copy: '复制邮箱',
    modal_copied: '已复制：{email}',
    modal_attachTip: '邮件已打开：请手动把文件添加为附件后再发送。',
    modal_close: '关闭',
    modal_noEmail: '老师邮箱尚未设置，请联系老师获取邮箱地址。',

    // 预览模式
    pv_banner: '预览模式 · 不会录音、不会录像、不会保存任何数据',
    pv_bannerHint: '可以跳过一切直接点下一步，也可以点上方数字跳到任意一步',
    pv_navLabel: '快速跳页',
    pv_finishAll: '跳到全部 {n} 词完成',
    pv_stepDone: '已到最后一轮——点「完成训练」进入结束页',
    pv_end: '预览结束',
    pv_endHint: '这是正式版的最后一步。预览模式没有保存任何数据。',
    pv_steps: [
      '进入说明', '个人信息', '前测（手机录音）', '二维码', '试听', '跟读提示',
      '当前词语', '四轮操作', '训练结束', '后测（手机录音）', '全部结束'
    ]
  },

  it: {
    appTitle: 'Sistema di addestramento dei toni cinesi',
    appSubtitle: 'Esercitazione vocale con Toneviz',
    progress: 'Avanzamento',
    pageIndicator: 'Pagina {n} di 11',
    next: 'Avanti',
    loading: 'Elaborazione, attendere…',
    error: 'Si è verificato un errore. Riprova; se il problema persiste, aggiorna la pagina.',
    saved: 'Salvato',
    saveFailed: 'Salvataggio non riuscito. Controlla la connessione e riprova.',
    required: 'Compila tutti i campi prima di continuare',

    // Pagina 1
    intro_title: 'Leggi prima di iniziare',
    intro_hint1: 'Ascolta prima le istruzioni qui sotto per conoscere le regole di oggi.',
    intro_hint2: 'Per tutta l’esercitazione la videocamera e il microfono resteranno accesi e registreranno solo te. Il video verrà salvato sul tuo computer e alla fine lo invierai per e-mail all’insegnante. Non interrompere la registrazione e non chiudere la videocamera.',
    intro_audioLabel: 'Istruzioni audio (clicca sul pulsante qui sotto)',
    intro_cameraIdle: 'Videocamera non ancora attiva. Clicca su “Ho capito, attiva la videocamera” per iniziare la registrazione.',
    intro_cameraOn: 'Videocamera e microfono attivi: registrazione in corso.',
    intro_cameraDenied: 'Autorizzazione alla videocamera negata. Consenti l’accesso al browser e clicca su “Riprova”, oppure salta la registrazione (verrà registrato).',
    intro_cameraNoSupport: 'Questo browser non supporta la registrazione. Usa Chrome o Edge.',
    intro_cameraSkipped: 'Hai scelto di continuare senza registrazione; il sistema lo registrerà.',
    intro_begin: 'Ho capito, attiva la videocamera e inizia',
    intro_retry: 'Riprova ad attivare la videocamera',
    intro_skip: 'Salta la registrazione e continua',
    intro_cameraNote: 'La registrazione riprende solo te e la tua voce, non lo schermo. Il video non viene caricato online: resta sul tuo computer.',

    // Pagina 2
    p1_title: 'Informazioni personali',
    p1_subtitle: 'Inserisci i tuoi dati, poi clicca su Avanti',
    p1_name: 'Nome',
    p1_name_ph: 'Inserisci il nome',
    p1_date: 'Data',
    p1_group: 'Gruppo',
    p1_group_ph: 'Es. G1',
    p1_order: 'Sequenza di parole: {id}',

    // Pagina 3 / 10
    p2_title_pre: 'Pre-test: registra con il telefono',
    p2_title_post: 'Post-test: registra con il telefono',
    p2_hint: 'Apri il registratore del telefono e leggi le parole in ordine, in un’unica registrazione.',
    p2_fileLabel: 'Rinomina il file così (clicca sul pulsante per copiare):',
    p2_copyName: 'Copia nome file',
    p2_copied: 'Nome file copiato: {name}',
    p2_sendHint: 'Alla fine dell’addestramento invia questa registrazione e il video all’insegnante via e-mail.',

    // Pagina 4
    p3_title: 'Primo passo: Apri Toneviz',
    p3_hint1: 'Scansiona il codice QR con il telefono o clicca sul link qui sotto per aprire Toneviz.',
    p3_hint2: 'Una volta aperto, lascia il telefono accanto a te: il prossimo passo è l’ascolto.',
    p3_qrAlt: 'Codice QR di Toneviz',

    // Pagina 5
    p4_title: 'Secondo passo: Ascolto',
    p4_hint: 'Leggi prima le istruzioni qui sotto, poi clicca su “Inizia ascolto” e ascolta attentamente la pronuncia delle parole su Toneviz. Quando hai finito, clicca su “Ascolto completato”.',
    p4_listenAlt: 'Secondo passo: ascolta quattro volte',
    p4_startListen: 'Inizia ascolto',
    p4_started: 'Ascolto in corso…',
    p4_listenDone: 'Ascolto completato, vai avanti',
    p4_startedHint: 'Dopo aver completato l’ascolto, clicca sul pulsante qui sopra: passerai automaticamente al passaggio successivo.',
    p4_needStart: 'Clicca prima su “Inizia ascolto”',
    p4_needDone: 'Clicca prima su “Ascolto completato”',

    // Pagina 6： senza numero
    p5_shadowTitle: 'Ripetizione',
    p5_shadowHint: 'Segui le istruzioni qui sotto e ripeti le parole su Toneviz. Quando hai finito, clicca su “Inizia allenamento” per completare i 4 turni di ogni parola.',
    p5_shadowAlt: 'Istruzioni per la ripetizione',

    // Pagina 7
    word_title: 'Parola da esercitare',
    word_hint: 'Apri l’elenco delle parole su Toneviz e passa a questa parola.',
    word_progress: 'Parola {n} di {total}',
    word_start: 'Inizia allenamento',

    // Pagina 8
    p7_title: 'Procedura',
    p7_wordProgress: 'Parola {n} di {total}',
    p7_roundLabel: 'Turno',
    p7_nextRound: 'Prossimo turno',
    p7_nextWord: 'Passa alla parola successiva',
    p7_finishTraining: 'Allenamento completato, vai avanti',
    p7_needFinish: 'Completa prima i 4 turni di questa parola',
    p7_stepAlt: 'Istruzione passo {n}',
    p7_audioLabel: 'Istruzioni audio (clicca sul pulsante qui sotto)',

    // Pagina 9
    p8_trainTitle: 'Addestramento Toneviz completato',
    p8_trainHint1: 'Hai completato l’addestramento Toneviz per tutte le parole.',
    p8_trainHint2: 'Ora il post-test: apri il registratore vocale del telefono e leggi le parole.',

    // Pagina 11
    p10_title: 'Addestramento completato',
    p10_hint1: 'Grazie per la tua partecipazione!',
    p10_hint2: 'I tuoi dati sono stati salvati. Clicca su «Check-in completato», poi invia le registrazioni e il video all’insegnante seguendo le istruzioni.',
    p10_checkin: 'Check-in completato',
    p10_checked: 'Check-in effettuato',
    p10_checking: 'Check-in in corso…',
    p10_doneHint: 'Check-in salvato. Segui le istruzioni a schermo per inviare le registrazioni e il video all’insegnante.',
    p10_order: 'Sequenza di parole: {id}',

    // Finestra finale
    modal_title: 'Esercitazione completata · Invia i file',
    modal_hint1: 'Invia i file qui sotto come allegati all’insegnante: le registrazioni sono nel registratore del telefono, il video nella cartella «Download» del computer.',
    modal_hint1_nv: 'Non è stato registrato alcun video. Invia all’insegnante le registrazioni pre e post del telefono e spiega il motivo.',
    modal_fPre: 'Pre-test',
    modal_fPost: 'Post-test',
    modal_fVideo: 'Video',
    modal_email: 'E-mail dell’insegnante',
    modal_mailto: 'Apri e-mail (già compilata)',
    modal_download: 'Scarica di nuovo il video',
    modal_copy: 'Copia l’indirizzo',
    modal_copied: 'Copiato: {email}',
    modal_attachTip: 'E-mail aperta: allega i file manualmente prima di inviare.',
    modal_close: 'Chiudi',
    modal_noEmail: 'L’indirizzo dell’insegnante non è impostato: contattalo per riceverlo.',

    // Anteprima
    pv_banner: 'Modalità anteprima · nessuna registrazione audio/video, nessun dato salvato',
    pv_bannerHint: 'Puoi saltare tutto e cliccare Avanti, oppure cliccare i numeri qui sopra per andare a qualsiasi passaggio',
    pv_navLabel: 'Vai alla pagina',
    pv_finishAll: 'Vai alla fine di tutte le {n} parole',
    pv_stepDone: 'Ultimo turno: clicca “Allenamento completato” per andare alla pagina finale',
    pv_end: 'Anteprima terminata',
    pv_endHint: 'Questo è l’ultimo passaggio della versione finale. In anteprima non è stato salvato alcun dato.',
    pv_steps: [
      'Introduzione', 'Dati personali', 'Pre-test (telefono)', 'Codice QR', 'Ascolto', 'Ripetizione',
      'Parola da esercitare', '4 turni', 'Fine addestramento', 'Post-test (telefono)', 'Fine'
    ]
  }
};

/* 双语合并显示：中文在前、意大利语在后，中间用换行分隔（CSS 用 pre-line 渲染成两行） */
function fill(s, vars) {
  if (!vars) return s;
  Object.keys(vars).forEach(function (k) {
    s = String(s).split('{' + k + '}').join(vars[k]);
  });
  return s;
}

function t(key, vars) {
  const zh = fill(I18N.zh[key] || key, vars);
  const it = I18N.it[key] ? fill(I18N.it[key], vars) : '';
  if (!it || it === zh) return zh;
  return zh + '\n' + it;
}

/* 单行版（用于输入框 placeholder 这类不适合换行的地方） */
function ts(key, vars) {
  const zh = fill(I18N.zh[key] || key, vars);
  const it = I18N.it[key] ? fill(I18N.it[key], vars) : '';
  return (!it || it === zh) ? zh : (zh + ' / ' + it);
}
