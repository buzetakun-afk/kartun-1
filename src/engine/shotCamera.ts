import type { StoryShot } from '../types/puppet';

export interface ShotActor {
  characterId: string;
  x: number;
  headY: number;
}

export interface ShotFrame {
  zoom: number;
  x: number;
  y: number;
}

/**
 * Hitung posisi kamera untuk satu shot.
 * viewW/viewH = ukuran bingkai dalam satuan desain; titik 0 dunia berada di 58% tinggi layar.
 */
export function frameShot(
  shot: StoryShot,
  actors: ShotActor[],
  viewW: number,
  viewH: number
): ShotFrame | null {
  if (actors.length === 0) return null;
  if (shot.type === 'wide') {
    const reach = Math.max(...actors.map((a) => Math.abs(a.x)));
    return { zoom: Math.max(0.6, Math.min(1, viewW / 2 / (reach + 100))), x: 0, y: 0 };
  }
  const named = actors.filter((a) => shot.characterIds.includes(a.characterId));
  // Tanpa nama: pakai karakter pertama di daftar (yang sedang aktif)
  const picked = named.length > 0 ? named : actors.slice(0, 1);
  const xs = picked.map((a) => a.x);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const headY = picked.reduce((sum, a) => sum + a.headY, 0) / picked.length + 12;
  const close = shot.type === 'closeup';
  const fitZoom = viewW / (Math.max(...xs) - Math.min(...xs) + (close ? 200 : 260));
  const zoom = Math.max(0.8, Math.min(close ? 2.1 : 1.45, fitZoom));
  const headAt = close ? 0.45 : 0.36;
  return { zoom, x: -centerX * zoom, y: (headAt - 0.58) * viewH - headY * zoom };
}
