import type { Graphics } from 'pixi.js';
import type { BackgroundPresetId } from '../types/puppet';

export type BackgroundCategory = 'all' | 'rumah' | 'kota' | 'alam' | 'klasik';

export interface BackgroundPresetMeta {
  id: Exclude<BackgroundPresetId, 'custom'>;
  label: string;
  category: Exclude<BackgroundCategory, 'all'>;
  preview: string;
  baseColor: number;
  lightGrid?: boolean;
}

export const BACKGROUND_CATEGORIES: ReadonlyArray<{ id: BackgroundCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'rumah', label: 'Rumah' },
  { id: 'kota', label: 'Kota' },
  { id: 'alam', label: 'Alam' },
  { id: 'klasik', label: 'Klasik' },
];

export const BACKGROUND_PRESETS: BackgroundPresetMeta[] = [
  // Rumah & Interior
  {
    id: 'depan_rumah',
    label: 'Depan Rumah',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #74C0F5 0%, #BFE7FF 42%, #D95E45 42%, #D95E45 55%, #F2E4C8 55%, #F2E4C8 76%, #68A84D 76%, #4F883A 100%)',
    baseColor: 0x74c0f5,
    lightGrid: true,
  },
  {
    id: 'dalam_rumah',
    label: 'Dalam Rumah',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #ECE0CA 0%, #DED0B4 72%, #8F613E 72%, #6E482C 100%)',
    baseColor: 0xece0ca,
    lightGrid: true,
  },
  {
    id: 'ruang_tamu',
    label: 'Ruang Tamu',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #EFE5D3 0%, #E2D2BA 58%, #4F7FA3 58%, #4F7FA3 72%, #9A6C48 72%, #754E31 100%)',
    baseColor: 0xefe5d3,
    lightGrid: true,
  },
  {
    id: 'room',
    label: 'Kamar Tidur',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #DDD3C2 0%, #C7B9A3 72%, #7D5538 72%, #5B3C26 100%)',
    baseColor: 0xd9cfbe,
    lightGrid: true,
  },
  {
    id: 'dapur',
    label: 'Dapur',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #F5EFE3 0%, #CFE1DF 50%, #D9B98B 50%, #B98F5D 74%, #E6DDD0 74%, #CFC4B4 100%)',
    baseColor: 0xf5efe3,
    lightGrid: true,
  },
  {
    id: 'kantor',
    label: 'Ruang Kerja',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #8AC2EB 0%, #DCE6EE 48%, #C4CDD6 72%, #7A5C43 72%, #5C432F 100%)',
    baseColor: 0xdce6ee,
    lightGrid: true,
  },

  // Jalan & Kota
  {
    id: 'pinggir_jalan',
    label: 'Pinggir Jalan',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #6BB7EE 0%, #BEE5FF 50%, #C9C3B8 50%, #B0AAA0 66%, #454A52 66%, #2F3338 100%)',
    baseColor: 0x6bb7ee,
    lightGrid: true,
  },
  {
    id: 'pasar',
    label: 'Pasar',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #87CAF6 0%, #D9EFFC 38%, #D65345 38%, #F2B544 50%, #E7D6BE 50%, #C3B09A 74%, #9B8B78 74%, #7E7060 100%)',
    baseColor: 0x87caf6,
    lightGrid: true,
  },
  {
    id: 'warung',
    label: 'Warung Makan',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #2D3561 0%, #6A4E77 45%, #E36B3B 45%, #F2D29B 56%, #8C5835 56%, #593822 76%, #3D3834 76%, #2A2624 100%)',
    baseColor: 0x2d3561,
    lightGrid: false,
  },
  {
    id: 'kelas',
    label: 'Kelas Sekolah',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #EAE3CF 0%, #2B6244 22%, #2B6244 58%, #E6DEC8 58%, #E6DEC8 74%, #A8845B 74%, #82613F 100%)',
    baseColor: 0xeae3cf,
    lightGrid: true,
  },
  {
    id: 'halaman_sekolah',
    label: 'Halaman Sekolah',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #62B4F0 0%, #BBE5FF 44%, #C94D3D 44%, #F2E8D5 54%, #F2E8D5 74%, #BFC5CC 74%, #99A1AA 100%)',
    baseColor: 0x62b4f0,
    lightGrid: true,
  },

  // Alam & Luar
  {
    id: 'taman_kota',
    label: 'Taman Kota',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #6AC0F2 0%, #C6EBFF 52%, #5CA64A 52%, #72BD5B 74%, #D2C5AE 74%, #B8AA92 100%)',
    baseColor: 0x6ac0f2,
    lightGrid: true,
  },
  {
    id: 'sawah',
    label: 'Sawah & Desa',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #74C2F0 0%, #FCE6B8 46%, #5B89A6 46%, #4E7A96 54%, #7DBE4A 54%, #4D9634 78%, #A67E4E 78%, #856137 100%)',
    baseColor: 0x74c2f0,
    lightGrid: true,
  },
  {
    id: 'pantai',
    label: 'Pantai',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #5EBDF2 0%, #C4ECFF 50%, #2496C7 50%, #44B8DC 68%, #F2D89B 68%, #DFBE77 100%)',
    baseColor: 0x5ebdf2,
    lightGrid: true,
  },
  {
    id: 'hutan',
    label: 'Hutan Tropis',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #2D5C3B 0%, #4D8753 50%, #31613B 74%, #6D5236 74%, #4D3823 100%)',
    baseColor: 0x2d5c3b,
    lightGrid: false,
  },
  {
    id: 'gunung',
    label: 'Puncak Gunung',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #4B9AE0 0%, #BFE4FA 48%, #547A9A 48%, #3F6380 68%, #6FA856 68%, #4F803B 100%)',
    baseColor: 0x4b9ae0,
    lightGrid: true,
  },
  {
    id: 'sungai',
    label: 'Sungai & Jembatan',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #6BC0F2 0%, #D2EEFF 46%, #5CA64A 46%, #3498C8 62%, #2980B0 78%, #8F7652 78%, #6F593A 100%)',
    baseColor: 0x6bc0f2,
    lightGrid: true,
  },
  {
    id: 'kuburan',
    label: 'Kuburan Horor Lucu',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #17182E 0%, #2C2E4F 52%, #213026 52%, #19241D 76%, #131B16 76%, #0D120E 100%)',
    baseColor: 0x17182e,
    lightGrid: false,
  },

  // Tambahan Rumah & Kota
  {
    id: 'masjid',
    label: 'Masjid & Halaman',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #6CBDF2 0%, #D2EEFF 46%, #2F8F63 46%, #2F8F63 58%, #F4EFE4 58%, #E6DEC8 75%, #C9D0CE 75%, #A7B0AE 100%)',
    baseColor: 0x6cbdf2,
    lightGrid: true,
  },
  {
    id: 'kafe',
    label: 'Kafe / Warkop',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #3C2F28 0%, #6E5039 48%, #B5875A 48%, #8A603B 74%, #4A3528 74%, #33241B 100%)',
    baseColor: 0x3c2f28,
    lightGrid: false,
  },
  {
    id: 'angkringan',
    label: 'Angkringan Malam',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #12172E 0%, #232A4A 48%, #D98A3A 48%, #63442C 66%, #2B2A2D 66%, #1E1E21 100%)',
    baseColor: 0x12172e,
    lightGrid: false,
  },
  {
    id: 'rumah_sakit',
    label: 'Rumah Sakit',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #ECF4F7 0%, #D3E6EC 58%, #7FB3B5 58%, #7FB3B5 74%, #E3EAEC 74%, #C7D2D6 100%)',
    baseColor: 0xecf4f7,
    lightGrid: true,
  },
  {
    id: 'kantor_polisi',
    label: 'Kantor Polisi',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #D8DFE8 0%, #C2CCD8 56%, #405570 56%, #405570 74%, #9AA3AE 74%, #7E8791 100%)',
    baseColor: 0xd8dfe8,
    lightGrid: true,
  },
  {
    id: 'stasiun',
    label: 'Stasiun / Terminal',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #6BB5EC 0%, #CBE8FF 42%, #D49C4B 42%, #BFC5CE 58%, #7D8591 74%, #5A626D 100%)',
    baseColor: 0x6bb5ec,
    lightGrid: true,
  },
  {
    id: 'mall',
    label: 'Mall / Toko',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #F5EFE6 0%, #E8DDD0 52%, #E3B368 52%, #D6DEE8 74%, #EDE8E1 74%, #D2CBC0 100%)',
    baseColor: 0xf5efe6,
    lightGrid: true,
  },
  {
    id: 'perpustakaan',
    label: 'Perpustakaan',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #EFE2CE 0%, #8C5C3B 26%, #6B4228 74%, #A88059 74%, #82613F 100%)',
    baseColor: 0xefe2ce,
    lightGrid: true,
  },
  {
    id: 'lapangan',
    label: 'Lapangan Bola',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #5EB7F2 0%, #C4E8FF 52%, #48A842 52%, #3E9639 74%, #53B54B 74%, #3D8F37 100%)',
    baseColor: 0x5eb7f2,
    lightGrid: true,
  },
  {
    id: 'bioskop',
    label: 'Bioskop',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #1E1324 0%, #3A1D3D 52%, #8F2536 52%, #6E1B28 74%, #2B171D 74%, #1A0E12 100%)',
    baseColor: 0x1e1324,
    lightGrid: false,
  },
  {
    id: 'bengkel',
    label: 'Bengkel',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #C7CDD4 0%, #A9B1BA 48%, #D96B38 48%, #8F969E 74%, #5D6268 74%, #45494E 100%)',
    baseColor: 0xc7cdd4,
    lightGrid: true,
  },

  // Klasik
  {
    id: 'kelir',
    label: 'Kelir Wayang',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #F6E3B4 0%, #D9B46A 75%, #4A321F 75%, #2D1D11 100%)',
    baseColor: 0xecd59e,
    lightGrid: true,
  },
  {
    id: 'sky',
    label: 'Langit Siang',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #5AA9E6 0%, #B8E2FC 68%, #6AA84F 68%, #4F8537 100%)',
    baseColor: 0x88c9f2,
    lightGrid: true,
  },
  {
    id: 'night',
    label: 'Malam',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #161E3A 0%, #2B3969 68%, #1C2738 68%, #121822 100%)',
    baseColor: 0x161f3b,
    lightGrid: false,
  },
  {
    id: 'polos',
    label: 'Polos Bersih',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #F5F7FA 0%, #EDF1F6 74%, #E1E6EE 74%, #D2D9E3 100%)',
    baseColor: 0xf4f6fa,
    lightGrid: true,
  },
  {
    id: 'studio',
    label: 'Studio Gelap',
    category: 'klasik',
    preview: 'linear-gradient(180deg, #1C2029 0%, #121418 100%)',
    baseColor: 0x121418,
    lightGrid: false,
  },
];

