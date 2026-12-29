import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export interface SynthesizeEdgeResult {
  audioDataUrl: string;
  mimeType: string;
}

interface EdgeVoicePreset {
  voiceName: string;
  pitch: string;
  rate: string;
}

const VOICE_PRESETS: Record<string, EdgeVoicePreset> = {
  // Matches labels in src/components/VoiceRow.tsx
  Puck: { voiceName: 'id-ID-ArdiNeural', pitch: '+4Hz', rate: '+3%' },
  Charon: { voiceName: 'id-ID-ArdiNeural', pitch: '-16Hz', rate: '-6%' },
  Kore: { voiceName: 'id-ID-GadisNeural', pitch: '+0Hz', rate: '-2%' },
  Fenrir: { voiceName: 'id-ID-ArdiNeural', pitch: '-8Hz', rate: '+0%' },
  Zephyr: { voiceName: 'id-ID-GadisNeural', pitch: '+10Hz', rate: '+5%' },
};

const MOODS: Record<string, { pitchHz: number; ratePct: number }> = {
  neutral: { pitchHz: 0, ratePct: 0 },
  talking: { pitchHz: 0, ratePct: 0 },
  blink: { pitchHz: 0, ratePct: 0 },
  happy: { pitchHz: 6, ratePct: 5 },
  smile: { pitchHz: 4, ratePct: 2 },
  laughing: { pitchHz: 10, ratePct: 10 },
  angry: { pitchHz: 8, ratePct: 12 },
  sad: { pitchHz: -6, ratePct: -10 },
  crying: { pitchHz: -8, ratePct: -14 },
  surprised: { pitchHz: 14, ratePct: 8 },
  afraid: { pitchHz: 12, ratePct: 12 },
  confused: { pitchHz: 4, ratePct: -4 },
  thinking: { pitchHz: -2, ratePct: -8 },
  shy: { pitchHz: 6, ratePct: -6 },
  love: { pitchHz: 5, ratePct: -5 },
  sleepy: { pitchHz: -8, ratePct: -16 },
  disgusted: { pitchHz: -4, ratePct: -6 },
  proud: { pitchHz: -3, ratePct: -4 },
  pain: { pitchHz: 6, ratePct: -8 },
  wink: { pitchHz: 5, ratePct: 4 },
};

function parseSignedInt(value: string): number {
  const m = value.match(/[+-]?\d+/);
  return m ? Number(m[0]) : 0;
}

function applyMood(base: EdgeVoicePreset, expression?: string): EdgeVoicePreset {
  const mood = expression ? MOODS[expression.trim().toLowerCase()] : undefined;
  if (!mood || (mood.pitchHz === 0 && mood.ratePct === 0)) return base;
  const pitch = Math.max(-35, Math.min(35, parseSignedInt(base.pitch) + mood.pitchHz));
  const rate = Math.max(-35, Math.min(35, parseSignedInt(base.rate) + mood.ratePct));
  return {
    voiceName: base.voiceName,
    pitch: `${pitch >= 0 ? '+' : ''}${pitch}Hz`,
    rate: `${rate >= 0 ? '+' : ''}${rate}%`,
  };
}

const MAX_ATTEMPTS = 2;
const RETRY_DELAYS_MS = [250];
const MIN_REQUEST_GAP_MS = 180;
const MAX_CACHE_ENTRIES = 80;
const AUDIO_MIME = 'audio/mpeg';

const edgeCache = new Map<string, SynthesizeEdgeResult>();
const inflight = new Map<string, Promise<SynthesizeEdgeResult>>();

let edgeQueueTail: Promise<void> = Promise.resolve();
let lastEdgeFinishedAt = 0;

