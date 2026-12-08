/* ============================================================
 * 摄像头录像模块 —— 全程一段，不分段、不上传
 * 录制学生本人 + 麦克风声音；结束后只保存在学生本地，
 * 由对话框提示学生用邮件把视频发给老师。
 * ============================================================ */

const VIDEO = {
  recorder: null,
  stream: null,
  chunks: [],
  blob: null,
  startedAt: 0,

  supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  },

  pickMime() {
    const candidates = [
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9,opus',
      'video/webm',
      'video/mp4'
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
    return m.indexOf('mp4') !== -1 ? '.mp4' : '.webm';
  },

  isRecording() {
    return !!(this.recorder && this.recorder.state === 'recording');
  },

  hasBlob() {
    return !!this.blob;
  },

  /* 开始全程录像；onError('DENIED' | 'NO_SUPPORT' | 'ERROR') */
  start(onError) {
    const self = this;
    if (!this.supported()) {
      if (onError) onError('NO_SUPPORT');
      return Promise.reject(new Error('NO_SUPPORT'));
    }
    return navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 } }, audio: true })
      .then(function (stream) {
        self.stream = stream;
        self.chunks = [];
        self.blob = null;
        const mime = self.pickMime();
        const opts = mime ? { mimeType: mime, videoBitsPerSecond: 600000 } : { videoBitsPerSecond: 600000 };
        self.recorder = new MediaRecorder(stream, opts);
        self.recorder.ondataavailable = function (e) {
          if (e.data && e.data.size > 0) self.chunks.push(e.data);
        };
        // 每 10 秒取一次数据，避免全程只攒在内存最后一段
        self.recorder.start(10000);
        self.startedAt = Date.now();
        return true;
      })
      .catch(function (err) {
        if (onError) onError(err && err.name === 'NotAllowedError' ? 'DENIED' : 'ERROR');
        throw err;
      });
  },

  /* 停止并生成视频 Blob */
  stop() {
    const self = this;
    return new Promise(function (resolve) {
      if (!self.recorder) { resolve(self.blob); return; }
      self.recorder.onstop = function () {
        const type = self.recorder.mimeType || self.pickMime() || 'video/webm';
        self.blob = new Blob(self.chunks, { type: type });
        if (self.stream) {
          self.stream.getTracks().forEach(function (tr) { tr.stop(); });
          self.stream = null;
        }
        self.recorder = null;
        resolve(self.blob);
      };
      self.recorder.stop();
    });
  },

  /* 触发浏览器下载到本地 */
  download(filename) {
    if (!this.blob) return false;
    const url = URL.createObjectURL(this.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || ('toneviz-video' + this.extension());
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return true;
  },

  durationSec() {
    return this.startedAt ? Math.max(0, Math.round((Date.now() - this.startedAt) / 1000)) : 0;
  },

  reset() {
    this.blob = null;
    this.chunks = [];
    this.startedAt = 0;
  }
};