export const BACKGROUND_BASE_COLORS: Record<string, number> = Object.fromEntries(
  BACKGROUND_PRESETS.map((p) => [p.id, p.baseColor])
);
BACKGROUND_BASE_COLORS.custom = 0x121418;

export function isLightBackground(preset: BackgroundPresetId): boolean {
  return BACKGROUND_PRESETS.some((p) => p.id === preset && p.lightGrid);
}

const LEFT = -4200;
const WIDTH = 8400;
const TOP = -3000;
const SKY_HEIGHT = 3192;
const FLOOR_Y = 192;
const FLOOR_HEIGHT = 2800;

function drawCloud(g: Graphics, cx: number, cy: number, s = 1, alpha = 0.9): void {
  g.circle(cx, cy, 30 * s).fill({ color: 0xffffff, alpha });
  g.circle(cx - 28 * s, cy + 8 * s, 22 * s).fill({ color: 0xffffff, alpha });
  g.circle(cx + 30 * s, cy + 6 * s, 24 * s).fill({ color: 0xffffff, alpha });
  g.roundRect(cx - 42 * s, cy + 6 * s, 84 * s, 20 * s, 10 * s).fill({ color: 0xffffff, alpha });
}

function drawTree(
  g: Graphics,
  x: number,
  groundY: number,
  scale = 1,
  leafA = 0x4e9442,
  leafB = 0x62ab52,
  trunk = 0x6e4a2d
): void {
  g.rect(x - 10 * scale, groundY - 95 * scale, 20 * scale, 98 * scale).fill(trunk);
  g.circle(x - 32 * scale, groundY - 115 * scale, 38 * scale).fill(leafA);
  g.circle(x + 32 * scale, groundY - 112 * scale, 36 * scale).fill(leafA);
  g.circle(x, groundY - 148 * scale, 48 * scale).fill(leafB);
  g.circle(x - 14 * scale, groundY - 122 * scale, 32 * scale).fill(leafB);
}

function drawPalm(g: Graphics, x: number, groundY: number, dir = 1, scale = 1): void {
  g.moveTo(x - 9 * scale, groundY)
    .quadraticCurveTo(x + 18 * dir * scale, groundY - 140 * scale, x + 52 * dir * scale, groundY - 255 * scale)
    .lineTo(x + 38 * dir * scale, groundY - 255 * scale)
    .quadraticCurveTo(x + 4 * dir * scale, groundY - 140 * scale, x + 10 * scale, groundY)
    .closePath()
    .fill(0x8a623c);
  const topX = x + 45 * dir * scale;
  const topY = groundY - 252 * scale;
  const fronds: Array<[number, number]> = [
    [-85, 16],
    [-65, -36],
    [-10, -58],
    [60, -40],
    [92, 10],
    [68, 45],
    [-55, 50],
  ];
  for (const [fx, fy] of fronds) {
    g.moveTo(topX, topY)
      .quadraticCurveTo(topX + fx * 0.55 * scale, topY + (fy - 22) * scale, topX + fx * scale, topY + fy * scale)
      .quadraticCurveTo(topX + fx * 0.45 * scale, topY + (fy + 12) * scale, topX, topY)
      .fill(fy < 0 ? 0x5aa343 : 0x438732);
  }
  g.circle(topX - 8 * scale, topY + 12 * scale, 8 * scale).fill(0x5d4126);
  g.circle(topX + 8 * scale, topY + 14 * scale, 8 * scale).fill(0x5d4126);
}

function drawPottedPlant(g: Graphics, x: number, groundY: number, scale = 1): void {
  g.poly([
    x - 16 * scale, groundY - 34 * scale,
    x + 16 * scale, groundY - 34 * scale,
    x + 12 * scale, groundY,
    x - 12 * scale, groundY,
  ]).fill(0xb96844);
  g.rect(x - 19 * scale, groundY - 40 * scale, 38 * scale, 8 * scale).fill(0xcf7852);
  g.ellipse(x - 14 * scale, groundY - 58 * scale, 12 * scale, 22 * scale).fill(0x4c9442);
  g.ellipse(x + 14 * scale, groundY - 56 * scale, 12 * scale, 20 * scale).fill(0x3f8236);
  g.ellipse(x, groundY - 72 * scale, 13 * scale, 28 * scale).fill(0x5ca84f);
}

function drawWindow(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  glassColor = 0xaedbf7,
  frameColor = 0xf7f2e8,
  curtainColor?: number
): void {
  g.roundRect(x, y, w, h, 5).fill(glassColor).stroke({ color: frameColor, width: 8 });
  g.moveTo(x + w / 2, y).lineTo(x + w / 2, y + h).moveTo(x, y + h / 2).lineTo(x + w, y + h / 2).stroke({ color: frameColor, width: 5 });
  if (curtainColor !== undefined) {
    g.roundRect(x - 20, y - 6, 36, h + 28, 6).fill(curtainColor);
    g.roundRect(x + w - 16, y - 6, 36, h + 28, 6).fill(curtainColor);
    g.rect(x - 28, y - 12, w + 56, 7).fill(0x7c573a);
  }
}

function drawFence(g: Graphics, startX: number, endX: number, groundY: number, color = 0xf5efe6): void {
  const h = 68;
  g.rect(startX, groundY - h + 16, endX - startX, 8).fill(color);
  g.rect(startX, groundY - 22, endX - startX, 8).fill(color);
  for (let x = startX; x <= endX; x += 28) {
    g.poly([
      x, groundY - h,
      x + 9, groundY - h - 10,
      x + 18, groundY - h,
      x + 18, groundY,
      x, groundY,
    ]).fill(color);
  }
}

function drawWoodFloor(g: Graphics, floorY = FLOOR_Y, main = 0x8a5e3c, line = 0x6e472c, trim = 0xefe8dc): void {
  g.rect(LEFT, floorY - 20, WIDTH, 18).fill(trim);
  g.rect(LEFT, floorY - 2, WIDTH, FLOOR_HEIGHT).fill(main);
  for (let fy = floorY + 28; fy < floorY + 520; fy += 34) {
    g.moveTo(LEFT, fy).lineTo(LEFT + WIDTH, fy).stroke({ color: line, width: 2 });
  }
}

function drawFlag(g: Graphics, poleX: number, groundY: number, poleH = 310): void {
  g.rect(poleX - 18, groundY - 26, 36, 26).fill(0xd0d4da);
  g.rect(poleX - 4, groundY - poleH, 8, poleH - 22).fill(0xe4e8ed);
  g.circle(poleX, groundY - poleH - 3, 7).fill(0xe5a035);
  const fy = groundY - poleH + 10;
  g.rect(poleX + 4, fy, 84, 24).fill(0xd93838);
  g.rect(poleX + 4, fy + 24, 84, 24).fill(0xffffff);
  g.rect(poleX + 4, fy, 84, 48).stroke({ color: 0xb7bdc7, width: 1.5 });
}