function enqueueEdgeSynth<T>(task: () => Promise<T>): Promise<T> {
  const run = edgeQueueTail.then(async () => {
    const elapsed = Date.now() - lastEdgeFinishedAt;
    if (lastEdgeFinishedAt > 0 && elapsed < MIN_REQUEST_GAP_MS) {
      await sleep(MIN_REQUEST_GAP_MS - elapsed);
    }
    try {
      return await task();
    } finally {
      lastEdgeFinishedAt = Date.now();
    }
  });
  edgeQueueTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function sanitizeTextForSsml(input: string): string {
  let cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    // Hapus simbol format markdown / karakter kontrol visual agar tidak membuat SSML/Edge bingung
    .replace(/[*_`~#<>]/g, ' ')
    // Hapus emoji & simbol non-ucapan agar Edge TTS tidak mengembalikan audio kosong
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Bila baris hanya berisi tanda baca (mis. "..." atau "?!" atau "!"), beri ucapan singkat yang natural
  if (cleaned && !/[\p{L}\p{N}]/u.test(cleaned)) {
    if (cleaned.includes('?')) cleaned = 'Hah?';
    else if (cleaned.includes('!')) cleaned = 'Wah!';
    else cleaned = 'Hmm.';
  }

  return cleaned;
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolvePreset(voice: string, characterId: string): EdgeVoicePreset {
  const key = characterId.trim().toLowerCase();
  if (key) {
    if (/sapi|moli|darma|hakim|satpam|pocong|bapak|sarung|juragan|kakek|kiyai|pak_rt|pak-rt|pak rt/.test(key)) {
      return VOICE_PRESETS.Charon;
    }
    if (/polisi|tentara|pemadam|raka|petani|bang|kekar|hansip|debt|collector|tukang_bakso|bakso/.test(key)) {
      return VOICE_PRESETS.Fenrir;
    }
    if (/sari|dewi|perawat|nenek|kuntilanak|kunti|ibu|kerudung|emak|jamu/.test(key)) {
      return VOICE_PRESETS.Kore;
    }
    if (/burung|pipit|ikan|kucing|anak|sd|sunny|guru|biduan|parkir/.test(key)) {
      return VOICE_PRESETS.Zephyr;
    }
  }
  return VOICE_PRESETS[voice] ?? VOICE_PRESETS.Puck;
}

function isRetryableEdgeError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('turn.end') ||
    msg.includes('stream closed') ||
    msg.includes('truncated') ||
    msg.includes('websocket') ||
    msg.includes('timed out') ||
    msg.includes('connection closed') ||
    msg.includes('audio kosong') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up') ||
    msg.includes('503') ||
    msg.includes('502')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthesizeOnce(
  ssmlText: string,
  preset: EdgeVoicePreset
): Promise<Buffer> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 5_000,
    synthesisTimeoutMs: 8_500,
  });

  try {
    await tts.setMetadata(
      preset.voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(ssmlText, {
      pitch: preset.pitch,
      rate: preset.rate,
      volume: '+0%',
    });

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = (err?: unknown) => {
        if (settled) return;
        settled = true;
        if (err) reject(err);
        else resolve();
      };

      audioStream.on('data', (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.once('end', () => done());
      audioStream.once('error', (err) => done(err));
      audioStream.once('close', () => {
        if (!settled) {
          done(new Error('Stream closed before the synthesis completed (no turn.end received).'));
        }
      });
    });

    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length === 0) {
      throw new Error('Edge TTS mengembalikan audio kosong.');
    }
    return audioBuffer;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

function splitChunksForFallback(text: string, maxLen = 175): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > maxLen) {
    let cut = -1;
    for (const sep of ['. ', '! ', '? ', ', ', ' ']) {
      const idx = rest.lastIndexOf(sep, maxLen);
      if (idx > maxLen * 0.4) {
        cut = idx + sep.length;
        break;
      }
    }
    if (cut <= 0) cut = maxLen;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

async function synthesizeFallbackHttpTts(cleanText: string): Promise<Buffer> {
  const chunks = splitChunksForFallback(cleanText);
  const buffers: Buffer[] = [];
  for (const piece of chunks) {
    const url =
      'https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=' +
      encodeURIComponent(piece);
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Fallback TTS HTTP ${response.status}`);
    }
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length === 0) {
      throw new Error('Fallback TTS mengembalikan audio kosong.');
    }
    buffers.push(buf);
  }
  return Buffer.concat(buffers);
}

export async function synthesizeEdge(
  text: string,
  voice = 'Puck',
  characterId = '',
  expression = ''
): Promise<SynthesizeEdgeResult> {
  const cleanText = sanitizeTextForSsml(text);
  if (!cleanText) {
    throw new Error('Teks dialog tidak boleh kosong.');
  }

  const preset = applyMood(resolvePreset(voice, characterId), expression);
  const cacheKey = `${preset.voiceName}|${preset.pitch}|${preset.rate}|${cleanText}`;

  const cached = edgeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const pending = inflight.get(cacheKey);
  if (pending) {
    return pending;
  }

  const ssmlText = escapeXml(cleanText);
  const task = enqueueEdgeSynth(async (): Promise<SynthesizeEdgeResult> => {
    const cachedAgain = edgeCache.get(cacheKey);
    if (cachedAgain) return cachedAgain;

    let lastError: unknown;
    let audioBuffer: Buffer | null = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        // Percobaan ke-2 pakai pitch/rate netral jika server menolak prosodi kustom
        const attemptPreset =
          attempt >= 2
            ? { voiceName: preset.voiceName, pitch: '+0Hz', rate: '+0%' }
            : preset;
        audioBuffer = await synthesizeOnce(ssmlText, attemptPreset);
        break;
      } catch (err) {
        lastError = err;
        const shouldRetry = attempt < MAX_ATTEMPTS && isRetryableEdgeError(err);
        if (!shouldRetry) break;
        const delay = RETRY_DELAYS_MS[attempt - 1] ?? 2500;
        await sleep(delay);
      }
    }

    if (!audioBuffer) {
      try {
        audioBuffer = await synthesizeFallbackHttpTts(cleanText);
      } catch {
        // Bila cadangan juga gagal, lempar error Edge TTS asli
      }
    }

    if (!audioBuffer) {
      throw lastError instanceof Error
        ? lastError
        : new Error(String(lastError ?? 'Gagal membuat suara Edge TTS.'));
    }

    const result: SynthesizeEdgeResult = {
      audioDataUrl: `data:${AUDIO_MIME};base64,${audioBuffer.toString('base64')}`,
      mimeType: AUDIO_MIME,
    };
    if (edgeCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = edgeCache.keys().next().value;
      if (oldestKey) edgeCache.delete(oldestKey);
    }
    edgeCache.set(cacheKey, result);
    return result;
  });

  inflight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflight.delete(cacheKey);
  }
}
