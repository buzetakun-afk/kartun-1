import { CharacterAsset, StageActor, StudioProject } from '../types/puppet';
import {
  DEFAULT_TRANSFORM,
  STARTER_CHARACTER_ID,
  createZeroPose,
} from '../engine/skeleton';
import {
  BUILTIN_CHARACTER_META,
  createBuiltinCharacters,
} from '../engine/characterCatalog';
import { createDefaultTimeline } from '../engine/timeline';

const DB_NAME = 'personal_puppet_studio_db';
const DB_VERSION = 1;
const STORE_CHARACTERS = 'characters';
const STORE_PROJECTS = 'projects';
const ACTIVE_PROJECT_ID = 'active-project-default';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CHARACTERS)) {
        db.createObjectStore(STORE_CHARACTERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open local database.'));
  });
}

export function createActorFromProject(
  project: Pick<
    StudioProject,
    | 'activeCharacterId'
    | 'transform'
    | 'facing'
    | 'pose'
    | 'expression'
    | 'movement'
    | 'movementSpeed'
    | 'speechText'
    | 'showSpeechBubble'
  >,
  label = 'Sunny',
  instanceId = 'actor-main'
): StageActor {
  return {
    instanceId,
    characterId: project.activeCharacterId,
    label,
    transform: { ...project.transform },
    facing: project.facing,
    pose: { ...project.pose },
    expression: project.expression,
    movement: project.movement,
    movementSpeed: project.movementSpeed,
    speechText: project.speechText,
    showSpeechBubble: project.showSpeechBubble,
  };
}

export function createDefaultProject(): StudioProject {
  const base: StudioProject = {
    id: ACTIVE_PROJECT_ID,
    name: 'Pertunjukan Wayang 1',
    schemaVersion: 3,
    activeCharacterId: STARTER_CHARACTER_ID,
    transform: { ...DEFAULT_TRANSFORM },
    facing: 1,
    cameraView: 'front',
    background: { preset: 'kelir' },
    props: [],
    speechText: '',
    showSpeechBubble: false,
    pose: createZeroPose(),
    expression: 'smile',
    movement: 'idle',
    movementSpeed: 1,
    timeline: createDefaultTimeline(),
    updatedAt: Date.now(),
  };
  const firstActor = createActorFromProject(base, 'Sunny', 'actor-main');
  return {
    ...base,
    actors: [firstActor],
    activeActorId: firstActor.instanceId,
  };
}

function sanitizeTransform(raw: unknown): StudioProject['transform'] {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<StudioProject['transform']>;
  return {
    x: typeof r.x === 'number' && Number.isFinite(r.x) ? r.x : DEFAULT_TRANSFORM.x,
    y: typeof r.y === 'number' && Number.isFinite(r.y) ? r.y : DEFAULT_TRANSFORM.y,
    scale:
      typeof r.scale === 'number' && Number.isFinite(r.scale) && r.scale > 0.05
        ? r.scale
        : DEFAULT_TRANSFORM.scale,
    rotation:
      typeof r.rotation === 'number' && Number.isFinite(r.rotation)
        ? r.rotation
        : DEFAULT_TRANSFORM.rotation,
  };
}

function sanitizePose(raw: unknown): StudioProject['pose'] {
  const base = createZeroPose();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<StudioProject['pose']>;
  for (const key of Object.keys(base) as Array<keyof StudioProject['pose']>) {
    const val = src[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      base[key] = val;
    }
  }
  return base;
}

