import {
  BackgroundPresetId,
  CharacterAsset,
  ExpressionId,
  MovementId,
  StoryActionType,
  StoryStep,
} from '../types/puppet';
import { BACKGROUND_PRESETS } from './backgrounds';
import { getBuiltinPropMeta, matchBuiltinProp } from './propsCatalog';
import { getMoodMusicLabel, matchMoodMusic } from './moodMusic';
import { getWeatherLabel, matchWeatherPreset } from './weatherLayer';
import { getEasingForAction, getTransitionDurationForStep } from './timeline';

export const DEFAULT_SAMPLE_STORY = `Budi mendekati Sapi Moli
Budi: "Halo Sapi Moli, sedang apa di sini?"
Sapi Moli: "Moo! Aku sedang makan rumput segar."
Budi senang melambai
Sapi Moli terkejut
Budi: "Boleh aku bermain di dekatmu?"
Sapi Moli: "Boleh sekali, ayo kita melompat!"
Sapi Moli melompat`;

export const STORY_ACTION_OPTIONS: Array<{ id: StoryActionType; label: string }> = [
  { id: 'talk', label: 'Berbicara (Dialog)' },
  { id: 'approach', label: 'Mendekati karakter' },
  { id: 'away', label: 'Menjauhi karakter' },
  { id: 'face', label: 'Menghadap karakter' },
  { id: 'action', label: 'Gerakan otomatis' },
  { id: 'expression', label: 'Ekspresi wajah' },
  { id: 'move-left', label: 'Geser ke kiri' },
  { id: 'move-right', label: 'Geser ke kanan' },
  { id: 'center', label: 'Ke tengah panggung' },
  { id: 'background', label: 'Ganti latar belakang' },
  { id: 'music', label: 'Musik latar / suasana' },
  { id: 'weather', label: 'Cuaca / lampu sorot' },
  { id: 'prop-use', label: 'Pakai / kendarai properti' },
  { id: 'prop-leave', label: 'Turun / lepas properti' },
];

