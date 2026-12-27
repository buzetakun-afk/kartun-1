import { BoneDefinition, BoneId, CharacterAsset, PivotPin, SliceRect } from '../types/puppet';
import { createStarterBones } from './skeleton';

export type DraftSliceMap = Record<
  BoneId,
  SliceRect & PivotPin & { visible: boolean; zIndex: number; parentId: BoneId | null }
>;

export interface LoadedImageMeta {
  dataUrl: string;
  width: number;
  height: number;
  image: HTMLImageElement;
}

export function loadImageFromFile(file: File): Promise<LoadedImageMeta> {
  return new Promise((resolve, reject) => {
    if (!file.type.includes('png')) {
      reject(new Error('Harap pilih file gambar PNG transparan (.png).'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Ukuran gambar melebihi 15 MB. Silakan perkecil terlebih dahulu.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Tidak dapat membaca file PNG yang dipilih.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('File yang dipilih tidak dapat dibuka sebagai gambar.'));
      img.onload = () => {
        resolve({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          image: img,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function loadHtmlImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load character image data.'));
    img.src = dataUrl;
  });
}

export function createFlatPngCharacter(
  name: string,
  meta: LoadedImageMeta
): CharacterAsset {
  const now = Date.now();
  const id = `char-${now}-${Math.random().toString(36).slice(2, 7)}`;
  const refHeight = 380;
  return {
    id,
    name: name.replace(/\.png$/i, '') || 'Boneka Unggahan',
    sourceType: 'flat-png',
    sourceImageDataUrl: meta.dataUrl,
    naturalWidth: meta.width,
    naturalHeight: meta.height,
    rig: {
      id: `rig-${id}`,
      name: 'PNG Datar Belum Di-rig',
      bones: createStarterBones(),
      faceOverlay: {
        enabled: false,
        offsetX: 0,
        offsetY: -50,
        scale: 1,
      },
      referenceHeight: refHeight,
    },
    createdAt: now,
    updatedAt: now,
  };
}

interface AlphaBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

/**
 * Inspects non-transparent pixels on an offscreen canvas to locate the
 * character silhouette bounding box. Used as a deterministic starting point
 * for manual region slicing — never claims automatic anatomical perfection.
 */
export function detectAlphaBounds(img: HTMLImageElement): AlphaBounds {
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      minX: 0,
      minY: 0,
      maxX: img.naturalWidth,
      maxY: img.naturalHeight,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  }
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) {
    return {
      minX: 0,
      minY: 0,
      maxX: img.naturalWidth,
      maxY: img.naturalHeight,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  }

  const inv = 1 / scale;
  const pad = 4;
  const rMinX = Math.max(0, Math.floor(minX * inv) - pad);
  const rMinY = Math.max(0, Math.floor(minY * inv) - pad);
  const rMaxX = Math.min(img.naturalWidth, Math.ceil(maxX * inv) + pad);
  const rMaxY = Math.min(img.naturalHeight, Math.ceil(maxY * inv) + pad);

  return {
    minX: rMinX,
    minY: rMinY,
    maxX: rMaxX,
    maxY: rMaxY,
    width: Math.max(10, rMaxX - rMinX),
    height: Math.max(10, rMaxY - rMinY),
  };
}

/**
 * Generates editable starter slicing boxes and anatomical pivot pins across
 * the detected PNG silhouette. Designed explicitly for manual refinement.
 */
export function suggestRigRegions(img: HTMLImageElement): DraftSliceMap {
  const bounds = detectAlphaBounds(img);
  const { minX, minY, width: bw, height: bh } = bounds;
  const cx = minX + bw * 0.5;

  const baseBones = createStarterBones();
  const makeEntry = (
    id: BoneId,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    px: number,
    py: number
  ) => {
    const def = baseBones.find((b) => b.id === id)!;
    const x = Math.round(Math.max(0, minX + rx * bw));
    const y = Math.round(Math.max(0, minY + ry * bh));
    const w = Math.round(Math.max(12, Math.min(img.naturalWidth - x, rw * bw)));
    const h = Math.round(Math.max(12, Math.min(img.naturalHeight - y, rh * bh)));
    return {
      x,
      y,
      width: w,
      height: h,
      px,
      py,
      visible: true,
      zIndex: def.zIndex,
      parentId: def.parentId,
    };
  };

  return {
    head: makeEntry('head', 0.24, 0.0, 0.52, 0.29, 0.5, 0.88),
    body: makeEntry('body', 0.27, 0.26, 0.46, 0.34, 0.5, 0.88),
    leftUpperArm: makeEntry('leftUpperArm', 0.08, 0.27, 0.24, 0.17, 0.78, 0.22),
    leftForearm: makeEntry('leftForearm', 0.04, 0.41, 0.22, 0.16, 0.7, 0.16),
    leftHand: makeEntry('leftHand', 0.02, 0.53, 0.17, 0.11, 0.65, 0.2),
    rightUpperArm: makeEntry('rightUpperArm', 0.68, 0.27, 0.24, 0.17, 0.22, 0.22),
    rightForearm: makeEntry('rightForearm', 0.74, 0.41, 0.22, 0.16, 0.3, 0.16),
    rightHand: makeEntry('rightHand', 0.81, 0.53, 0.17, 0.11, 0.35, 0.2),
    leftThigh: makeEntry('leftThigh', 0.27, 0.56, 0.23, 0.18, 0.55, 0.15),
    leftShin: makeEntry('leftShin', 0.26, 0.71, 0.22, 0.18, 0.52, 0.15),
    leftFoot: makeEntry('leftFoot', 0.21, 0.86, 0.26, 0.14, 0.62, 0.25),
    rightThigh: makeEntry('rightThigh', 0.5, 0.56, 0.23, 0.18, 0.45, 0.15),
    rightShin: makeEntry('rightShin', 0.52, 0.71, 0.22, 0.18, 0.48, 0.15),
    rightFoot: makeEntry('rightFoot', 0.53, 0.86, 0.26, 0.14, 0.38, 0.25),
  };

  void cx;
}

export function extractDraftSlices(char: CharacterAsset): DraftSliceMap | null {
  if (char.draftSlices) return { ...char.draftSlices };
  const map = {} as DraftSliceMap;
  let hasAny = false;
  for (const bone of char.rig.bones) {
    if (bone.slice) {
      hasAny = true;
      map[bone.id] = {
        ...bone.slice,
        px: bone.pivot?.px ?? 0.5,
        py: bone.pivot?.py ?? 0.2,
        visible: bone.visible,
        zIndex: bone.zIndex,
        parentId: bone.parentId,
      };
    }
  }
  return hasAny ? map : null;
}

/**
 * Slices a source PNG on an offscreen canvas into individual cropped limb
 * PNGs and builds a true hierarchical BoneDefinition list pivoted at each
 * user-defined joint pin.
 */
export async function applyRigSlicesToCharacter(
  char: CharacterAsset,
  slices: DraftSliceMap
): Promise<CharacterAsset> {
  if (!char.sourceImageDataUrl) return char;
  const img = await loadHtmlImage(char.sourceImageDataUrl);
  const baseBones = createStarterBones();

  // Compute source-space pivot positions for every bone
  const sourcePivots: Record<BoneId, { x: number; y: number }> = {} as Record<
    BoneId,
    { x: number; y: number }
  >;

  for (const bone of baseBones) {
    const s = slices[bone.id];
    sourcePivots[bone.id] = {
      x: s.x + s.width * s.px,
      y: s.y + s.height * s.py,
    };
  }

  const rootPivot = sourcePivots.body;
  const bounds = detectAlphaBounds(img);
  const targetHeight = char.rig.referenceHeight || 380;
  const stageScale = targetHeight / Math.max(40, bounds.height);

  const builtBones: BoneDefinition[] = baseBones.map((base) => {
    const s = slices[base.id];
    const parentId = s.parentId;
    const pivot = sourcePivots[base.id];
    const parentPivot = parentId ? sourcePivots[parentId] : rootPivot;

    const restX = parentId ? (pivot.x - parentPivot.x) * stageScale : 0;
    const restY = parentId ? (pivot.y - parentPivot.y) * stageScale : 0;

    // Real offscreen canvas crop for this body part
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = Math.max(1, Math.round(s.width));
    cropCanvas.height = Math.max(1, Math.round(s.height));
    const ctx = cropCanvas.getContext('2d');
    let cutoutDataUrl: string | undefined;
    if (ctx) {
      ctx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
      ctx.drawImage(
        img,
        s.x,
        s.y,
        s.width,
        s.height,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
      );
      cutoutDataUrl = cropCanvas.toDataURL('image/png');
    }

    return {
      ...base,
      parentId,
      restX,
      restY,
      zIndex: s.zIndex,
      visible: s.visible,
      length: Math.max(24, Math.hypot(s.width, s.height) * 0.42 * stageScale),
      slice: {
        x: Math.round(s.x),
        y: Math.round(s.y),
        width: Math.round(s.width),
        height: Math.round(s.height),
      },
      pivot: {
        px: Number(s.px.toFixed(3)),
        py: Number(s.py.toFixed(3)),
      },
      sourcePivotX: pivot.x,
      sourcePivotY: pivot.y,
      cutoutDataUrl,
    };
  });

  // Compute sensible default head face-overlay position relative to head pivot
  const headSlice = slices.head;
  const headHeightStage = headSlice.height * stageScale;
  const headCenterOffsetY = (0.52 - headSlice.py) * headHeightStage;
  const headScale = Math.max(0.45, Math.min(1.6, headHeightStage / 118));

  return {
    ...char,
    sourceType: 'cutout-rig',
    draftSlices: JSON.parse(JSON.stringify(slices)),
    rig: {
      ...char.rig,
      name: `${char.name} Rig Potongan`,
      bones: builtBones,
      faceOverlay: {
        ...char.rig.faceOverlay,
        offsetX: char.rig.faceOverlay.offsetX || 0,
        offsetY: headCenterOffsetY,
        scale: headScale,
      },
    },
    updatedAt: Date.now(),
  };
}

export function revertCharacterToFlatPng(char: CharacterAsset): CharacterAsset {
  if (!char.sourceImageDataUrl) return char;
  return {
    ...char,
    sourceType: 'flat-png',
    rig: {
      ...char.rig,
      name: 'PNG Datar Belum Di-rig',
      bones: char.rig.bones.map((b) => ({
        ...b,
        cutoutDataUrl: undefined,
        slice: undefined,
      })),
    },
    updatedAt: Date.now(),
  };
}
