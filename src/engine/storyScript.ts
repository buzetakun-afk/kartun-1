import {
  CharacterAsset,
  ExpressionId,
  MovementId,
  StoryActionType,
  StoryStep,
} from '../types/puppet';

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
];

export function makeStoryStepId(): string {
  return `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getShortCharacterName(name: string): string {
  const base = name.split('(')[0]?.trim();
  return base || name;
}

export function estimateDialogueDuration(text: string): number {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const raw = 1.45 + words * 0.42;
  return Number(Math.max(1.8, Math.min(7.5, raw)).toFixed(1));
}

export function estimateStepDuration(step: Pick<StoryStep, 'action' | 'dialogue' | 'movement'>): number {
  if (step.action === 'talk' && step.dialogue) {
    return estimateDialogueDuration(step.dialogue);
  }
  if (step.action === 'approach' || step.action === 'away') {
    return 2.0;
  }
  if (step.action === 'move-left' || step.action === 'move-right' || step.action === 'center') {
    return 1.6;
  }
  if (step.action === 'face') {
    return 0.9;
  }
  if (step.action === 'action') {
    if (step.movement === 'idle' || step.movement === 'stop') return 1.2;
    return 2.0;
  }
  return 1.5;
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
    // Skip overly generic titles alone
    aliasSet.delete('pak');
    aliasSet.delete('ibu');
    aliasSet.delete('kak');
    aliasSet.delete('dan');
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
  { id: 'punch', words: ['memukul', 'meninju', 'pukul', 'meninju'] },
  { id: 'kick', words: ['menendang', 'tendang'] },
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

function matchKeyword<T extends string>(
  text: string,
  table: Array<{ id: T; words: string[] }>
): T | undefined {
  const lower = text.toLowerCase();
  const negation = /(?:^|\s)(?:tidak|tak|bukan|belum|jangan|tanpa)\s+$/i;
  for (const row of table) {
    for (const w of row.words) {
      const escaped = w.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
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

  for (const clause of clauses) {
    const clean = clause.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!clean) continue;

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

    // 2. Check quoted speech without colon: Budi menjawab "Moo!"
    if (quoteMatch && quoteMatch[1].trim().length > 0) {
      const dialogue = quoteMatch[1].trim();
      const outside = clean.replace(quoteMatch[0], ' ').trim();
      const mentions = findAllCharacterMentions(outside, candidates);
      const actor: CharCandidate = mentions[0]?.candidate ?? lastActor ?? fallbackCandidate;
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
      /^(berjalan|jalan|berlari|lari|mendekati|mendekat|menghampiri|menjauhi|menjauh|menghadap|menoleh|melihat|memandang|berbicara|bicara|ngomong|berkata|bilang|menyapa|sapa|melambai|lambai|tersenyum|senyum|marah|sedih|senang|terkejut)\b/i.test(
        clean.slice(0, firstMention.index).trim()
      ) &&
      /(dengan|sama|ke|kepada|pada|menuju|mendekati|menghampiri|menjauhi|menghadap|melihat|memandang)\s*$/i.test(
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

    if (isApproach && (explicitTarget || fallbackTarget)) {
      const target = explicitTarget ?? fallbackTarget!;
      steps.push({
        id: makeStoryStepId(),
        actorCharacterId: actor.char.id,
        actorLabel: actor.shortName,
        action: 'approach',
        targetCharacterId: target.char.id,
        targetLabel: target.shortName,
        movement: movement === 'run' ? 'run' : 'walk',
        expression,
        durationSec: movement === 'run' ? 1.4 : 2.0,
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
        durationSec: 2.0,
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
        durationSec: 0.9,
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
        durationSec: 1.6,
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
        durationSec: 1.6,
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
      durationSec: 1.5,
      autoDuration: true,
      rawText: clean,
      recognized: false,
    });
    lastActor = actor;
  }

  return steps;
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
  switch (step.action) {
    case 'talk': {
      const details = [
        step.expression && step.expression !== 'talking' ? EXPRESSION_LABEL[step.expression] : '',
        step.movement && step.movement !== 'idle' ? MOVEMENT_LABEL[step.movement] : '',
      ].filter(Boolean);
      return `${step.dialogue ? `\"${step.dialogue}\"` : 'Berbicara'}${details.length ? ` · ${details.join(' + ')}` : ''}`;
    }
    case 'approach':
      return `Mendekati ${step.targetLabel ?? 'lawan bicara'}`;
    case 'away':
      return `Menjauhi ${step.targetLabel ?? 'lawan bicara'}`;
    case 'face':
      return `Menghadap ${step.targetLabel ?? 'lawan bicara'}`;
    case 'move-left':
      return 'Bergeser ke kiri';
    case 'move-right':
      return 'Bergeser ke kanan';
    case 'center':
      return 'Ke tengah panggung';
    case 'action': {
      const m = step.movement ? MOVEMENT_LABEL[step.movement] : 'Aksi';
      const e = step.expression ? ` (${EXPRESSION_LABEL[step.expression]})` : '';
      return `${m}${e}`;
    }
    case 'expression':
      return `Ekspresi: ${step.expression ? EXPRESSION_LABEL[step.expression] : 'Normal'}`;
  }
}