export function makeStoryStepId(): string {
  return `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getShortCharacterName(name: string): string {
  const base = name.split('(')[0]?.trim();
  return base || name;
}

export const STORY_SPEED_PRESETS = [0.75, 1, 1.25, 1.5, 2] as const;

export function estimateDialogueDuration(text: string): number {
  const clean = text.trim();
  if (!clean) return 1.2;
  // Hitung suku kata Indonesia (vokal berurutan = 1 gugus vokal) + jeda tanda baca
  const syllableMatches = clean.toLowerCase().match(/[aiueo]+/g);
  const syllables = Math.max(syllableMatches?.length ?? 0, clean.split(/\s+/).filter(Boolean).length * 2);
  const commas = (clean.match(/,/g) ?? []).length;
  const ellipses = (clean.match(/\.{2,}|…/g) ?? []).length;
  const sentenceStops = (clean.match(/[.!?]+/g) ?? []).length;
  const hyphenPauses = (clean.match(/-/g) ?? []).length;
  const raw =
    0.85 +
    syllables * 0.195 +
    commas * 0.24 +
    ellipses * 0.45 +
    Math.max(0, sentenceStops - ellipses) * 0.28 +
    hyphenPauses * 0.08;
  return Number(Math.max(1.4, Math.min(14, raw)).toFixed(1));
}

export function estimateStepDuration(step: Pick<StoryStep, 'action' | 'dialogue' | 'movement' | 'propAction' | 'musicMood'>): number {
  if (step.action === 'talk' && step.dialogue) {
    return estimateDialogueDuration(step.dialogue);
  }
  if (step.action === 'approach' || step.action === 'away') {
    return 1.3;
  }
  if (step.action === 'move-left' || step.action === 'move-right' || step.action === 'center') {
    return 1.1;
  }
  if (step.action === 'face') {
    return 0.6;
  }
  if (step.action === 'action') {
    if (step.movement === 'idle' || step.movement === 'stop') return 0.8;
    return 1.3;
  }
  if (step.action === 'background') {
    return 0.6;
  }
  if (step.action === 'music') {
    return step.musicMood === 'kaget' ? 0.85 : 0.45;
  }
  if (step.action === 'weather') {
    return 0.45;
  }
  if (step.action === 'prop-use') {
    return step.propAction === 'ride' ? 1.5 : 0.9;
  }
  if (step.action === 'prop-leave') {
    return 0.8;
  }
  return 1.0;
}

function normalizeToken(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface CharCandidate {
  char: CharacterAsset;
  shortName: string;
  aliases: string[];
}

function buildCharCandidates(characters: CharacterAsset[]): CharCandidate[] {
  return characters.map((char) => {
    const shortName = getShortCharacterName(char.name);
    const fullNorm = normalizeToken(char.name);
    const shortNorm = normalizeToken(shortName);
    const words = shortNorm.split(' ').filter((w) => w.length >= 3);
    const aliasSet = new Set<string>([fullNorm, shortNorm, ...words]);
    if (shortNorm.includes('polisi')) aliasSet.add('polisi');
    if (shortNorm.includes('tentara')) aliasSet.add('tni');
    if (shortNorm.includes('pemadam')) aliasSet.add('damkar');
    if (shortNorm.includes('ojol')) aliasSet.add('ojol');
    if (shortNorm.includes('proyek')) { aliasSet.add('proyek'); aliasSet.add('tukang'); }
    if (shortNorm.includes('anak sd')) { aliasSet.add('anak sd'); aliasSet.add('murid'); }
    if (shortNorm.includes('kucing')) { aliasSet.add('kucing'); aliasSet.add('meong'); }
    if (shortNorm.includes('pocong')) { aliasSet.add('pocong'); aliasSet.add('poci'); }
    if (shortNorm.includes('kuntilanak')) { aliasSet.add('kuntilanak'); aliasSet.add('kunti'); aliasSet.add('mbak kunti'); }
    if (shortNorm.includes('tuyul')) { aliasSet.add('tuyul'); }
    if (shortNorm === 'ikan koki') aliasSet.delete('koki');
    // Skip overly generic titles alone
    aliasSet.delete('pak');
    aliasSet.delete('ibu');
    aliasSet.delete('kak');
    aliasSet.delete('dan');
    aliasSet.delete('sd');
    return {
      char,
      shortName,
      aliases: Array.from(aliasSet)
        .filter(Boolean)
        .sort((a, b) => b.length - a.length),
    };
  });
}

function findAllCharacterMentions(
  text: string,
  candidates: CharCandidate[]
): Array<{ candidate: CharCandidate; index: number; end: number }> {
  const lower = text.toLowerCase();
  const hits: Array<{ candidate: CharCandidate; index: number; end: number; len: number }> = [];

  for (const candidate of candidates) {
    for (const alias of candidate.aliases) {
      if (!alias) continue;
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      const m = regex.exec(lower);
      if (m) {
        const startIdx = m.index + (m[1]?.length ?? 0);
        const endIdx = startIdx + alias.length;
        hits.push({ candidate, index: startIdx, end: endIdx, len: alias.length });
      }
    }
  }

  // Sort by earliest position, preferring longer match on overlap
  hits.sort((a, b) => a.index - b.index || b.len - a.len);

  const unique: Array<{ candidate: CharCandidate; index: number; end: number }> = [];
  for (const h of hits) {
    const overlaps = unique.some((u) => !(h.end <= u.index || h.index >= u.end));
    if (overlaps) continue;
    if (unique.some((u) => u.candidate.char.id === h.candidate.char.id)) continue;
    unique.push({ candidate: h.candidate, index: h.index, end: h.end });
  }
  return unique;
}

const MOVEMENT_KEYWORDS: Array<{ id: MovementId; words: string[] }> = [
  { id: 'jump', words: ['melompat', 'lompat', 'loncat', 'meloncat'] },
  { id: 'wave', words: ['melambai', 'lambai', 'melambaikan', 'menyapa', 'sapa'] },
  { id: 'dance', words: ['menari', 'joget', 'berjoget', 'dansa', 'berdansa'] },
  { id: 'run', words: ['berlari', 'lari', 'ngebut'] },
  { id: 'walk', words: ['berjalan', 'jalan'] },
  { id: 'stop', words: ['berhenti', 'stop'] },
  { id: 'idle', words: ['diam', 'tenang', 'istirahat'] },
  { id: 'nod', words: ['mengangguk', 'angguk', 'mengiyakan'] },
  { id: 'shake', words: ['menggeleng', 'geleng', 'menggelengkan kepala'] },
  { id: 'point', words: ['menunjuk', 'tunjuk', 'menuding'] },
  { id: 'sit', words: ['duduk', 'duduklah'] },
  { id: 'clap', words: ['bertepuk tangan', 'tepuk tangan', 'bertepuk'] },
  { id: 'shrug', words: ['mengangkat bahu', 'angkat bahu'] },
  { id: 'ponder', words: ['tangan di dagu', 'berpikir sambil', 'memegang dagu'] },
  { id: 'fall', words: ['terjatuh', 'jatuh', 'tersungkur'] },
  { id: 'bow', words: ['membungkuk', 'bungkuk', 'menunduk hormat'] },
  { id: 'sleep', words: ['tertidur', 'tidur', 'memejamkan mata'] },
  { id: 'tremble', words: ['gemetar', 'menggigil', 'bergetar'] },
  { id: 'stomp', words: ['menghentakkan kaki', 'hentak kaki', 'mengentakkan kaki'] },
  { id: 'cheer', words: ['bersorak', 'sorak', 'hore', 'berseru gembira'] },
  { id: 'sneak', words: ['mengendap', 'mengendap endap', 'berjingkat', 'mengendap-endap'] },
  { id: 'punch', words: ['memukul', 'meninju', 'pukul'] },
  { id: 'kick', words: ['menendang', 'tendang'] },
  { id: 'crouch', words: ['jongkok', 'berjongkok', 'menunduk rendah'] },
  { id: 'cross_leg', words: ['bersila', 'duduk bersila', 'sila'] },
  { id: 'crawl', words: ['merangkak', 'rangkak'] },
  { id: 'lie_down', words: ['rebahan', 'berbaring', 'tiduran', 'baring'] },
  { id: 'dead', words: ['mati', 'pingsan', 'tumbang', 'tewas', 'klenger', 'ambruk'] },
  { id: 'slip', words: ['terpeleset', 'kepleset', 'kepeleset', 'tergelincir'] },
  { id: 'fly', words: ['terbang', 'melesat'] },
  { id: 'float', words: ['melayang', 'mengambang', 'mengapung'] },
  { id: 'swim', words: ['berenang', 'renang'] },
  { id: 'flip', words: ['salto', 'jungkir balik'] },
  { id: 'roll', words: ['berguling', 'guling-guling', 'guling'] },
  { id: 'prostrate', words: ['sujud', 'bersujud'] },
  { id: 'meditate', words: ['bertapa', 'meditasi', 'semedi'] },
  { id: 'salute', words: ['hormat', 'memberi hormat'] },
  { id: 'stance', words: ['kuda-kuda', 'kuda kuda', 'pasang kuda-kuda', 'siap tempur', 'siaga'] },
  { id: 'row', words: ['mendayung', 'dayung'] },
  { id: 'back_up', words: ['mundur', 'melangkah mundur'] },
  { id: 'flee', words: ['ngacir', 'kabur', 'melarikan diri', 'minggat'] },
  { id: 'push', words: ['mendorong', 'dorong'] },
  { id: 'pull', words: ['menarik', 'tarik'] },
  { id: 'scratch_head', words: ['garuk kepala', 'menggaruk kepala', 'garuk-garuk kepala'] },
  { id: 'cover_face', words: ['tutup muka', 'menutup muka', 'menutupi wajah', 'tutup wajah'] },
  { id: 'hold_belly', words: ['pegang perut', 'memegang perut', 'sakit perut', 'lapar'] },
  { id: 'flex', words: ['pamer otot', 'menunjukkan otot', 'pamer'] },
  { id: 'raise_hand', words: ['angkat tangan', 'mengangkat tangan', 'acung tangan'] },
  { id: 'hands_hips', words: ['tangan di pinggang', 'tangan pinggang', 'berkacak pinggang', 'kacak pinggang'] },
  { id: 'hip_sway', words: ['goyang pinggul', 'bergoyang', 'joget pinggul'] },
  { id: 'sad_sit', words: ['duduk sedih', 'terduduk', 'meratapi'] },
  { id: 'panic_run', words: ['lari panik', 'panik', 'kelabakan', 'kalang kabut'] },
  { id: 'scream_up', words: ['teriak ke atas', 'berteriak ke langit', 'berteriak'] },
  { id: 'yawn', words: ['menguap', 'nguap', 'hoek ngantuk'] },
  { id: 'peek', words: ['mengintip', 'ngintip', 'menengok'] },
  { id: 'listen', words: ['mendengarkan', 'menyimak', 'pasang telinga'] },
  { id: 'explain', words: ['menjelaskan', 'menerangkan', 'ngasih penjelasan'] },
  { id: 'lean_in', words: ['condong mendekat', 'mendekatkan badan', 'merapat'] },
  { id: 'recoil', words: ['refleks kaget', 'tersentak mundur', 'terperanjat mundur'] },
  { id: 'fidget', words: ['gelisah kecil', 'salah tingkah', 'gerak-gerak gugup'] },
  { id: 'soft_sway', words: ['goyang santai', 'bergoyang pelan', 'mengayun santai'] },
];

const EXPRESSION_KEYWORDS: Array<{ id: ExpressionId; words: string[] }> = [
  { id: 'laughing', words: ['tertawa', 'ketawa', 'terbahak', 'hahaha', 'wkwk'] },
  { id: 'crying', words: ['menangis', 'nangis', 'terisak', 'huhu'] },
  { id: 'afraid', words: ['takut', 'ketakutan', 'ngeri', 'cemas', 'deg degan', 'deg-degan'] },
  { id: 'confused', words: ['bingung', 'kebingungan', 'linglung'] },
  { id: 'thinking', words: ['berpikir', 'memikirkan', 'merenung', 'mikir'] },
  { id: 'shy', words: ['malu', 'tersipu', 'salah tingkah'] },
  { id: 'love', words: ['jatuh cinta', 'terpesona', 'tergila-gila', 'kasmaran'] },
  { id: 'sleepy', words: ['mengantuk', 'ngantuk', 'kantuk'] },
  { id: 'disgusted', words: ['jijik', 'muak', 'mual'] },
  { id: 'proud', words: ['bangga', 'sombong', 'percaya diri'] },
  { id: 'pain', words: ['kesakitan', 'sakit', 'aduh', 'nyeri'] },
  { id: 'wink', words: ['mengedipkan sebelah mata', 'kedip sebelah', 'mengedip sebelah'] },
  { id: 'happy', words: ['senang', 'gembira', 'ceria', 'bahagia'] },
  { id: 'smile', words: ['tersenyum', 'senyum'] },
  { id: 'angry', words: ['marah', 'kesal', 'ngambek', 'geram'] },
  { id: 'sad', words: ['sedih', 'murung', 'kecewa'] },
  { id: 'surprised', words: ['terkejut', 'kaget', 'heran', 'wow', 'hah'] },
  { id: 'blink', words: ['berkedip', 'kedip'] },
  { id: 'neutral', words: ['normal', 'biasa', 'datar'] },
  { id: 'talking', words: ['berbicara', 'bicara', 'menjawab', 'jawab', 'ngomong', 'berkata', 'bilang'] },
];

const BACKGROUND_KEYWORDS: Array<{ id: Exclude<BackgroundPresetId, 'custom'>; words: string[] }> = [
  { id: 'depan_rumah', words: ['di depan rumah', 'depan rumah', 'halaman rumah', 'teras rumah', 'di teras', 'teras'] },
  { id: 'ruang_tamu', words: ['di ruang tamu', 'ruang tamu'] },
  { id: 'room', words: ['di kamar tidur', 'kamar tidur', 'di dalam kamar', 'di kamar', 'kamar'] },
  { id: 'dalam_rumah', words: ['di dalam rumah', 'dalam rumah', 'masuk rumah', 'lorong rumah', 'di rumah'] },
  { id: 'dapur', words: ['di dapur', 'dapur'] },
  { id: 'kantor', words: ['di ruang kerja', 'ruang kerja', 'di kantor', 'kantor'] },
  { id: 'pinggir_jalan', words: ['di pinggir jalan', 'pinggir jalan', 'tepi jalan', 'di trotoar', 'trotoar', 'di jalanan', 'jalan raya', 'di jalan'] },
  { id: 'pasar', words: ['pasar tradisional', 'di pasar', 'pasar'] },
  { id: 'warung', words: ['di warung makan', 'warung makan', 'di warung', 'warung', 'di kedai', 'kedai'] },
  { id: 'halaman_sekolah', words: ['di halaman sekolah', 'halaman sekolah', 'lapangan sekolah', 'upacara'] },
  { id: 'kelas', words: ['di kelas sekolah', 'kelas sekolah', 'di ruang kelas', 'ruang kelas', 'di kelas', 'di sekolah', 'sekolah'] },
  { id: 'taman_kota', words: ['di taman kota', 'taman kota', 'di taman', 'taman'] },
  { id: 'sawah', words: ['di sawah', 'sawah', 'pedesaan', 'di desa', 'desa', 'di kebun', 'kebun'] },
  { id: 'pantai', words: ['di pantai', 'pantai', 'di laut', 'pesisir'] },
  { id: 'hutan', words: ['di hutan tropis', 'hutan tropis', 'di hutan', 'hutan', 'rimba'] },
  { id: 'gunung', words: ['di puncak gunung', 'puncak gunung', 'di gunung', 'gunung', 'pegunungan'] },
  { id: 'sungai', words: ['sungai dan jembatan', 'di jembatan', 'jembatan', 'di sungai', 'sungai', 'kali'] },
  { id: 'kuburan', words: ['kuburan horor lucu', 'di kuburan', 'kuburan', 'pemakaman', 'makam'] },
  { id: 'masjid', words: ['masjid dan halaman', 'di halaman masjid', 'di masjid', 'masjid', 'mushola', 'musala'] },
  { id: 'kafe', words: ['di kafe', 'kafe', 'cafe', 'di warkop', 'warkop', 'warung kopi', 'kedai kopi'] },
  { id: 'angkringan', words: ['angkringan malam', 'di angkringan', 'angkringan', 'lesehan malam'] },
  { id: 'rumah_sakit', words: ['di rumah sakit', 'rumah sakit', 'klinik', 'puskesmas', 'rs'] },
  { id: 'kantor_polisi', words: ['di kantor polisi', 'kantor polisi', 'polsek', 'polres'] },
  { id: 'stasiun', words: ['stasiun kereta', 'di stasiun', 'stasiun', 'di terminal', 'terminal', 'peron'] },
  { id: 'mall', words: ['di mall', 'mall', 'mal', 'di toko', 'toko', 'minimarket', 'supermarket'] },
  { id: 'perpustakaan', words: ['di perpustakaan', 'perpustakaan', 'perpus'] },
  { id: 'lapangan', words: ['lapangan bola', 'di lapangan', 'lapangan', 'stadion'] },
  { id: 'bioskop', words: ['di bioskop', 'bioskop', 'teater'] },
  { id: 'bengkel', words: ['di bengkel', 'bengkel'] },
  { id: 'kelir', words: ['kelir wayang', 'panggung wayang', 'kelir', 'wayang'] },
  { id: 'night', words: ['malam berbintang', 'di malam hari', 'malam hari', 'suasana malam', 'malam', 'gelap gulita'] },
  { id: 'sky', words: ['langit siang', 'di siang hari', 'siang hari', 'siang', 'di pagi hari', 'pagi hari', 'pagi', 'padang rumput', 'di luar rumah', 'di luar'] },
  { id: 'studio', words: ['studio gelap', 'latar studio', 'studio'] },
];

export function matchBackgroundPreset(text: string): Exclude<BackgroundPresetId, 'custom'> | undefined {
  return matchKeyword(text, BACKGROUND_KEYWORDS);
}

export function getBackgroundLabel(preset?: BackgroundPresetId): string {
  if (!preset) return '';
  if (preset === 'custom') return 'Latar Kustom';
  return BACKGROUND_PRESETS.find((b) => b.id === preset)?.label ?? preset;
}

function matchKeyword<T extends string>(
  text: string,
  table: Array<{ id: T; words: string[] }>
): T | undefined {
  const lower = text.toLowerCase();
  const negation = /(?:^|\s)(?:tidak|tak|bukan|belum|jangan|tanpa)\s+$/i;
  for (const row of table) {
    for (const w of row.words) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      const match = re.exec(lower);
      if (match) {
        const before = lower.slice(0, match.index + (match[1]?.length ?? 0));
        if (negation.test(before)) continue;
        return row.id;
      }
    }
  }
  return undefined;
}

function splitOutsideQuotes(line: string, separatorRegex: RegExp): string[] {
  const result: string[] = [];
  let buf = '';
  let inQuote = false;
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === '“' || ch === '”') {
      inQuote = !inQuote;
      buf += ch;
      i += 1;
      continue;
    }
    if (!inQuote) {
      const rest = line.slice(i);
      const m = separatorRegex.exec(rest);
      if (m && m.index === 0) {
        const piece = buf.trim();
        if (piece) result.push(piece);
        buf = '';
        i += m[0].length;
        continue;
      }
    }
    buf += ch;
    i += 1;
  }
  const tail = buf.trim();
  if (tail) result.push(tail);
  return result;
}

function splitStoryClauses(rawText: string, candidates: CharCandidate[]): string[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const aliasList = Array.from(
    new Set(
      candidates
        .flatMap((c) => c.aliases)
        .filter((a) => a.length >= 3)
    )
  )
    .sort((a, b) => b.length - a.length)
    .map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  const chainSepRegex =
    /\s+(?:lalu|kemudian|setelah itu|dan kemudian)\s+|\s*;\s*/i;
  const danCharRegex =
    aliasList.length > 0
      ? new RegExp(`\\s+dan\\s+(?=(?:${aliasList.join('|')})\\b)`, 'i')
      : null;

  const clauses: string[] = [];
  for (const line of lines) {
    // Perintah kamera [..] tidak boleh dipecah oleh kata "dan" / "lalu"
    if (line.startsWith('[')) {
      clauses.push(line);
      continue;
    }
    const chained = splitOutsideQuotes(line, chainSepRegex);
    for (const part of chained) {
      if (danCharRegex) {
        const sub = splitOutsideQuotes(part, danCharRegex);
        clauses.push(...sub);
      } else {
        clauses.push(part);
      }
    }
  }
  return clauses;
}

export function parseStoryScript(
  rawText: string,
  characters: CharacterAsset[],
  fallbackCharacterId?: string
): StoryStep[] {
  if (!rawText.trim() || characters.length === 0) return [];

  const candidates = buildCharCandidates(characters);
  const fallbackCandidate =
    candidates.find((c) => c.char.id === fallbackCharacterId) ?? candidates[0];

  const clauses = splitStoryClauses(rawText, candidates);
  const steps: StoryStep[] = [];

  let lastActor: CharCandidate | null = null;
  let lastTarget: CharCandidate | null = null;

  // Perintah kamera ditempelkan ke adegan pertama yang muncul sesudahnya
  let pendingShot: StoryStep['shot'];
  let shotAt = 0;

  for (const clause of clauses) {
    if (pendingShot && steps.length > shotAt) {
      steps[shotAt].shot = pendingShot;
      pendingShot = undefined;
    }
    const shotMatch = clause.match(/^\[\s*(wide|medium|close-?up|auto)\b([^\]]*)\]$/i);
    if (shotMatch) {
      const word = shotMatch[1].toLowerCase().replace('-', '');
      pendingShot =
        word === 'auto'
          ? 'auto'
          : {
              type: word as 'wide' | 'medium' | 'closeup',
              characterIds: findAllCharacterMentions(shotMatch[2], candidates).map(
                (m) => m.candidate.char.id
              ),
              slow: /\bpelan\b/i.test(shotMatch[2]),
            };
      shotAt = steps.length;
      continue;
    }
    const clean = clause.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!clean) continue;

    // 0. Explicit background music directive: "musik: degdegan", "bgm: lucu", "musik: kaget", "musik: mati"
    const musicDirectiveMatch = clean.match(
      /^(?:musik|bgm|backsound|musik\s*latar|irama|sfx)\s*[:=-]\s*(.+)$/i
    );
    if (musicDirectiveMatch) {
      const targetMood = matchMoodMusic(musicDirectiveMatch[1]);
      if (targetMood) {
        steps.push({
          id: makeStoryStepId(),
          actorCharacterId: (lastActor ?? fallbackCandidate).char.id,
          actorLabel: (lastActor ?? fallbackCandidate).shortName,
          action: 'music',
          musicMood: targetMood,
          durationSec: targetMood === 'kaget' ? 0.85 : 0.45,
          autoDuration: true,
          rawText: clean,
          recognized: true,
        });
        continue;
      }
    }

    // 0a. Explicit weather / cinematic lighting directive: "cuaca: hujan", "cuaca: petir", "cuaca: senja", "cuaca: sorot"
    const weatherDirectiveMatch = clean.match(
      /^(?:cuaca|efek\s*cuaca|lampu|pencahayaan|weather)\s*[:=-]\s*(.+)$/i
    );
    if (weatherDirectiveMatch) {
      const targetWeather = matchWeatherPreset(weatherDirectiveMatch[1]);
      if (targetWeather) {
        steps.push({
          id: makeStoryStepId(),
          actorCharacterId: (lastActor ?? fallbackCandidate).char.id,
          actorLabel: (lastActor ?? fallbackCandidate).shortName,
          action: 'weather',
          weatherPreset: targetWeather,
          durationSec: 0.45,
          autoDuration: true,
          rawText: clean,
          recognized: true,
        });
        continue;
      }
    }

    // 0b. Explicit background directive: "latar: malam", "lokasi: depan rumah", "tempat: pantai"
    const bgDirectiveMatch = clean.match(/^(?:latar|background|lokasi|tempat|suasana)\s*[:=-]\s*(.+)$/i);
    if (bgDirectiveMatch) {
      const targetBg = matchBackgroundPreset(bgDirectiveMatch[1]);
      if (targetBg) {
        steps.push({
          id: makeStoryStepId(),
          actorCharacterId: (lastActor ?? fallbackCandidate).char.id,
          actorLabel: (lastActor ?? fallbackCandidate).shortName,
          action: 'background',
          backgroundPreset: targetBg,
          durationSec: 0.6,
          autoDuration: true,
          rawText: clean,
          recognized: true,
        });
        continue;
      }
    }

    // 1. Check explicit dialogue with colon: Budi: "Halo!" or Budi berkata: Halo!
    const colonIdx = clean.indexOf(':');
    const quoteMatch = clean.match(/["“]([^"”]+)["”]/);
    if (colonIdx > 0) {
      const speakerPart = clean.slice(0, colonIdx).trim();
      const speechPart = clean
        .slice(colonIdx + 1)
        .trim()
        .replace(/^["“]|["”]$/g, '')
        .trim();
      const speakerMentions = findAllCharacterMentions(speakerPart, candidates);
      if (speakerMentions.length > 0 && speechPart.length > 0) {
        const actor = speakerMentions[0].candidate;
        const target =
          speakerMentions[1]?.candidate ??
          (lastActor && lastActor.char.id !== actor.char.id ? lastActor : lastTarget ?? undefined);
        const expr = matchKeyword(speakerPart, EXPRESSION_KEYWORDS);
        const bgPreset = matchBackgroundPreset(speakerPart);
        const step: StoryStep = {
          id: makeStoryStepId(),
          actorCharacterId: actor.char.id,
          actorLabel: actor.shortName,
          action: 'talk',
          targetCharacterId:
            target && target.char.id !== actor.char.id ? target.char.id : undefined,
          targetLabel:
            target && target.char.id !== actor.char.id ? target.shortName : undefined,
          expression: expr ?? 'talking',
          movement: matchKeyword(speakerPart, MOVEMENT_KEYWORDS),
          backgroundPreset: bgPreset,
          dialogue: speechPart,
          durationSec: estimateDialogueDuration(speechPart),
          autoDuration: true,
          rawText: clean,
          recognized: true,
        };
        steps.push(step);
        if (lastActor && lastActor.char.id !== actor.char.id) {
          lastTarget = lastActor;
        }
        lastActor = actor;
        continue;
      }
    }

    // 2. Check quoted banner/spanduk text BEFORE treating quotes as spoken dialogue:
    // e.g. Budi membawa banner demo "Hidup Rakyat!"
    if (quoteMatch && quoteMatch[1].trim().length > 0) {
      const outside = clean.replace(quoteMatch[0], ' ').trim();
      const matchedProp = matchBuiltinProp(outside);
      const mentions = findAllCharacterMentions(outside, candidates);
      const actor: CharCandidate = mentions[0]?.candidate ?? lastActor ?? fallbackCandidate;
      const isHoldTextVerb =
        /\b(membawa|bawa|memegang|pegang|mengangkat|angkat|mengacungkan|acungkan|memasang|pasang|taruh|meletakkan|ada|munculkan)\b/i.test(
          outside
        );
      if (matchedProp && matchedProp.supportsText && isHoldTextVerb) {
        steps.push({
          id: makeStoryStepId(),
          actorCharacterId: actor.char.id,
          actorLabel: actor.shortName,
          action: 'prop-use',
          propId: matchedProp.id,
          propAction: matchedProp.defaultMode === 'hold' ? 'hold' : 'place',
          propText: quoteMatch[1].trim(),
          expression: matchKeyword(outside, EXPRESSION_KEYWORDS),
          movement: matchKeyword(outside, MOVEMENT_KEYWORDS),
          backgroundPreset: matchBackgroundPreset(outside),
          durationSec: 1.2,
          autoDuration: true,
          rawText: clean,
          recognized: true,
        });
        lastActor = actor;
        continue;
      }

      // Otherwise treat as quoted speech without colon: Budi menjawab "Moo!"
      const dialogue = quoteMatch[1].trim();
      const target: CharCandidate | undefined =
        mentions[1]?.candidate ??
        (lastActor && lastActor.char.id !== actor.char.id ? lastActor : lastTarget ?? undefined);
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'talk',
        targetCharacterId:
          target && target.char.id !== actor.char.id ? target.char.id : undefined,
        targetLabel:
          target && target.char.id !== actor.char.id ? target.shortName : undefined,
        expression: matchKeyword(outside, EXPRESSION_KEYWORDS) ?? 'talking',
        movement: matchKeyword(outside, MOVEMENT_KEYWORDS),
        backgroundPreset: matchBackgroundPreset(outside),
        dialogue,
        durationSec: estimateDialogueDuration(dialogue),
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      if (lastActor && lastActor.char.id !== actor.char.id) {
        lastTarget = lastActor;
      }
      lastActor = actor;
      continue;
    }

    // 3. Action / spatial / expression clause
    const mentions = findAllCharacterMentions(clean, candidates);
    const firstMention = mentions[0];
    const startsWithVerbForObject =
      Boolean(lastActor && firstMention) &&
      firstMention.index > 0 &&
      /^(berhenti|bertemu|ketemu|berjalan|jalan|berlari|lari|mendekati|mendekat|menghampiri|menjauhi|menjauh|menghadap|menoleh|melihat|memandang|berbicara|bicara|ngomong|berkata|bilang|menyapa|sapa|melambai|lambai|tersenyum|senyum|marah|sedih|senang|terkejut)\b/i.test(
        clean.slice(0, firstMention.index).trim()
      ) &&
      /(dengan|sama|ke|kepada|pada|menuju|mendekati|menghampiri|menjauhi|menghadap|melihat|memandang|bertemu|ketemu)\s*$/i.test(
        clean.slice(0, firstMention.index).trim()
      );

    const actor: CharCandidate = startsWithVerbForObject
      ? lastActor!
      : mentions[0]?.candidate ?? lastActor ?? fallbackCandidate;
    const explicitTarget: CharCandidate | undefined = startsWithVerbForObject
      ? firstMention?.candidate
      : mentions[1]?.candidate;
    const fallbackTarget: CharCandidate | undefined =
      lastActor && lastActor.char.id !== actor.char.id
        ? lastActor
        : lastTarget && lastTarget.char.id !== actor.char.id
        ? lastTarget
        : undefined;
    const lower = clean.toLowerCase();

    const isApproach =
      /\b(mendekati|mendekat|menghampiri|datang ke|ke dekat|bertemu|ketemu|menuju)\b/i.test(
        lower
      );
    const isAway = /\b(menjauhi|menjauh|mundur|pergi dari|meninggalkan)\b/i.test(lower);
    const isFace = /\b(menghadap|menoleh|melihat|memandang|lihat)\b/i.test(lower);
    const isMoveLeft = /\b(ke kiri|geser kiri)\b/i.test(lower);
    const isMoveRight = /\b(ke kanan|geser kanan)\b/i.test(lower);
    const isCenter = /\b(ke tengah|tengah panggung)\b/i.test(lower);
    const movement = matchKeyword(lower, MOVEMENT_KEYWORDS);
    const expression = matchKeyword(lower, EXPRESSION_KEYWORDS);
    const bgPreset = matchBackgroundPreset(lower);
    const matchedProp = matchBuiltinProp(lower);
    const enterFrom: 'left' | 'right' | undefined = /\bdari kanan\b/i.test(lower)
      ? 'right'
      : /\bdari kiri\b/i.test(lower)
      ? 'left'
      : undefined;

    // 3a. Built-in prop leave/drop/dismount: "turun dari sepeda motor", "berdiri dari kursi", "taruh pedang"
    const isPropLeave =
      /\b(turun dari|turun|keluar dari|berdiri dari|bangun dari|menaruh|taruh|meletakkan|letakkan|melepas|lepas|membuang|buang|simpan)\b/i.test(
        lower
      );
    if (isPropLeave && (matchedProp || /\b(turun dari|keluar dari|berdiri dari|bangun dari)\b/i.test(lower))) {
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'prop-leave',
        propId: matchedProp?.id,
        propAction: 'drop',
        expression,
        backgroundPreset: bgPreset,
        durationSec: 0.8,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastActor = actor;
      continue;
    }

    // 3b. Built-in prop use/ride/sit/hold/place: "Budi datang mengendarai sepeda motor", "Budi duduk di kursi", "Budi memegang pedang"
    const isPropRide =
      /\b(mengendarai|kendarai|naik|menunggang|menyetir|nyetir|membawa|bawa|datang naik|datang mengendarai|masuk naik|masuk mengendarai|pergi naik|pergi mengendarai)\b/i.test(
        lower
      );
    const isPropSit = /\b(duduk di|duduk atas|duduk)\b/i.test(lower);
    const isPropHold =
      /\b(memegang|pegang|membawa|bawa|mengangkat|angkat|mengacungkan|acungkan|pakai|memakai|mengambil|ambil)\b/i.test(
        lower
      );
    const isPropPlace = /\b(munculkan|tampilkan|taruh|letakkan|ada)\b/i.test(lower);
    if (matchedProp && (isPropRide || isPropSit || isPropHold || isPropPlace || !expression)) {
      const propAction: 'ride' | 'sit' | 'hold' | 'place' =
        matchedProp.defaultMode === 'ride' && (isPropRide || isPropSit || !isPropPlace)
          ? 'ride'
          : matchedProp.defaultMode === 'sit' && (isPropSit || isPropRide || !isPropPlace)
          ? 'sit'
          : matchedProp.defaultMode === 'hold' && (isPropHold || isPropRide || !isPropPlace)
          ? 'hold'
          : 'place';
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'prop-use',
        propId: matchedProp.id,
        propAction,
        propText: matchedProp.supportsText ? matchedProp.defaultText : undefined,
        enterFrom,
        expression,
        movement: propAction === 'hold' ? movement : undefined,
        backgroundPreset: bgPreset,
        durationSec: propAction === 'ride' ? 1.5 : 0.9,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastActor = actor;
      continue;
    }

    if (
      bgPreset &&
      !isApproach &&
      !isAway &&
      !isFace &&
      !isMoveLeft &&
      !isMoveRight &&
      !isCenter &&
      !movement &&
      !expression
    ) {
      const bgActor = mentions[0]?.candidate ?? lastActor ?? fallbackCandidate;
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: bgActor.char.id,
        actorLabel: bgActor.shortName,
        action: 'background',
        backgroundPreset: bgPreset,
        durationSec: 0.6,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      continue;
    }

    if (isApproach && (explicitTarget || fallbackTarget)) {
      const target = explicitTarget ?? fallbackTarget!;
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'approach',
        targetCharacterId: target.char.id,
        targetLabel: target.shortName,
        movement: movement === 'stop' ? 'stop' : movement === 'run' ? 'run' : 'walk',
        expression,
        backgroundPreset: bgPreset,
        durationSec: movement === 'run' ? 0.9 : 1.4,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastTarget = target;
      lastActor = actor;
      continue;
    }

    if (isAway && (explicitTarget || fallbackTarget)) {
      const target = explicitTarget ?? fallbackTarget!;
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'away',
        targetCharacterId: target.char.id,
        targetLabel: target.shortName,
        movement: movement === 'run' ? 'run' : 'walk',
        expression,
        backgroundPreset: bgPreset,
        durationSec: 1.3,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastTarget = target;
      lastActor = actor;
      continue;
    }

    if (isFace && (explicitTarget || fallbackTarget)) {
      const target = explicitTarget ?? fallbackTarget!;
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'face',
        targetCharacterId: target.char.id,
        targetLabel: target.shortName,
        expression,
        backgroundPreset: bgPreset,
        durationSec: 0.6,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastTarget = target;
      lastActor = actor;
      continue;
    }

    if (isMoveLeft || isMoveRight || isCenter) {
      const action: StoryActionType = isMoveLeft
        ? 'move-left'
        : isMoveRight
        ? 'move-right'
        : 'center';
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action,
        movement: movement ?? 'walk',
        expression,
        backgroundPreset: bgPreset,
        durationSec: 1.1,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastActor = actor;
      continue;
    }

    // Talking keyword without quotes (e.g. "Sapi menjawab" / "Budi berbicara dengan Sapi")
    if (expression === 'talking') {
      const target = explicitTarget ?? fallbackTarget;
      const defaultLine =
        actor.shortName.toLowerCase().includes('sapi')
          ? 'Moo!'
          : actor.shortName.toLowerCase().includes('kucing')
          ? 'Meong!'
          : actor.shortName.toLowerCase().includes('burung')
          ? 'Cuit cuit!'
          : actor.shortName.toLowerCase().includes('ikan')
          ? 'Blub blub!'
          : 'Halo!';
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'talk',
        targetCharacterId: target?.char.id,
        targetLabel: target?.shortName,
        expression: 'talking',
        backgroundPreset: bgPreset,
        dialogue: defaultLine,
        durationSec: estimateDialogueDuration(defaultLine),
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      if (target) lastTarget = target;
      lastActor = actor;
      continue;
    }

    if (movement) {
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'action',
        targetCharacterId: explicitTarget?.char.id,
        targetLabel: explicitTarget?.shortName,
        movement,
        expression,
        backgroundPreset: bgPreset,
        durationSec: estimateStepDuration({ action: 'action', movement }),
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastActor = actor;
      continue;
    }

    if (expression) {
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'expression',
        expression,
        backgroundPreset: bgPreset,
        durationSec: 1.0,
        autoDuration: true,
        rawText: clean,
        recognized: true,
      });
      lastActor = actor;
      continue;
    }

    // Fallback: unrecognized free line — treat as narration/dialogue if someone was named, else mark warning
    steps.push({
      id: makeStoryStepId(),
      actorCharacterId: actor.char.id,
      actorLabel: actor.shortName,
      action: 'action',
      movement: 'idle',
      durationSec: 1.0,
      autoDuration: true,
      rawText: clean,
      recognized: false,
    });
    lastActor = actor;
  }

  if (pendingShot && steps.length > shotAt) steps[shotAt].shot = pendingShot;

  return steps.map((step) => ({
    ...step,
    transitionDurationSec:
      step.transitionDurationSec ?? getTransitionDurationForStep(step),
    transitionEasing:
      step.transitionEasing ??
      getEasingForAction(step.action, step.movement, step.expression),
  }));
}

const MOVEMENT_LABEL: Record<MovementId, string> = {
  idle: 'Diam',
  walk: 'Jalan',
  run: 'Lari',
  jump: 'Lompat',
  wave: 'Melambai',
  dance: 'Menari',
  stop: 'Berhenti',
  nod: 'Mengangguk', shake: 'Menggeleng', point: 'Menunjuk', sit: 'Duduk',
  clap: 'Tepuk tangan', shrug: 'Mengangkat bahu', ponder: 'Tangan di dagu',
  fall: 'Jatuh', bow: 'Membungkuk', sleep: 'Tidur', tremble: 'Gemetar',
  stomp: 'Hentak kaki', cheer: 'Sorak', sneak: 'Mengendap', punch: 'Memukul', kick: 'Menendang',
  crouch: 'Jongkok', cross_leg: 'Bersila', crawl: 'Merangkak', lie_down: 'Rebahan',
  dead: 'Mati / Pingsan', slip: 'Terpeleset', fly: 'Terbang', float: 'Melayang',
  swim: 'Berenang', flip: 'Salto', roll: 'Berguling', prostrate: 'Sujud',
  meditate: 'Bertapa', salute: 'Hormat', stance: 'Kuda-kuda', row: 'Mendayung',
  back_up: 'Mundur', flee: 'Ngacir', push: 'Dorong', pull: 'Tarik',
  scratch_head: 'Garuk kepala', cover_face: 'Tutup muka', hold_belly: 'Pegang perut', flex: 'Pamer otot',
  raise_hand: 'Angkat tangan', hands_hips: 'Tangan pinggang', hip_sway: 'Goyang pinggul', sad_sit: 'Duduk sedih',
  panic_run: 'Lari panik', scream_up: 'Teriak ke atas', yawn: 'Menguap', peek: 'Mengintip',
  listen: 'Mendengarkan', explain: 'Menjelaskan', lean_in: 'Condong mendekat',
  recoil: 'Refleks kaget', fidget: 'Gelisah kecil', soft_sway: 'Goyang santai',
};

const EXPRESSION_LABEL: Record<ExpressionId, string> = {
  neutral: 'Normal',
  happy: 'Senang',
  smile: 'Senyum',
  angry: 'Marah',
  sad: 'Sedih',
  surprised: 'Terkejut',
  blink: 'Berkedip',
  talking: 'Berbicara',
  laughing: 'Tertawa', crying: 'Menangis', afraid: 'Takut', confused: 'Bingung',
  thinking: 'Berpikir', shy: 'Malu', love: 'Jatuh cinta', sleepy: 'Mengantuk',
  disgusted: 'Jijik', proud: 'Bangga', pain: 'Kesakitan', wink: 'Kedip sebelah',
};

export function formatStoryStepSummary(step: StoryStep): string {
  const bgSuffix =
    step.action !== 'background' && step.backgroundPreset
      ? ` · Latar: ${getBackgroundLabel(step.backgroundPreset)}`
      : '';
  switch (step.action) {
    case 'background':
      return `Latar: ${getBackgroundLabel(step.backgroundPreset) || 'Berubah'}`;
    case 'music':
      return `Musik: ${getMoodMusicLabel(step.musicMood)}`;
    case 'weather':
      return `Cuaca: ${getWeatherLabel(step.weatherPreset)}`;
    case 'prop-use': {
      const label = getBuiltinPropMeta(step.propId)?.label ?? 'Properti';
      const verb =
        step.propAction === 'ride'
          ? 'Mengendarai'
          : step.propAction === 'sit'
          ? 'Duduk di'
          : step.propAction === 'hold'
          ? 'Membawa'
          : 'Memunculkan';
      const extra = step.propText ? ` "${step.propText}"` : '';
      const dir =
        step.enterFrom === 'right'
          ? ' (dari kanan)'
          : step.enterFrom === 'left'
          ? ' (dari kiri)'
          : '';
      return `${verb} ${label}${extra}${dir}${bgSuffix}`;
    }
    case 'prop-leave': {
      const label = getBuiltinPropMeta(step.propId)?.label;
      return label ? `Turun / lepas ${label}${bgSuffix}` : `Turun / lepas properti${bgSuffix}`;
    }
    case 'talk': {
      const details = [
        step.expression && step.expression !== 'talking' ? EXPRESSION_LABEL[step.expression] : '',
        step.movement && step.movement !== 'idle' ? MOVEMENT_LABEL[step.movement] : '',
      ].filter(Boolean);
      return `${step.dialogue ? `\"${step.dialogue}\"` : 'Berbicara'}${details.length ? ` · ${details.join(' + ')}` : ''}${bgSuffix}`;
    }
    case 'approach':
      return `Mendekati ${step.targetLabel ?? 'lawan bicara'}${bgSuffix}`;
    case 'away':
      return `Menjauhi ${step.targetLabel ?? 'lawan bicara'}${bgSuffix}`;
    case 'face':
      return `Menghadap ${step.targetLabel ?? 'lawan bicara'}${bgSuffix}`;
    case 'move-left':
      return `Bergeser ke kiri${bgSuffix}`;
    case 'move-right':
      return `Bergeser ke kanan${bgSuffix}`;
    case 'center':
      return `Ke tengah panggung${bgSuffix}`;
    case 'action': {
      const m = step.movement ? MOVEMENT_LABEL[step.movement] : 'Aksi';
      const e = step.expression ? ` (${EXPRESSION_LABEL[step.expression]})` : '';
      return `${m}${e}${bgSuffix}`;
    }
    case 'expression':
      return `Ekspresi: ${step.expression ? EXPRESSION_LABEL[step.expression] : 'Normal'}${bgSuffix}`;
  }
}