export function drawBackgroundScene(g: Graphics, preset: BackgroundPresetId): void {
  switch (preset) {
    case 'kelir': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0xecd59e);
      g.circle(0, -60, 560).fill({ color: 0xfdf2cf, alpha: 0.65 });
      g.circle(0, -60, 320).fill({ color: 0xffffff, alpha: 0.36 });
      g.circle(-1100, -60, 420).fill({ color: 0xf8e7b8, alpha: 0.35 });
      g.circle(1100, -60, 420).fill({ color: 0xf8e7b8, alpha: 0.35 });
      g.rect(LEFT, FLOOR_Y - 8, WIDTH, FLOOR_HEIGHT).fill(0x4b311e);
      g.rect(LEFT, FLOOR_Y - 8, WIDTH, 10).fill(0x6e472b);
      g.rect(LEFT, FLOOR_Y + 26, WIDTH, FLOOR_HEIGHT).fill(0x362114);
      break;
    }

    case 'sky': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x88c9f2);
      g.rect(LEFT, -180, WIDTH, 380).fill(0xc4e8fd);
      g.circle(340, -240, 52).fill({ color: 0xfff3b0, alpha: 0.92 });
      drawCloud(g, -1350, -230, 1.1);
      drawCloud(g, -780, -250, 0.95);
      drawCloud(g, -360, -220, 1.15);
      drawCloud(g, 120, -270, 0.9);
      drawCloud(g, 620, -200, 1.05);
      drawCloud(g, 1180, -240, 1.1);
      drawCloud(g, 1620, -210, 0.9);
      g.ellipse(-1550, FLOOR_Y + 14, 620, 110).fill(0x6eb056);
      g.ellipse(-1100, FLOOR_Y + 16, 680, 110).fill(0x5fa148);
      g.ellipse(-420, FLOOR_Y + 6, 620, 120).fill(0x6eb056);
      g.ellipse(380, FLOOR_Y + 12, 720, 138).fill(0x5fa148);
      g.ellipse(1150, FLOOR_Y + 14, 700, 118).fill(0x6eb056);
      g.ellipse(1680, FLOOR_Y + 12, 640, 112).fill(0x5fa148);
      drawTree(g, -1180, FLOOR_Y + 2, 0.95);
      drawTree(g, 1220, FLOOR_Y + 2, 0.9);
      g.rect(LEFT, FLOOR_Y - 6, WIDTH, FLOOR_HEIGHT).fill(0x4c8a38);
      break;
    }

    case 'room': {
      // Kamar Tidur
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xd9cfbe);
      g.rect(LEFT, -360, WIDTH, 18).fill(0xc7b9a2);
      drawWindow(g, -330, -260, 160, 175, 0xaedbf7, 0xf7f2e8, 0x8ea7bf);
      // Tempat tidur di sisi kanan belakang
      g.roundRect(140, FLOOR_Y - 95, 250, 95, 8).fill(0x6d4a32);
      g.roundRect(150, FLOOR_Y - 64, 230, 52, 6).fill(0xf7f3ec);
      g.roundRect(225, FLOOR_Y - 64, 155, 52, 6).fill(0x5a8cb5);
      g.roundRect(160, FLOOR_Y - 82, 60, 22, 8).fill(0xeef2f7);
      // Bingkai lukisan kecil
      g.roundRect(-70, -220, 130, 88, 4).fill(0xc6dcf0).stroke({ color: 0x7c573a, width: 7 });
      g.ellipse(-10, -148, 48, 22).fill(0x6ea65e);
      drawWoodFloor(g, FLOOR_Y, 0x8a5e3c, 0x6e472c, 0xefe8dc);
      break;
    }

    case 'depan_rumah': {
      // Langit & awan
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x74c0f5);
      g.rect(LEFT, -160, WIDTH, 360).fill(0xbfe7ff);
      g.circle(380, -250, 44).fill({ color: 0xfff3b0, alpha: 0.94 });
      drawCloud(g, -1350, -230, 1.0);
      drawCloud(g, -820, -255, 0.95);
      drawCloud(g, -330, -240, 1.05);
      drawCloud(g, 130, -265, 0.85);
      drawCloud(g, 650, -210, 1);
      drawCloud(g, 1220, -245, 1.05);

      // Rumah tetangga jauh di zona kiri & kanan (panoramic approach)
      for (const nx of [-1180, 1080]) {
        g.rect(nx - 170, -60, 340, 226).fill(0xe6dcc8).stroke({ color: 0xcabfa8, width: 2 });
        g.poly([nx - 200, -56, nx - 110, -152, nx + 110, -152, nx + 200, -56]).fill(0xb85a44);
        drawWindow(g, nx - 115, 6, 82, 76, 0x9cd1f2, 0xfaf6ee);
        g.roundRect(nx + 35, 18, 70, 148, 4).fill(0x7a4e2d);
      }

      // Pagar & pohon sepanjang halaman luas (-1700 s.d. +1700)
      drawTree(g, -1520, FLOOR_Y - 26, 1.05, 0x458b3d, 0x5ba34f);
      drawTree(g, -830, FLOOR_Y - 28, 0.98, 0x458b3d, 0x5ba34f);
      drawTree(g, -430, FLOOR_Y - 30, 1.05, 0x458b3d, 0x5ba34f);
      drawTree(g, 430, FLOOR_Y - 30, 0.95, 0x458b3d, 0x5ba34f);
      drawTree(g, 790, FLOOR_Y - 28, 1.08, 0x458b3d, 0x5ba34f);
      drawTree(g, 1480, FLOOR_Y - 26, 1.0, 0x458b3d, 0x5ba34f);
      drawFence(g, -1720, -310, FLOOR_Y - 26);
      drawFence(g, 310, 1720, FLOOR_Y - 26);

      // Rumah utama di tengah
      g.rect(-290, -120, 580, 286).fill(0xf2e4c8).stroke({ color: 0xd5c19e, width: 3 });
      // Teras kecil & tiang
      g.rect(-105, 136, 210, 34).fill(0xcfc6b5);
      g.rect(-290, 146, 580, 22).fill(0xbdb3a1);
      // Atap genteng segitiga / limas
      g.poly([-340, -114, -190, -250, 190, -250, 340, -114]).fill(0xc7513b);
      g.poly([-340, -114, -190, -250, 0, -250, -40, -114]).fill(0xd95e45);
      g.rect(-340, -118, 680, 14).fill(0x9a3d2d);
      // Pintu kayu
      g.roundRect(-50, -20, 100, 158, 6).fill(0x7c4e2d).stroke({ color: 0x52321b, width: 5 });
      g.circle(32, 62, 6).fill(0xe5a035);
      // Jendela kiri & kanan
      drawWindow(g, -230, -30, 115, 108, 0x9cd1f2, 0xfaf6ee);
      drawWindow(g, 115, -30, 115, 108, 0x9cd1f2, 0xfaf6ee);
      // Kanopi teras
      g.poly([-125, -44, 125, -44, 145, -18, -145, -18]).fill(0xc7513b);
      // Pot bunga depan
      drawPottedPlant(g, -110, 166, 0.9);
      drawPottedPlant(g, 110, 166, 0.9);

      // Halaman rumput & jalan setapak
      g.rect(LEFT, FLOOR_Y - 26, WIDTH, FLOOR_HEIGHT).fill(0x63a349);
      g.poly([-70, 166, 70, 166, 150, FLOOR_Y + 260, -150, FLOOR_Y + 260]).fill(0xcfc4ae);
      g.rect(LEFT, FLOOR_Y + 90, WIDTH, FLOOR_HEIGHT).fill(0x4f883a);
      g.poly([-98, FLOOR_Y + 90, 98, FLOOR_Y + 90, 150, FLOOR_Y + 260, -150, FLOOR_Y + 260]).fill(0xb9ad95);
      break;
    }

    case 'dalam_rumah': {
      // Dinding ruang dalam hangat
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xece0ca);
      g.rect(LEFT, -360, WIDTH, 16).fill(0xd6c6a8);
      // Panel dinding bawah (wainscoting)
      g.rect(LEFT, 48, WIDTH, 126).fill(0xdfcfb2);
      g.rect(LEFT, 44, WIDTH, 8).fill(0xcab693);
      // Lengkungan pintu lorong
      g.roundRect(-90, -82, 180, 260, 18).fill(0xd2c0a1).stroke({ color: 0xf7f2e8, width: 10 });
      g.rect(-62, -46, 124, 224).fill(0xbfa987);
      // Jendela kanan
      drawWindow(g, 200, -190, 150, 160, 0xafe0fa, 0xf7f2e8, 0xb88b68);
      // Lukisan kiri
      g.roundRect(-340, -165, 130, 92, 4).fill(0xe8d9be).stroke({ color: 0x7c573a, width: 8 });
      g.circle(-275, -120, 22).fill(0xe5a035);
      g.ellipse(-275, -90, 48, 18).fill(0x6c9c59);
      // Lampu gantung
      g.rect(-2, -360, 4, 140).fill(0x4b4f58);
      g.poly([-42, -196, 42, -196, 26, -226, -26, -226]).fill(0xe5a035);
      g.circle(0, -194, 11).fill({ color: 0xfff5c0, alpha: 0.95 });
      // Tanaman hias
      drawPottedPlant(g, -155, FLOOR_Y - 10, 1.15);
      drawWoodFloor(g, FLOOR_Y, 0x946542, 0x734b2f, 0xf5efe3);
      break;
    }

    case 'ruang_tamu': {
      // Dinding ruang tamu
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xefe5d3);
      g.rect(LEFT, -360, WIDTH, 14).fill(0xd8cbb2);
      // Jendela besar berkorden
      drawWindow(g, -350, -210, 200, 185, 0xaee0fb, 0xffffff, 0xc79263);
      // Pigura foto di atas sofa
      g.roundRect(-55, -215, 110, 76, 4).fill(0xdde8f2).stroke({ color: 0x6f4d34, width: 7 });
      g.roundRect(75, -205, 86, 66, 4).fill(0xf3dfd1).stroke({ color: 0x6f4d34, width: 6 });
      // Sofa biru empuk
      g.roundRect(-120, 16, 330, 96, 16).fill(0x457396);
      g.roundRect(-142, 54, 34, 108, 12).fill(0x3a6484);
      g.roundRect(198, 54, 34, 108, 12).fill(0x3a6484);
      g.roundRect(-114, 86, 318, 56, 10).fill(0x558ab2);
      g.rect(-114, 140, 318, 22).fill(0x365b78);
      // Bantal sofa
      g.roundRect(-92, 50, 48, 44, 10).fill(0xe5a035);
      g.roundRect(136, 52, 46, 42, 10).fill(0xe07a5f);
      // Lampu lantai
      g.rect(318, -140, 6, 305).fill(0x5b4636);
      g.ellipse(321, 168, 28, 7).fill(0x4b382a);
      g.poly([286, -135, 356, -135, 340, -195, 302, -195]).fill(0xf7d794);
      // Meja kopi depan
      g.rect(-55, 140, 190, 14).fill(0x7c5335);
      g.rect(-40, 154, 12, 34).fill(0x5d3c25);
      g.rect(108, 154, 12, 34).fill(0x5d3c25);
      // Lantai kayu + karpet
      drawWoodFloor(g, FLOOR_Y, 0x9a6c48, 0x7a5234, 0xf7f2e8);
      g.ellipse(45, FLOOR_Y + 46, 320, 38).fill(0xd9c2a3).stroke({ color: 0xc2a27c, width: 4 });
      break;
    }

    case 'dapur': {
      // Dinding dapur & keramik
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xf5efe3);
      g.rect(LEFT, -85, WIDTH, 145).fill(0xcfe1df);
      for (let tx = -1200; tx < 1200; tx += 48) {
        g.moveTo(tx, -85).lineTo(tx, 60).stroke({ color: 0xb7cecb, width: 1.5 });
      }
      for (let ty = -85; ty <= 60; ty += 36) {
        g.moveTo(LEFT, ty).lineTo(LEFT + WIDTH, ty).stroke({ color: 0xb7cecb, width: 1.5 });
      }
      // Lemari gantung atas
      g.roundRect(-410, -235, 220, 118, 6).fill(0xc8a376).stroke({ color: 0x96724b, width: 4 });
      g.moveTo(-300, -235).lineTo(-300, -117).stroke({ color: 0x96724b, width: 4 });
      g.roundRect(190, -235, 220, 118, 6).fill(0xc8a376).stroke({ color: 0x96724b, width: 4 });
      g.moveTo(300, -235).lineTo(300, -117).stroke({ color: 0x96724b, width: 4 });
      // Jendela tengah
      drawWindow(g, -90, -225, 180, 132, 0xaee0fb, 0xffffff);
      // Meja dapur & kabinet bawah
      g.rect(-460, 56, 920, 134).fill(0xd9b98b).stroke({ color: 0x9e784f, width: 3 });
      g.rect(-472, 46, 944, 18).fill(0xebe5da);
      // Kompor & panci
      g.rect(-60, 34, 120, 14).fill(0x3a404a);
      g.roundRect(-42, -2, 46, 36, 6).fill(0xc24f42);
      g.rect(18, 6, 34, 28).fill(0x8892a0);
      // Pintu lemari bawah
      for (let cx = -430; cx <= 310; cx += 148) {
        g.roundRect(cx, 74, 128, 96, 4).stroke({ color: 0xa68055, width: 3 });
      }
      // Lantai keramik kotak-kotak lembut
      g.rect(LEFT, FLOOR_Y - 6, WIDTH, FLOOR_HEIGHT).fill(0xe6ddd0);
      for (let gx = -2000; gx < 2000; gx += 96) {
        g.rect(gx, FLOOR_Y - 6, 48, 42).fill(0xd4c9b8);
        g.rect(gx + 48, FLOOR_Y + 36, 48, 42).fill(0xd4c9b8);
        g.rect(gx, FLOOR_Y + 78, 48, 42).fill(0xd4c9b8);
      }
      break;
    }

    case 'kantor': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xdce6ee);
      // Jendela besar kota
      g.rect(-360, -250, 420, 290).fill(0x9acbed).stroke({ color: 0x4f5b6a, width: 10 });
      // Gedung siluet luar
      g.rect(-330, -90, 62, 130).fill(0x7ca6c9);
      g.rect(-255, -150, 74, 190).fill(0x6994b8);
      g.rect(-168, -60, 56, 100).fill(0x84add0);
      g.rect(-102, -135, 70, 175).fill(0x5e88ac);
      g.rect(-16, -98, 62, 138).fill(0x79a2c4);
      // Palang jendela
      g.moveTo(-150, -250).lineTo(-150, 40).stroke({ color: 0x4f5b6a, width: 6 });
      // Rak buku kanan
      g.roundRect(145, -210, 225, 378, 4).fill(0x876346).stroke({ color: 0x5d422d, width: 6 });
      const bookColors = [0x4a90d9, 0xe5a035, 0xc75446, 0x5fa16d, 0x7b6ea8];
      for (let row = 0; row < 4; row++) {
        const sy = -152 + row * 82;
        g.rect(152, sy, 211, 8).fill(0x5d422d);
        for (let b = 0; b < 7; b++) {
          const bh = 38 + ((row * 13 + b * 7) % 18);
          g.rect(164 + b * 27, sy - bh, 20, bh).fill(bookColors[(row + b) % bookColors.length]);
        }
      }
      // Meja kerja + monitor
      g.rect(-310, 76, 330, 14).fill(0xb9936a);
      g.rect(-294, 90, 14, 100).fill(0x545d69);
      g.rect(-2, 90, 14, 100).fill(0x545d69);
      g.roundRect(-200, -14, 118, 74, 5).fill(0x2a313b).stroke({ color: 0x161a20, width: 4 });
      g.rect(-150, 60, 18, 16).fill(0x414a56);
      drawPottedPlant(g, 82, FLOOR_Y - 4, 0.95);
      drawWoodFloor(g, FLOOR_Y, 0x7a5c43, 0x5e4430, 0xc8d2dc);
      break;
    }

    case 'pinggir_jalan': {
      // Langit & awan
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6bb7ee);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xbee5ff);
      drawCloud(g, -1350, -240, 1.05);
      drawCloud(g, -820, -215, 0.9);
      drawCloud(g, -300, -230, 1.1);
      drawCloud(g, 220, -255, 0.95);
      drawCloud(g, 690, -210, 1.0);
      drawCloud(g, 1280, -235, 1.05);

      // Bangunan ruko sepanjang jalan (-1650 s.d. +1650)
      const shops: Array<[number, number, number, number]> = [
        [-1640, 210, 240, 0xdce4ed],
        [-1415, 220, 280, 0xf0dec4],
        [-1180, 200, 250, 0xd5e3da],
        [-965, 225, 290, 0xe8d5bc],
        [-725, 200, 235, 0xdbe2eb],
        [-640, 210, 250, 0xe8d5bc],
        [-420, 185, 290, 0xd8e2ea],
        [-225, 215, 235, 0xf2dfc2],
        [0, 195, 275, 0xcfdcd6],
        [205, 225, 240, 0xe6d4d0],
        [440, 190, 285, 0xdfe4ee],
        [645, 220, 255, 0xf0dfc6],
        [880, 205, 280, 0xd5e0e8],
        [1100, 230, 245, 0xe6d8cc],
        [1345, 210, 270, 0xd7e3dc],
      ];
      for (const [sx, sw, sh, color] of shops) {
        g.rect(sx, 118 - sh, sw, sh).fill(color).stroke({ color: 0xadb2ba, width: 2 });
        for (let wy = 118 - sh + 34; wy < 65; wy += 52) {
          for (let wx = sx + 22; wx < sx + sw - 38; wx += 52) {
            g.rect(wx, wy, 30, 32).fill(0x88b8d9);
          }
        }
      }
      // Pohon tepi & tiang lampu jalan panjang
      for (const tx of [-1480, -1040, -680, -330, 330, 720, 1160, 1520]) {
        drawTree(g, tx, 128, 0.94);
      }
      for (const lx of [-1320, -900, -540, -180, 195, 560, 940, 1320]) {
        g.rect(lx - 4, -140, 8, 270).fill(0x4b535e);
        g.rect(lx - 4, -140, 42, 7).fill(0x4b535e);
        g.ellipse(lx + 32, -130, 14, 7).fill(0xfdf2b6);
      }
      // Trotoar (tempat karakter berdiri)
      g.rect(LEFT, 120, WIDTH, 90).fill(0xc9c3b8);
      for (let bx = -2000; bx < 2000; bx += 84) {
        g.moveTo(bx, 120).lineTo(bx, 210).stroke({ color: 0xa69f93, width: 2 });
      }
      // Kereb hitam-putih
      for (let kx = -2000; kx < 2000; kx += 76) {
        g.rect(kx, 204, 38, 16).fill(0x2a2d33);
        g.rect(kx + 38, 204, 38, 16).fill(0xf2f0eb);
      }
      // Jalan aspal + marka putus-putus
      g.rect(LEFT, 220, WIDTH, FLOOR_HEIGHT).fill(0x424750);
      for (let rx = -2000; rx < 2000; rx += 140) {
        g.rect(rx, 290, 74, 12).fill(0xf5e8a4);
      }
      break;
    }

    case 'pasar': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x87caf6);
      g.rect(LEFT, -120, WIDTH, 320).fill(0xd9effc);
      drawCloud(g, -1100, -240, 1.0);
      drawCloud(g, -260, -250, 0.9);
      drawCloud(g, 290, -230, 1.0);
      drawCloud(g, 1120, -245, 0.95);
      // Bendera hias segitiga membentang panjang
      g.moveTo(-1500, -170).quadraticCurveTo(0, -110, 1500, -170).stroke({ color: 0x5d534a, width: 3 });
      const bunting = [0xd65345, 0xf2b544, 0x3f9b82, 0x4a90d9];
      for (let i = 0; i < 36; i++) {
        const bx = -1350 + i * 75;
        const by = -164 + Math.sin((i / 35) * Math.PI) * 26;
        g.poly([bx, by, bx + 28, by, bx + 14, by + 30]).fill(bunting[i % bunting.length]);
      }
      // Kios pasar warna-warni di seluruh jalur pasar (-1400 s.d. +1400)
      const stalls: Array<[number, number, number]> = [
        [-1320, 235, 0x4a90d9],
        [-1010, 245, 0xf2b544],
        [-700, 230, 0x3f9b82],
        [-410, 240, 0xd65345],
        [-130, 260, 0xf2b544],
        [170, 245, 0x3f9b82],
        [465, 240, 0xd65345],
        [755, 250, 0x4a90d9],
        [1055, 240, 0xf2b544],
      ];
      for (const [sx, sw, awning] of stalls) {
        // Tiang & dinding kios
        g.rect(sx + 12, -20, 12, 200).fill(0x7c5433);
        g.rect(sx + sw - 24, -20, 12, 200).fill(0x7c5433);
        g.rect(sx + 16, 48, sw - 32, 130).fill(0xe7d6be);
        // Meja dagangan & buah
        g.rect(sx + 4, 102, sw - 8, 76).fill(0xa3744b).stroke({ color: 0x704d2e, width: 3 });
        for (let fx = sx + 26; fx < sx + sw - 32; fx += 34) {
          g.circle(fx, 96, 11).fill(fx % 2 === 0 ? 0xe0583c : 0xf2a93b);
          g.circle(fx + 12, 92, 9).fill(0x63a84a);
        }
        // Kanopi garis-garis
        for (let ax = 0; ax < sw; ax += 32) {
          g.rect(sx + ax, -54, Math.min(32, sw - ax), 44).fill((ax / 32) % 2 === 0 ? awning : 0xfbf7f0);
        }
      }
      // Lantai paving pasar
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0xb9a892);
      for (let py = FLOOR_Y - 12; py < FLOOR_Y + 300; py += 36) {
        g.moveTo(LEFT, py).lineTo(LEFT + WIDTH, py).stroke({ color: 0x998974, width: 2 });
      }
      break;
    }

    case 'warung': {
      // Langit senja hangat
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x2d3561);
      g.rect(LEFT, -110, WIDTH, 310).fill(0x6a4e77);
      g.rect(LEFT, 30, WIDTH, 165).fill(0xbe6d58);
      g.circle(-280, -210, 26).fill(0xfae8a2);
      // Siluet pepohonan & kios jalanan di sisi kiri dan kanan warung
      drawTree(g, -1120, 190, 1.05, 0x293b37, 0x354d47, 0x3d2a1e);
      drawTree(g, -540, 190, 0.96, 0x293b37, 0x354d47, 0x3d2a1e);
      drawTree(g, 560, 190, 1.0, 0x293b37, 0x354d47, 0x3d2a1e);
      drawTree(g, 1180, 190, 1.08, 0x293b37, 0x354d47, 0x3d2a1e);
      for (const lx of [-1300, -760, 740, 1320]) {
        g.rect(lx - 4, -140, 8, 330).fill(0x3a3d47);
        g.circle(lx, -140, 12).fill(0xffeaa0);
        g.circle(lx, -140, 34).fill({ color: 0xffd166, alpha: 0.16 });
      }
      // Kios tetangga jauh agar jalanan terasa panjang
      g.rect(-1040, 20, 240, 170).fill(0x4a3b47);
      g.rect(820, 10, 260, 180).fill(0x4a3b47);
      // Warung utama
      g.rect(-295, -52, 590, 240).fill(0x8c5835).stroke({ color: 0x5c371f, width: 4 });
      g.rect(-275, -18, 550, 128).fill(0xf2d29b);
      // Menu papan tulis
      g.roundRect(140, 0, 118, 86, 4).fill(0x2a332d).stroke({ color: 0x593822, width: 5 });
      g.rect(156, 18, 72, 6).fill(0xebe6dc);
      g.rect(156, 36, 58, 5).fill(0xebe6dc);
      g.rect(156, 52, 66, 5).fill(0xebe6dc);
      // Kanopi belang
      for (let ax = -325; ax < 325; ax += 44) {
        g.rect(ax, -96, 44, 48).fill(Math.floor((ax + 325) / 44) % 2 === 0 ? 0xe36b3b : 0xfbf4e4);
      }
      // Lampu gantung hangat
      for (const lx of [-180, -20, 140]) {
        g.rect(lx - 1, -48, 2, 24).fill(0x3a2a1e);
        g.circle(lx, -18, 12).fill(0xfff1a6);
        g.circle(lx, -18, 36).fill({ color: 0xffd166, alpha: 0.22 });
      }
      // Meja counter depan & bangku
      g.rect(-305, 108, 610, 16).fill(0xb87b4a);
      g.rect(-295, 124, 590, 66).fill(0x6e4327);
      for (const bx of [-160, -20, 120]) {
        g.rect(bx - 22, 152, 44, 10).fill(0xd96b43);
        g.rect(bx - 16, 162, 6, 30).fill(0x4a2e1a);
        g.rect(bx + 10, 162, 6, 30).fill(0x4a2e1a);
      }
      // Jalan malam depan warung
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0x363230);
      break;
    }

    case 'kelas': {
      // Dinding kelas krem
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xeae3cf);
      // Papan tulis hijau besar
      g.roundRect(-245, -185, 490, 210, 6).fill(0x2b6244).stroke({ color: 0x8b623c, width: 14 });
      g.rect(-245, 22, 490, 12).fill(0x6e4a2d);
      g.rect(-190, -140, 120, 6).fill({ color: 0xffffff, alpha: 0.35 });
      g.rect(-190, -118, 185, 5).fill({ color: 0xffffff, alpha: 0.25 });
      g.rect(-190, -98, 145, 5).fill({ color: 0xffffff, alpha: 0.25 });
      // Jam dinding bulat
      g.circle(0, -238, 28).fill(0xffffff).stroke({ color: 0x5f6875, width: 5 });
      g.moveTo(0, -238).lineTo(0, -254).moveTo(0, -238).lineTo(12, -232).stroke({ color: 0x22262e, width: 3 });
      // Jendela kiri
      drawWindow(g, -430, -175, 130, 185, 0xaee0fb, 0xffffff);
      // Pojok bendera
      drawFlag(g, 330, 186, 290);
      drawWoodFloor(g, FLOOR_Y, 0xa8845b, 0x866541, 0xf2ebdc);
      break;
    }

    case 'halaman_sekolah': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x62b4f0);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xbbe5ff);
      drawCloud(g, -1100, -230, 1.0);
      drawCloud(g, -300, -245, 1.0);
      drawCloud(g, 240, -260, 0.9);
      drawCloud(g, 1050, -225, 1.05);
      // Pagar sekolah panjang & ring basket di sisi kanan
      drawFence(g, -1650, -470, 166, 0xdfe4ea);
      drawFence(g, 470, 1650, 166, 0xdfe4ea);
      g.rect(860, -70, 12, 236).fill(0x4e5661);
      g.roundRect(816, -98, 100, 64, 4).fill(0xffffff).stroke({ color: 0xd94b4b, width: 4 });
      // Gedung sekolah panjang
      g.rect(-460, -86, 920, 232).fill(0xf2e8d5).stroke({ color: 0xd4c7ad, width: 3 });
      g.poly([-490, -86, -420, -162, 420, -162, 490, -86]).fill(0xc94d3d);
      // Pintu utama & jendela berjajar
      g.rect(-44, 42, 88, 104).fill(0x7c5132);
      for (const wx of [-380, -260, -150, 90, 200, 310]) {
        drawWindow(g, wx, -30, 74, 80, 0x9cd2f5, 0xffffff);
      }
      // Tiang bendera Merah Putih
      drawFlag(g, -18, 174, 340);
      // Pohon tepi halaman luas
      for (const tx of [-1380, -820, -410, 410, 1180, 1520]) {
        drawTree(g, tx, 168, 0.98);
      }
      // Lapangan paving
      g.rect(LEFT, 146, WIDTH, FLOOR_HEIGHT).fill(0xbfc5cc);
      for (let gx = -2000; gx < 2000; gx += 120) {
        g.moveTo(gx, 146).lineTo(gx, 460).stroke({ color: 0xa2a9b2, width: 2 });
      }
      g.rect(LEFT, FLOOR_Y + 90, WIDTH, FLOOR_HEIGHT).fill(0x9aa2ab);
      break;
    }

    case 'taman_kota': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6ac0f2);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xc6ebff);
      g.circle(320, -245, 44).fill({ color: 0xfff3b0, alpha: 0.92 });
      drawCloud(g, -1250, -240, 1.0);
      drawCloud(g, -340, -235, 1.1);
      drawCloud(g, 110, -265, 0.85);
      drawCloud(g, 980, -230, 1.05);
      // Bukit semak lembut sepanjang taman
      g.ellipse(-1220, 168, 560, 108).fill(0x549844);
      g.ellipse(-340, 168, 560, 105).fill(0x5fa84e);
      g.ellipse(380, 170, 580, 110).fill(0x549844);
      g.ellipse(1260, 168, 560, 106).fill(0x5fa84e);
      // Pohon-pohon rindang
      for (const tx of [-1460, -980, -640, -360, 340, 740, 1180, 1520]) {
        drawTree(g, tx, 154, 1.14, 0x458e3b, 0x5da94f);
      }
      // Air mancur taman di tengah belakang
      g.ellipse(0, 148, 110, 26).fill(0xc4c9cf);
      g.ellipse(0, 142, 92, 18).fill(0x5fc2e8);
      g.rect(-14, 90, 28, 52).fill(0xb9c0c7);
      g.ellipse(0, 92, 42, 10).fill(0xc8cfd6);
      g.circle(-18, 72, 14).fill({ color: 0xdff7ff, alpha: 0.72 });
      g.circle(18, 72, 14).fill({ color: 0xdff7ff, alpha: 0.72 });
      g.circle(0, 56, 18).fill({ color: 0xeafbff, alpha: 0.85 });
      // Bangku taman kiri, tengah, kanan
      for (const bx of [-1020, -235, 840]) {
        g.rect(bx, 112, 130, 14).fill(0x8a5b35);
        g.rect(bx, 132, 130, 12).fill(0x754b2b);
        g.rect(bx + 10, 112, 10, 54).fill(0x3a3f47);
        g.rect(bx + 110, 112, 10, 54).fill(0x3a3f47);
      }
      // Lampu taman berjajar
      for (const lx of [-1240, -760, 200, 660, 1280]) {
        g.rect(lx - 4, -12, 8, 174).fill(0x3a404a);
        g.circle(lx, -24, 18).fill(0xfdf2b6);
      }
      // Jalur setapak taman + rumput
      g.rect(LEFT, 150, WIDTH, FLOOR_HEIGHT).fill(0x69b052);
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, 96).fill(0xd6c9b2);
      // Bunga kecil
      for (const [fx, fc] of [
        [-1120, 0xf2798f],
        [-720, 0xf5c84b],
        [-300, 0xf2798f],
        [-272, 0xf5c84b],
        [248, 0xf2798f],
        [285, 0xf5c84b],
        [720, 0xf2798f],
        [1140, 0xf5c84b],
      ] as const) {
        g.circle(fx, FLOOR_Y - 22, 6).fill(fc);
        g.circle(fx + 14, FLOOR_Y - 16, 5).fill(0xffffff);
      }
      break;
    }

    case 'sawah': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x74c2f0);
      g.rect(LEFT, -120, WIDTH, 310).fill(0xfce6b8);
      g.circle(-280, -200, 48).fill({ color: 0xfff3b8, alpha: 0.92 });
      drawCloud(g, -1100, -230, 1.0);
      drawCloud(g, 190, -250, 1.0);
      drawCloud(g, -90, -220, 0.8);
      drawCloud(g, 1180, -240, 1.05);
      // Gunung biru sepanjang cakrawala
      g.poly([-1600, 110, -1120, -155, -640, 110]).fill(0x5b89a6);
      g.poly([-980, 110, -680, -120, -380, 110]).fill(0x4e7a96);
      g.poly([-560, 110, -200, -170, 160, 110]).fill(0x5b89a6);
      g.poly([40, 110, 320, -130, 620, 110]).fill(0x4e7a96);
      g.poly([540, 110, 960, -160, 1380, 110]).fill(0x5b89a6);
      g.poly([1060, 110, 1460, -125, 1860, 110]).fill(0x4e7a96);
      // Terasering sawah hijau bertingkat
      g.ellipse(-1180, 152, 760, 96).fill(0x7dbe4a);
      g.ellipse(-260, 148, 720, 96).fill(0x7dbe4a);
      g.ellipse(260, 166, 760, 102).fill(0x68a83e);
      g.ellipse(1200, 156, 780, 98).fill(0x68a83e);
      g.ellipse(0, 196, 1600, 96).fill(0x539434);
      // Garis pematang sawah panjang
      g.moveTo(-1800, 118).quadraticCurveTo(0, 94, 1800, 128).stroke({ color: 0x99cc62, width: 5 });
      g.moveTo(-1800, 152).quadraticCurveTo(0, 134, 1800, 160).stroke({ color: 0x8bc252, width: 5 });
      // Saung kayu di tengah & kiri jauh
      for (const sx of [-980, 180]) {
        g.rect(sx, 48, 120, 74).fill(0x8c6239);
        g.rect(sx + 12, 66, 96, 46).fill(0x4f351e);
        g.poly([sx - 22, 52, sx + 60, -6, sx + 142, 52]).fill(0xb9914b);
      }
      // Pohon kelapa tersebar
      drawPalm(g, -1280, 142, 1, 0.9);
      drawPalm(g, -740, 146, -1, 0.85);
      drawPalm(g, -350, 142, 1, 0.88);
      drawPalm(g, 370, 146, -1, 0.82);
      drawPalm(g, 960, 142, 1, 0.92);
      drawPalm(g, 1420, 146, -1, 0.84);
      // Pematang tanah tempat karakter berdiri
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0xa67e4e);
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, 14).fill(0x5ea33c);
      break;
    }

    case 'pantai': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x5ebdf2);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xc4ecff);
      g.circle(270, -230, 50).fill({ color: 0xfff3a8, alpha: 0.96 });
      drawCloud(g, -1150, -235, 1.0);
      drawCloud(g, -300, -230, 1.05);
      drawCloud(g, 40, -255, 0.82);
      drawCloud(g, 1080, -220, 1.0);
      // Laut biru + buih ombak sepanjang pantai
      g.rect(LEFT, 58, WIDTH, 130).fill(0x2496c7);
      g.rect(LEFT, 96, WIDTH, 78).fill(0x3baad6);
      g.moveTo(LEFT, 154).quadraticCurveTo(-220, 140, 0, 156).quadraticCurveTo(220, 170, 480, 152).lineTo(LEFT + WIDTH, 154).lineTo(LEFT + WIDTH, 176).lineTo(LEFT, 176).fill({ color: 0xf4fcff, alpha: 0.85 });
      // Perahu layar kecil di cakrawala
      for (const bx of [-920, -110, 760]) {
        g.poly([bx, 82, bx + 64, 82, bx + 52, 96, bx + 12, 96]).fill(0x7c4e2d);
        g.poly([bx + 32, 80, bx + 32, 28, bx + 62, 76]).fill(0xffffff);
      }
      // Pasir pantai keemasan
      g.rect(LEFT, 168, WIDTH, FLOOR_HEIGHT).fill(0xf2d89b);
      g.rect(LEFT, FLOOR_Y + 60, WIDTH, FLOOR_HEIGHT).fill(0xdfbe77);
      // Pohon kelapa miring sepanjang garis pantai
      drawPalm(g, -1350, FLOOR_Y + 2, 1, 1.02);
      drawPalm(g, -780, FLOOR_Y + 2, -1, 0.94);
      drawPalm(g, -330, FLOOR_Y + 2, 1, 1.05);
      drawPalm(g, 690, FLOOR_Y + 2, -1, 1.0);
      drawPalm(g, 1320, FLOOR_Y + 2, 1, 0.96);
      // Payung pantai belang
      for (const ux of [-1020, 230, 1020]) {
        g.rect(ux - 4, 36, 8, 156).fill(0xe4e8ed);
        g.poly([ux - 92, 56, ux, -2, ux + 92, 56]).fill(0xe05843);
        g.poly([ux - 46, 56, ux, -2, ux + 46, 56]).fill(0xffffff);
        g.poly([ux - 16, 56, ux, -2, ux + 16, 56]).fill(0xe05843);
      }
      break;
    }

    case 'hutan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x2d5c3b);
      // Sinar matahari menembus kanopi
      for (const rx of [-1100, -300, 60, 880]) {
        g.poly([rx, -340, rx + 140, -340, rx + 290, 192, rx + 120, 192]).fill({ color: 0xdff5aa, alpha: 0.13 });
      }
      // Batang pohon belakang sepanjang hutan
      for (let tx = -1520; tx <= 1520; tx += 190) {
        g.rect(tx - 16, -340, 32, 540).fill(0x4a3b2a);
      }
      // Kanopi daun berlapis
      for (let cx = -1600; cx <= 1600; cx += 160) {
        g.circle(cx, -250, 130).fill(0x3a7344);
        g.circle(cx + 80, -290, 120).fill(0x4d8c52);
      }
      // Batang pohon besar
      for (const bx of [-1280, -460, 395, 1180]) {
        g.rect(bx, -340, 64, 540).fill(0x5d442b);
      }
      // Semak pakis depan belakang
      for (const sx of [-1120, -680, -260, 0, 260, 740, 1220]) {
        g.ellipse(sx, 170, 175, 56).fill(sx % 2 === 0 ? 0x478a4a : 0x3d7b41);
      }
      // Tanah hutan berlumut + jamur merah kecil
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0x4b6b3a);
      g.rect(LEFT, FLOOR_Y + 34, WIDTH, FLOOR_HEIGHT).fill(0x5c4329);
      for (const mx of [-1040, -620, -240, 210, 680, 1120]) {
        g.rect(mx - 4, FLOOR_Y - 22, 8, 16).fill(0xf3ebd8);
        g.ellipse(mx, FLOOR_Y - 24, 14, 9).fill(0xd94b4b);
        g.circle(mx - 4, FLOOR_Y - 26, 2.2).fill(0xffffff);
        g.circle(mx + 5, FLOOR_Y - 24, 1.8).fill(0xffffff);
      }
      break;
    }

    case 'night': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x161f3b);
      g.circle(0, -40, 620).fill({ color: 0x263561, alpha: 0.55 });
      for (let i = 0; i < 96; i++) {
        const sx = -1900 + ((i * 211 + 41) % 3800);
        const sy = -700 + ((i * 97 + 17) % 720);
        const sr = i % 3 === 0 ? 2.6 : 1.6;
        g.circle(sx, sy, sr).fill({ color: 0xfcf6dc, alpha: 0.8 });
      }
      g.circle(320, -240, 38).fill(0xfae8a2);
      g.circle(332, -248, 33).fill(0x1a2444);
      g.ellipse(-1250, FLOOR_Y + 12, 680, 118).fill(0x141d30);
      g.ellipse(-380, FLOOR_Y + 8, 660, 115).fill(0x1c2840);
      g.ellipse(420, FLOOR_Y + 14, 720, 128).fill(0x141d30);
      g.ellipse(1280, FLOOR_Y + 10, 680, 115).fill(0x1c2840);
      g.rect(LEFT, FLOOR_Y - 4, WIDTH, FLOOR_HEIGHT).fill(0x111827);
      break;
    }

    case 'gunung': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x4b9ae0);
      g.rect(LEFT, -60, WIDTH, 260).fill(0x9ed4f7);
      g.circle(-310, -250, 44).fill(0xfff1b8);
      drawCloud(g, -1080, -210, 1.05);
      drawCloud(g, -120, -220, 1.15);
      drawCloud(g, 260, -180, 1.0);
      drawCloud(g, 1120, -220, 1.1);
      // Pegunungan berlapis membentang panjang
      g.poly([-1620, 160, -1180, -180, -740, 160]).fill(0x426685);
      g.poly([-1245, -115, -1180, -180, -1115, -115]).fill(0xf2f7fc);
      g.poly([-960, 170, -640, -140, -320, 170]).fill(0x527a9a);
      g.poly([-580, 160, -220, -170, 140, 160]).fill(0x527a9a);
      g.poly([-280, -108, -220, -170, -160, -108]).fill(0xebf4fa);
      g.poly([-80, 170, 240, -210, 560, 170]).fill(0x426685);
      g.poly([175, -135, 240, -210, 305, -135]).fill(0xf2f7fc);
      g.poly([480, 165, 920, -185, 1360, 165]).fill(0x527a9a);
      g.poly([855, -115, 920, -185, 985, -115]).fill(0xebf4fa);
      g.poly([1120, 170, 1520, -150, 1900, 170]).fill(0x426685);
      g.poly([-380, 192, -40, -30, 310, 192]).fill(0x5d8d59);
      // Pohon cemara
      for (const tx of [-1380, -1160, -780, -380, -290, 310, 395, 760, 1140, 1420]) {
        g.rect(tx - 6, 128, 12, 66).fill(0x5c3f28);
        g.poly([tx - 38, 134, tx, 40, tx + 38, 134]).fill(0x2e6440);
        g.poly([tx - 30, 96, tx, 12, tx + 30, 96]).fill(0x3a7a4f);
      }
      // Padang rumput & batu puncak
      g.rect(LEFT, FLOOR_Y - 10, WIDTH, FLOOR_HEIGHT).fill(0x68a34f);
      g.rect(LEFT, FLOOR_Y + 46, WIDTH, FLOOR_HEIGHT).fill(0x4f803b);
      for (const rx of [-920, -180, 230, 860]) {
        g.ellipse(rx, FLOOR_Y + 6, 54, 22).fill(0x889199);
      }
      break;
    }

    case 'sungai': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6bc0f2);
      g.rect(LEFT, -40, WIDTH, 230).fill(0xd0eeff);
      drawCloud(g, -1080, -230, 1.0);
      drawCloud(g, -280, -220, 1.0);
      drawCloud(g, 240, -240, 1.15);
      drawCloud(g, 1140, -210, 1.0);
      // Bukit hijau & pohon di seberang
      g.ellipse(-1120, 54, 420, 125).fill(0x5c9648);
      g.ellipse(-280, 48, 360, 125).fill(0x6aa854);
      g.ellipse(300, 56, 380, 130).fill(0x5c9648);
      g.ellipse(1160, 52, 420, 125).fill(0x6aa854);
      for (const tx of [-1320, -820, -350, 330, 820, 1340]) {
        drawTree(g, tx, 92, 0.92);
      }
      // Air sungai biru jernih
      g.rect(LEFT, 72, WIDTH, 118).fill(0x2f94c4);
      g.rect(LEFT, 108, WIDTH, 80).fill(0x40a9d9);
      // Jembatan kayu melengkung di tengah
      g.roundRect(-240, 68, 480, 26, 8).fill(0x8b5a34);
      g.rect(-230, 42, 12, 34).fill(0x6e4425);
      g.rect(218, 42, 12, 34).fill(0x6e4425);
      g.rect(-230, 42, 460, 8).fill(0x7c4e2d);
      // Tepian tanah & rumput tempat berdiri
      g.rect(LEFT, FLOOR_Y - 18, WIDTH, FLOOR_HEIGHT).fill(0x73a84f);
      g.rect(LEFT, FLOOR_Y + 26, WIDTH, FLOOR_HEIGHT).fill(0x9a7b52);
      break;
    }

    case 'kuburan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x16172d);
      g.circle(0, -110, 480).fill({ color: 0x26284a, alpha: 0.6 });
      // Bulan purnama besar pucat
      g.circle(260, -210, 64).fill({ color: 0xe6e8b8, alpha: 0.25 });
      g.circle(260, -210, 48).fill(0xf3f1c7);
      // Pohon tua tanpa daun di kiri, tengah, kanan
      for (const tx of [-1240, -380, 820]) {
        g.rect(tx, -120, 26, 315).fill(0x1f1d24);
        g.poly([tx + 13, -20, tx - 60, -90, tx - 45, -98, tx + 15, -42]).fill(0x1f1d24);
        g.poly([tx + 18, 10, tx + 90, -70, tx + 100, -60, tx + 24, 24]).fill(0x1f1d24);
      }
      // Bukit & pagar besi panjang
      g.ellipse(-1080, 150, 420, 76).fill(0x18241b);
      g.ellipse(-240, 148, 340, 74).fill(0x1e2c22);
      g.ellipse(260, 152, 360, 78).fill(0x18241b);
      g.ellipse(1120, 148, 420, 76).fill(0x1e2c22);
      for (let fx = -1480; fx <= 1480; fx += 56) {
        g.rect(fx, 92, 6, 98).fill(0x282b33);
      }
      g.rect(-1480, 114, 2966, 6).fill(0x282b33);
      // Batu nisan kartun lucu sepanjang area
      for (const nx of [-1240, -940, -640, -240, -90, 120, 280, 620, 980, 1300]) {
        g.roundRect(nx - 22, 126, 44, 62, 18).fill(0x7c828c).stroke({ color: 0x3b4048, width: 2 });
        g.rect(nx - 10, 148, 20, 4).fill(0x4c525c);
      }
      // Tanah kuburan & kabut tipis
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0x1a261d);
      g.ellipse(0, FLOOR_Y - 10, 1100, 28).fill({ color: 0x9aa8a0, alpha: 0.14 });
      break;
    }

    case 'masjid': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6cbdf2);
      g.rect(LEFT, -40, WIDTH, 230).fill(0xd0eeff);
      drawCloud(g, -1100, -220, 1.0);
      drawCloud(g, -300, -220, 1.0);
      drawCloud(g, 290, -200, 1.05);
      drawCloud(g, 1120, -210, 1.0);
      // Pagar halaman & pepohonan kiri kanan masjid
      drawFence(g, -1600, -340, FLOOR_Y - 4, 0xe8e2d5);
      drawFence(g, 340, 1600, FLOOR_Y - 4, 0xe8e2d5);
      drawPalm(g, -1120, FLOOR_Y - 4, 1, 0.92);
      drawPalm(g, -560, FLOOR_Y - 4, 1, 0.95);
      drawPalm(g, 560, FLOOR_Y - 4, -1, 0.95);
      drawPalm(g, 1140, FLOOR_Y - 4, -1, 0.92);
      // Bangunan masjid & kubah hijau zamrud
      g.rect(-280, -40, 560, 232).fill(0xf4efe4).stroke({ color: 0xc9c0ae, width: 2 });
      // Kubah utama
      g.circle(0, -45, 110).fill(0x2b8a5f);
      g.rect(-118, -50, 236, 18).fill(0xd9a73e);
      g.rect(-3, -182, 6, 30).fill(0xd9a73e);
      g.circle(0, -188, 9).fill(0xe8bd58);
      // Menara kiri kanan
      for (const mx of [-315, 275]) {
        g.rect(mx, -150, 40, 342).fill(0xefe9db);
        g.poly([mx - 6, -150, mx + 20, -200, mx + 46, -150]).fill(0x2b8a5f);
        g.roundRect(mx + 11, -110, 18, 34, 9).fill(0x2f6c53);
      }
      // Pintu lengkung utama
      g.roundRect(-64, 42, 128, 150, 64).fill(0x255e45);
      g.roundRect(-50, 56, 100, 136, 50).fill(0x1b4734);
      // Jendela samping
      for (const jx of [-210, 146]) {
        g.roundRect(jx, 60, 64, 92, 32).fill(0x419675);
      }
      // Halaman keramik bersih
      g.rect(LEFT, FLOOR_Y - 4, WIDTH, FLOOR_HEIGHT).fill(0xcbd2cf);
      g.rect(LEFT, FLOOR_Y + 42, WIDTH, FLOOR_HEIGHT).fill(0xaab3b0);
      break;
    }

    case 'kafe': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x3a2c24);
      // Dinding kayu hangat & papan menu
      g.rect(LEFT, -80, WIDTH, 275).fill(0x6e5039);
      g.rect(-360, -220, 220, 140).fill(0x222624).stroke({ color: 0xb5875a, width: 6 });
      g.rect(-330, -188, 120, 6).fill(0xf0e8d5);
      g.rect(-330, -162, 150, 6).fill(0xd9c29a);
      g.rect(-330, -136, 100, 6).fill(0xf0e8d5);
      // Jendela besar ke jalan sore
      g.rect(80, -210, 280, 180).fill(0xe9c496).stroke({ color: 0x453123, width: 10 });
      g.rect(216, -210, 8, 180).fill(0x453123);
      // Lampu gantung hangat
      for (const lx of [-180, 20, 220]) {
        g.rect(lx - 2, -320, 4, 90).fill(0x1f1915);
        g.circle(lx, -220, 22).fill({ color: 0xffcf70, alpha: 0.28 });
        g.poly([lx - 24, -220, lx + 24, -220, lx + 12, -238, lx - 12, -238]).fill(0x26201c);
      }
      // Meja kasir / bar kopi
      g.rect(-420, 92, 840, 102).fill(0x8c603a).stroke({ color: 0x523620, width: 4 });
      g.rect(-420, 82, 840, 14).fill(0xc99c6b);
      // Lantai kayu gelap
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0x473326);
      g.rect(LEFT, FLOOR_Y + 48, WIDTH, FLOOR_HEIGHT).fill(0x33241b);
      break;
    }

    case 'angkringan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x12172e);
      for (let i = 0; i < 64; i++) {
        g.circle(-1800 + ((i * 217) % 3600), -420 + ((i * 73) % 300), i % 3 === 0 ? 2.4 : 1.5).fill({ color: 0xfcf6dc, alpha: 0.72 });
      }
      // Siluet ruko belakang membentang sepanjang jalan malam
      for (const [rx, rw, rh] of [
        [-1420, 250, 240],
        [-1060, 230, 220],
        [-520, 240, 232],
        [280, 260, 262],
        [720, 240, 235],
        [1140, 250, 250],
      ] as const) {
        g.rect(rx, 192 - rh, rw, rh).fill(0x1b2038);
      }
      for (const lx of [-1260, -740, 620, 1180]) {
        g.rect(lx - 3, -120, 6, 310).fill(0x2d3247);
        g.circle(lx, -120, 10).fill(0xffe082);
        g.circle(lx, -120, 28).fill({ color: 0xffd166, alpha: 0.16 });
      }
      // Tenda terpal oranye angkringan + cahaya hangat
      g.circle(0, 20, 320).fill({ color: 0xffb347, alpha: 0.16 });
      g.poly([-340, -10, 340, -10, 380, -90, -380, -90]).fill(0xd96e2b);
      g.rect(-320, -10, 12, 202).fill(0x6e4a2e);
      g.rect(308, -10, 12, 202).fill(0x6e4a2e);
      // Lampu bohlam gantung
      g.rect(-2, -10, 4, 42).fill(0x222);
      g.circle(0, 38, 18).fill({ color: 0xffe082, alpha: 0.45 });
      g.circle(0, 38, 8).fill(0xfff5cc);
      // Gerobak kayu angkringan sederhana
      g.rect(-190, 96, 380, 96).fill(0x7d4e2a).stroke({ color: 0x4f3018, width: 3 });
      g.rect(-198, 86, 396, 12).fill(0xaa7444);
      // Aspal malam
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0x2b2c32);
      g.rect(LEFT, FLOOR_Y + 46, WIDTH, FLOOR_HEIGHT).fill(0x1d1e22);
      break;
    }

    case 'rumah_sakit': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xecf4f7);
      // Garis dinding bawah hijau toska bersih
      g.rect(LEFT, 54, WIDTH, 140).fill(0x88babc);
      g.rect(LEFT, 46, WIDTH, 10).fill(0x6ca1a4);
      // Pintu ganda & palang merah medis
      g.rect(-110, -24, 220, 216).fill(0xdce8eb).stroke({ color: 0x9fb8bd, width: 6 });
      g.rect(-3, -24, 6, 216).fill(0x9fb8bd);
      g.circle(0, -110, 36).fill(0xffffff).stroke({ color: 0xd94b4b, width: 4 });
      g.rect(-8, -130, 16, 40).fill(0xd94b4b);
      g.rect(-20, -118, 40, 16).fill(0xd94b4b);
      // Jendela besar terang kiri & papan info kanan
      g.rect(-390, -120, 190, 130).fill(0xb9e3f5).stroke({ color: 0xffffff, width: 8 });
      g.rect(200, -110, 180, 110).fill(0xf7fafb).stroke({ color: 0x6ca1a4, width: 4 });
      // Lantai keramik mengilap
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0xe4ebed);
      g.rect(LEFT, FLOOR_Y + 50, WIDTH, FLOOR_HEIGHT).fill(0xcad5d9);
      break;
    }

    case 'kantor_polisi': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xd8dfe8);
      g.rect(LEFT, 46, WIDTH, 148).fill(0x415670);
      // Papan nama & lambang perisai
      g.roundRect(-190, -195, 380, 62, 8).fill(0x28384c).stroke({ color: 0xe5a035, width: 4 });
      g.poly([0, -184, 18, -172, 14, -148, 0, -142, -14, -148, -18, -172]).fill(0xe5a035);
      // Pintu & kaca berteralis
      g.rect(-340, -100, 160, 110).fill(0x9fc2e0).stroke({ color: 0x28384c, width: 6 });
      for (let gx = -320; gx <= -200; gx += 30) {
        g.rect(gx, -100, 4, 110).fill(0x28384c);
      }
      g.rect(180, -100, 170, 110).fill(0xf1e8cf).stroke({ color: 0x8b6e4e, width: 6 });
      // Lantai kantor abu rapi
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0xa2abb5);
      g.rect(LEFT, FLOOR_Y + 46, WIDTH, FLOOR_HEIGHT).fill(0x828b96);
      break;
    }

    case 'stasiun': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6bb5ec);
      g.rect(LEFT, -30, WIDTH, 222).fill(0xcde8ff);
      drawCloud(g, -280, -210, 1.0);
      // Atap peron melengkung
      g.rect(LEFT, -140, WIDTH, 26).fill(0x3a4a5e);
      g.rect(LEFT, -116, WIDTH, 14).fill(0xd99b3d);
      for (const px of [-360, 0, 360]) {
        g.rect(px - 10, -116, 20, 308).fill(0x566475);
      }
      // Siluet gerbong kereta di belakang
      g.roundRect(-300, 10, 600, 140, 14).fill(0xeef2f6).stroke({ color: 0x9aa4b2, width: 3 });
      g.rect(-300, 88, 600, 22).fill(0xd9603b);
      for (let wx = -260; wx <= 210; wx += 95) {
        g.roundRect(wx, 32, 66, 44, 6).fill(0x5a8db8);
      }
      // Peron & garis kuning aman
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0x8d959e);
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, 10).fill(0xe5c135);
      g.rect(LEFT, FLOOR_Y + 48, WIDTH, FLOOR_HEIGHT).fill(0x666e78);
      break;
    }

    case 'mall': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xf5efe6);
      // Langit-langit atrium kaca
      g.rect(LEFT, -280, WIDTH, 100).fill(0xd4ecfa);
      g.rect(-300, -180, 600, 16).fill(0xd9b372);
      // Toko-toko etalase kiri & kanan
      g.rect(-420, -110, 260, 300).fill(0xfaf6f0).stroke({ color: 0xd9a85b, width: 6 });
      g.rect(-390, -80, 200, 180).fill(0xcfe4f0);
      g.rect(160, -110, 260, 300).fill(0xfaf6f0).stroke({ color: 0x6ba6cc, width: 6 });
      g.rect(190, -80, 200, 180).fill(0xf7d8c6);
      // Pagar lantai 2 tengah
      g.rect(-155, -20, 310, 12).fill(0xc79a52);
      g.rect(-155, -8, 310, 44).fill({ color: 0xbde0f2, alpha: 0.55 });
      // Lantai marmer cerah
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0xebe6de);
      g.rect(LEFT, FLOOR_Y + 44, WIDTH, FLOOR_HEIGHT).fill(0xd4cdc2);
      break;
    }

    case 'perpustakaan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xefe2ce);
      // Rak buku tinggi penuh warna
      const bookColors = [0xc94a3d, 0x3f7fb0, 0x4b9158, 0xd9a038, 0x7d579c, 0xd96e3b];
      for (const rx of [-430, -190, 50, 290]) {
        g.rect(rx, -180, 150, 372).fill(0x6e4326).stroke({ color: 0x4a2c18, width: 4 });
        for (let row = 0; row < 5; row++) {
          const sy = -150 + row * 68;
          g.rect(rx + 6, sy + 52, 138, 10).fill(0x8a5836);
          for (let b = 0; b < 7; b++) {
            g.rect(rx + 12 + b * 18, sy + 10 + ((b + row) % 2) * 8, 14, 42 - ((b + row) % 2) * 8).fill(bookColors[(b + row) % bookColors.length]);
          }
        }
      }
      // Lantai kayu perpustakaan tenang
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0xa88059);
      g.rect(LEFT, FLOOR_Y + 46, WIDTH, FLOOR_HEIGHT).fill(0x82613f);
      break;
    }

    case 'lapangan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x5eb7f2);
      g.rect(LEFT, -40, WIDTH, 232).fill(0xc8eaff);
      drawCloud(g, -1020, -210, 1.0);
      drawCloud(g, -290, -220, 1.15);
      drawCloud(g, 240, -190, 1.0);
      drawCloud(g, 1080, -215, 1.05);
      // Tribun penonton panjang sepanjang stadion
      g.rect(-1550, 24, 3100, 96).fill(0x8b95a3);
      for (let ty = 38; ty <= 98; ty += 20) {
        g.rect(-1520, ty, 3040, 8).fill(0x6e7887);
      }
      // Tiang lampu stadion di sisi kiri dan kanan
      for (const fx of [-1020, 1020]) {
        g.rect(fx - 8, -160, 16, 320).fill(0x56606e);
        g.rect(fx - 38, -188, 76, 32).fill(0xe4edf5).stroke({ color: 0x454f5b, width: 4 });
      }
      // Gawang bola tengah
      g.rect(-150, 32, 300, 10).fill(0xffffff);
      g.rect(-150, 32, 10, 146).fill(0xffffff);
      g.rect(140, 32, 10, 146).fill(0xffffff);
      // Rumput lapangan belang hijau luas
      g.rect(LEFT, 152, WIDTH, FLOOR_HEIGHT).fill(0x48a842);
      for (let gx = -1800; gx <= 1800; gx += 180) {
        g.rect(gx, 152, 90, FLOOR_HEIGHT).fill(0x3f963a);
      }
      // Garis putih lapangan membentang
      g.rect(-1550, FLOOR_Y + 6, 3100, 6).fill({ color: 0xffffff, alpha: 0.85 });
      break;
    }

    case 'bioskop': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x1b1021);
      // Tirai beludru merah kiri & kanan
      g.rect(-460, -340, 160, 560).fill(0x821e2e);
      g.rect(300, -340, 160, 560).fill(0x821e2e);
      for (let fx = -440; fx <= -320; fx += 30) {
        g.rect(fx, -340, 12, 560).fill(0x5e1320);
      }
      for (let fx = 320; fx <= 440; fx += 30) {
        g.rect(fx, -340, 12, 560).fill(0x5e1320);
      }
      // Layar bioskop besar bercahaya
      g.roundRect(-270, -210, 540, 290, 8).fill(0xe4ecf5).stroke({ color: 0x3b2d42, width: 12 });
      g.rect(-270, -210, 540, 290).fill({ color: 0x9fc4f0, alpha: 0.25 });
      // Karpet merah & lampu tangga redup
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0x4a1924);
      g.rect(-200, FLOOR_Y - 4, 400, 12).fill({ color: 0xe5a035, alpha: 0.28 });
      break;
    }

    case 'bengkel': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xc4cbd2);
      // Pintu rolling door bergaris
      g.rect(-260, -170, 520, 362).fill(0x959ea8).stroke({ color: 0x5c646d, width: 8 });
      for (let ry = -150; ry <= 165; ry += 28) {
        g.rect(-254, ry, 508, 6).fill(0x7c858f);
      }
      // Papan nama oranye bengkel
      g.rect(-360, -240, 720, 56).fill(0xd96b38).stroke({ color: 0x383d42, width: 4 });
      // Rak perkakas & ban cadangan
      g.circle(-350, 146, 46).fill(0x282c30);
      g.circle(-350, 146, 20).fill(0x7f8891);
      g.rect(280, -40, 120, 232).fill(0x525861);
      g.rect(294, 40, 92, 16).fill(0xd94b4b);
      // Lantai semen bengkel
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0x686e75);
      g.rect(LEFT, FLOOR_Y + 46, WIDTH, FLOOR_HEIGHT).fill(0x4f5459);
      break;
    }

    case 'polos': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xf4f6fa);
      g.rect(LEFT, FLOOR_Y - 6, WIDTH, 6).fill(0xd6dde7);
      g.rect(LEFT, FLOOR_Y, WIDTH, FLOOR_HEIGHT).fill(0xe4e9f0);
      g.rect(LEFT, FLOOR_Y + 52, WIDTH, FLOOR_HEIGHT).fill(0xd5dce6);
      break;
    }

    case 'studio':
    default: {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x121418);
      g.circle(0, -60, 520).fill({ color: 0x1d222c, alpha: 0.55 });
      break;
    }
  }
}