export function migrateProject(raw: Partial<StudioProject>): StudioProject {
  const defaults = createDefaultProject();
  const rawTl = raw.timeline;
  const timeline =
    rawTl && Array.isArray(rawTl.keyframes) && typeof rawTl.duration === 'number'
      ? {
          ...defaults.timeline,
          ...rawTl,
          duration: Math.max(1, Number.isFinite(rawTl.duration) ? rawTl.duration : 8),
        }
      : defaults.timeline;

  const rawBg = raw.background;
  const background =
    rawBg && typeof rawBg.preset === 'string'
      ? rawBg
      : defaults.background;

  const baseTransform = sanitizeTransform(raw.transform);
  const basePose = sanitizePose(raw.pose);
  const baseFacing: 1 | -1 = raw.facing === -1 ? -1 : 1;
  const baseSpeed =
    typeof raw.movementSpeed === 'number' && Number.isFinite(raw.movementSpeed)
      ? Math.max(0.2, Math.min(3, raw.movementSpeed))
      : 1;
  const baseSpeechText = typeof raw.speechText === 'string' ? raw.speechText : '';
  const baseShowSpeech = Boolean(raw.showSpeechBubble);
  const baseCharId =
    typeof raw.activeCharacterId === 'string' && raw.activeCharacterId
      ? raw.activeCharacterId
      : STARTER_CHARACTER_ID;

  const actors: StageActor[] =
    Array.isArray(raw.actors) && raw.actors.length > 0
      ? raw.actors
          .filter((a) => a && typeof a.instanceId === 'string' && typeof a.characterId === 'string')
          .map((a) => ({
            instanceId: a.instanceId,
            characterId: a.characterId,
            label: typeof a.label === 'string' && a.label.trim() ? a.label : 'Karakter',
            transform: sanitizeTransform(a.transform),
            facing: a.facing === -1 ? -1 : 1,
            pose: sanitizePose(a.pose),
            expression: a.expression ?? 'smile',
            movement: a.movement ?? 'idle',
            movementSpeed:
              typeof a.movementSpeed === 'number' && Number.isFinite(a.movementSpeed)
                ? Math.max(0.2, Math.min(3, a.movementSpeed))
                : 1,
            speechText: typeof a.speechText === 'string' ? a.speechText : '',
            showSpeechBubble: Boolean(a.showSpeechBubble),
          }))
      : [
          {
            instanceId: 'actor-main',
            characterId: baseCharId,
            label: 'Sunny',
            transform: baseTransform,
            facing: baseFacing,
            pose: basePose,
            expression: raw.expression ?? 'smile',
            movement: raw.movement ?? 'idle',
            movementSpeed: baseSpeed,
            speechText: baseSpeechText,
            showSpeechBubble: baseShowSpeech,
          },
        ];

  const activeActor =
    actors.find((a) => a.instanceId === raw.activeActorId) ?? actors[0];

  return {
    ...defaults,
    ...raw,
    activeCharacterId: activeActor.characterId,
    actors,
    activeActorId: activeActor.instanceId,
    facing: activeActor.facing,
    cameraView:
      raw.cameraView === 'side' || raw.cameraView === 'face' || raw.cameraView === 'top'
        ? raw.cameraView
        : 'front',
    background,
    props: Array.isArray(raw.props)
      ? raw.props.filter((p) => p && typeof p.id === 'string')
      : [],
    speechText: activeActor.speechText,
    showSpeechBubble: activeActor.showSpeechBubble,
    movementSpeed: activeActor.movementSpeed,
    timeline,
    transform: activeActor.transform,
    pose: activeActor.pose,
    expression: activeActor.expression,
    movement: activeActor.movement,
  };
}

export function sanitizeCharacter(c: CharacterAsset): CharacterAsset | null {
  if (!c || typeof c.id !== 'string' || !c.rig || !Array.isArray(c.rig.bones) || c.rig.bones.length === 0) {
    return null;
  }
  return {
    ...c,
    rig: {
      ...c.rig,
      referenceHeight:
        typeof c.rig.referenceHeight === 'number' && Number.isFinite(c.rig.referenceHeight)
          ? c.rig.referenceHeight
          : 380,
      faceOverlay: c.rig.faceOverlay ?? {
        enabled: false,
        offsetX: 0,
        offsetY: -50,
        scale: 1,
      },
    },
  };
}

