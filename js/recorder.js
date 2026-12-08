/* ============================================================
 * 录音模块 —— 调用浏览器麦克风，生成音频文件
 * ============================================================ */

const RECORDER = {
  recorder: null,
  stream: null,
  chunks: [],
  blob: null,
  audioEl: null,

  supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  },

  pickMime() {
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];
    for (let i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(candidates[i])) {
        return candidates[i];
      }
    }
    return '';
  },

  extension() {
    const m = (this.blob && this.blob.type) || this.pickMime();
    if (m.indexOf('mp4') !== -1) return '.m4a';
    if (m.indexOf('ogg') !== -1) return '.ogg';
    return '.webm';
  },

  start(onError) {
    const self = this;
    if (!this.supported()) {
      if (onError) onError('NO_SUPPORT');
      return Promise.reject(new Error('NO_SUPPORT'));
    }
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      self.stream = stream;
      self.chunks = [];
      self.blob = null;
      const mime = self.pickMime();
      const opts = mime ? { mimeType: mime } : undefined;
      self.recorder = new MediaRecorder(stream, opts);
      self.recorder.ondataavailable = function (e) {
        if (e.data && e.data.size > 0) self.chunks.push(e.data);
      };
      self.recorder.start(200);
      return true;
    }).catch(function (err) {
      if (onError) onError(err && err.name === 'NotAllowedError' ? 'DENIED' : 'ERROR');
      throw err;
    });
  },

  stop() {
    const self = this;
    return new Promise(function (resolve) {
      if (!self.recorder) { resolve(null); return; }
      self.recorder.onstop = function () {
        const type = self.recorder.mimeType || self.pickMime() || 'audio/webm';
        self.blob = new Blob(self.chunks, { type: type });
        if (self.stream) {
          self.stream.getTracks().forEach(function (t) { t.stop(); });
          self.stream = null;
        }
        self.recorder = null;
        resolve(self.blob);
      };
      self.recorder.stop();
    });
  },

  reset() {
    this.blob = null;
    this.chunks = [];
  },

  play() {
    if (!this.blob) return;
    this.stopPlay();
    const url = URL.createObjectURL(this.blob);
    this.audioEl = new Audio(url);
    this.audioEl.onended = function () { URL.revokeObjectURL(url); };
    this.audioEl.play().catch(function () {});
  },

  stopPlay() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
  },

  isRecording() {
    return !!(this.recorder && this.recorder.state === 'recording');
  }
};
