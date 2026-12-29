export interface VideoRecorder {
  /** Selesaikan rekaman dan kembalikan file videonya. */
  stop: () => Promise<{ blob: Blob; extension: 'mp4' | 'webm' }>;
}

const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

const MIME_WITH_AUDIO = [
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export function startVideoRecorder(
  canvas: HTMLCanvasElement,
  audio?: MediaStream
): VideoRecorder {
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
    throw new Error('Browser ini belum mendukung perekaman video. Coba Chrome atau Edge terbaru.');
  }
  const candidates = audio ? MIME_WITH_AUDIO : MIME_CANDIDATES;
  const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m));
  const stream = canvas.captureStream(30);
  audio?.getAudioTracks().forEach((track) => stream.addTrack(track));
  const options: MediaRecorderOptions = { videoBitsPerSecond: 8_000_000 };
  if (mimeType) options.mimeType = mimeType;
  const recorder = new MediaRecorder(stream, options);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start(1000);

  return {
    stop: () =>
      new Promise((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Perekaman video gagal.'));
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const type = recorder.mimeType || mimeType || 'video/webm';
          resolve({
            blob: new Blob(chunks, { type }),
            extension: type.includes('mp4') ? 'mp4' : 'webm',
          });
        };
        recorder.stop();
      }),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