export async function loadStudioData(): Promise<{
  characters: CharacterAsset[];
  project: StudioProject;
}> {
  const db = await openDatabase();

  try {
    const rawCharacters = await new Promise<CharacterAsset[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CHARACTERS, 'readonly');
      const store = tx.objectStore(STORE_CHARACTERS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CharacterAsset[]) || []);
      req.onerror = () => reject(req.error);
    });

    const characters = rawCharacters
      .map(sanitizeCharacter)
      .filter((c): c is CharacterAsset => c !== null);

    const storedProject = await new Promise<StudioProject | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PROJECTS, 'readonly');
        const store = tx.objectStore(STORE_PROJECTS);
        const req = store.get(ACTIVE_PROJECT_ID);
        req.onsuccess = () => resolve(req.result as StudioProject | undefined);
        req.onerror = () => reject(req.error);
      }
    );

    const builtins = createBuiltinCharacters();
    const builtinById = new Map(builtins.map((b) => [b.id, b]));
    const refreshedCharacters = characters.map((c) => {
      if (c.sourceType !== 'starter-vector-rig') return c;
      const fresh = builtinById.get(c.id);
      if (!fresh) return c;
      return {
        ...c,
        rig: {
          ...c.rig,
          bones: fresh.rig.bones,
        },
        updatedAt: Math.max(c.updatedAt, fresh.updatedAt),
      };
    });
    const existingIds = new Set(refreshedCharacters.map((c) => c.id));
    const missingBuiltins = builtins.filter((b) => !existingIds.has(b.id));
    const finalCharacters = [...refreshedCharacters, ...missingBuiltins];

    if (missingBuiltins.length > 0) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_CHARACTERS, 'readwrite');
        const store = tx.objectStore(STORE_CHARACTERS);
        for (const item of missingBuiltins) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }

    let project = storedProject
      ? migrateProject(storedProject)
      : createDefaultProject();
    const charById = new Map(finalCharacters.map((c) => [c.id, c]));
    if (project.actors && project.actors.length > 0) {
      const fixedActors = project.actors.map((a) => {
        if (charById.has(a.characterId)) {
          return a;
        }
        return { ...a, characterId: STARTER_CHARACTER_ID, label: 'Sunny' };
      });
      const activeActor =
        fixedActors.find((a) => a.instanceId === project.activeActorId) ?? fixedActors[0];
      project = {
        ...project,
        actors: fixedActors,
        activeActorId: activeActor.instanceId,
        activeCharacterId: activeActor.characterId,
      };
    } else if (!charById.has(project.activeCharacterId)) {
      project = { ...project, activeCharacterId: STARTER_CHARACTER_ID };
    }

    const builtinOrder = new Map(
      BUILTIN_CHARACTER_META.map((m, idx) => [m.id, idx])
    );

    return {
      characters: finalCharacters.sort((a, b) => {
        const ia = builtinOrder.get(a.id);
        const ib = builtinOrder.get(b.id);
        if (ia !== undefined && ib !== undefined) return ia - ib;
        if (ia !== undefined) return -1;
        if (ib !== undefined) return 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      }),
      project,
    };
  } finally {
    db.close();
  }
}

export async function saveCharacter(character: CharacterAsset): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CHARACTERS, 'readwrite');
    tx.objectStore(STORE_CHARACTERS).put(character);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan karakter.'));
  });
  db.close();
}

export async function deleteCharacterFromDb(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CHARACTERS, 'readwrite');
    tx.objectStore(STORE_CHARACTERS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus karakter.'));
  });
  db.close();
}

export async function saveAllStudioData(
  project: StudioProject,
  characters: CharacterAsset[]
): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_CHARACTERS, STORE_PROJECTS], 'readwrite');
    const charStore = tx.objectStore(STORE_CHARACTERS);
    for (const c of characters) {
      charStore.put(c);
    }
    tx.objectStore(STORE_PROJECTS).put({
      ...project,
      id: ACTIVE_PROJECT_ID,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan proyek.'));
  });
  db.close();
}
