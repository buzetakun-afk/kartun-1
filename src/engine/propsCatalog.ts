import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { BuiltinPropId } from '../types/puppet';

export type PropCategory = 'all' | 'kendaraan' | 'pegangan' | 'perabot' | 'benda';
export type PropAttachMode = 'ride' | 'sit' | 'hold' | 'place';

export interface BuiltinPropMeta {
  id: BuiltinPropId;
  label: string;
  category: Exclude<PropCategory, 'all'>;
  defaultMode: PropAttachMode;
  defaultLayer: 'back' | 'front';
  defaultScale: number;
  /** Jarak pusat properti di atas garis lantai (y = 192) agar roda/kaki pas menyentuh tanah. */
  groundOffsetY: number;
  /** Posisi karakter relatif terhadap properti saat naik/duduk. */
  seatOffset?: { x: number; y: number };
  /** Posisi properti relatif terhadap tulang tangan saat dipegang. */
  holdOffset?: { x: number; y: number; rotDeg?: number };
  supportsText?: boolean;
  defaultText?: string;
  preview: string;
  keywords: string[];
}

export const PROP_CATEGORIES: ReadonlyArray<{ id: PropCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'kendaraan', label: 'Kendaraan' },
  { id: 'pegangan', label: 'Pegangan' },
  { id: 'perabot', label: 'Perabot' },
  { id: 'benda', label: 'Benda' },
];

export const BUILTIN_PROPS: BuiltinPropMeta[] = [
  // Kendaraan (5)
  {
    id: 'sepeda_motor',
    label: 'Sepeda Motor',
    category: 'kendaraan',
    defaultMode: 'ride',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 36,
    seatOffset: { x: -10, y: 2 },
    preview: '#D94B4B',
    keywords: ['sepeda motor', 'motor matic', 'motor', 'ojek', 'vespa'],
  },
  {
    id: 'mobil',
    label: 'Mobil',
    category: 'kendaraan',
    defaultMode: 'ride',
    defaultLayer: 'front',
    defaultScale: 1,
    groundOffsetY: 42,
    seatOffset: { x: -4, y: 18 },
    preview: '#4A90D9',
    keywords: ['mobil sedan', 'mobil'],
  },
  {
    id: 'sepeda',
    label: 'Sepeda',
    category: 'kendaraan',
    defaultMode: 'ride',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 38,
    seatOffset: { x: -10, y: -4 },
    preview: '#3FA382',
    keywords: ['sepeda ontel', 'sepeda'],
  },
  {
    id: 'gerobak',
    label: 'Gerobak',
    category: 'kendaraan',
    defaultMode: 'place',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 70,
    preview: '#B87B4A',
    keywords: ['gerobak bakso', 'gerobak'],
  },
  {
    id: 'perahu',
    label: 'Perahu',
    category: 'kendaraan',
    defaultMode: 'ride',
    defaultLayer: 'front',
    defaultScale: 1,
    groundOffsetY: 22,
    seatOffset: { x: 0, y: 16 },
    preview: '#8C5835',
    keywords: ['perahu kayu', 'perahu', 'sampan'],
  },

  // Pegangan & Aksi (9)
  {
    id: 'pedang',
    label: 'Pedang',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.9,
    groundOffsetY: 16,
    holdOffset: { x: 2, y: -8, rotDeg: 28 },
    preview: '#B9C4D0',
    keywords: ['pedang panjang', 'pedang'],
  },
  {
    id: 'bendera',
    label: 'Bendera',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.95,
    groundOffsetY: 85,
    holdOffset: { x: 4, y: -26, rotDeg: 10 },
    preview: '#D93838',
    keywords: ['bendera merah putih', 'bendera'],
  },
  {
    id: 'banner_demo',
    label: 'Banner Demo',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.95,
    groundOffsetY: 90,
    holdOffset: { x: 6, y: -34, rotDeg: 6 },
    supportsText: true,
    defaultText: 'SUARA RAKYAT!',
    preview: '#E5A035',
    keywords: ['banner demo', 'papan demo', 'poster demo', 'papan protes', 'banner', 'poster'],
  },
  {
    id: 'spanduk',
    label: 'Spanduk',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.95,
    groundOffsetY: 80,
    holdOffset: { x: 18, y: -16, rotDeg: 0 },
    supportsText: true,
    defaultText: 'AYO BERSATU',
    preview: '#F2C14E',
    keywords: ['spanduk demo', 'spanduk'],
  },
  {
    id: 'perisai',
    label: 'Perisai',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.9,
    groundOffsetY: 42,
    holdOffset: { x: 6, y: 0, rotDeg: 0 },
    preview: '#7C5335',
    keywords: ['perisai', 'tameng'],
  },
  {
    id: 'tongkat',
    label: 'Tongkat',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.95,
    groundOffsetY: 64,
    holdOffset: { x: 4, y: 20, rotDeg: 10 },
    preview: '#8A5E3C',
    keywords: ['tongkat kayu', 'tongkat'],
  },
  {
    id: 'payung',
    label: 'Payung',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.95,
    groundOffsetY: 65,
    holdOffset: { x: 4, y: -22, rotDeg: -4 },
    preview: '#E06A7B',
    keywords: ['payung'],
  },
  {
    id: 'mikrofon',
    label: 'Mikrofon',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.85,
    groundOffsetY: 16,
    holdOffset: { x: 4, y: -6, rotDeg: 28 },
    preview: '#4B535E',
    keywords: ['mikrofon', 'mic', 'mik'],
  },
  {
    id: 'tas',
    label: 'Tas',
    category: 'pegangan',
    defaultMode: 'hold',
    defaultLayer: 'front',
    defaultScale: 0.85,
    groundOffsetY: 26,
    holdOffset: { x: 2, y: 22, rotDeg: 0 },
    preview: '#B97A4A',
    keywords: ['tas belanja', 'tas kerja', 'koper', 'tas'],
  },

  // Perabot & Duduk (4)
  {
    id: 'kursi',
    label: 'Kursi',
    category: 'perabot',
    defaultMode: 'sit',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 54,
    seatOffset: { x: 4, y: 6 },
    preview: '#9A6C48',
    keywords: ['kursi kayu', 'kursi'],
  },
  {
    id: 'bangku',
    label: 'Bangku Taman',
    category: 'perabot',
    defaultMode: 'sit',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 44,
    seatOffset: { x: 0, y: 8 },
    preview: '#8A5B35',
    keywords: ['bangku taman', 'bangku'],
  },
  {
    id: 'sofa',
    label: 'Sofa',
    category: 'perabot',
    defaultMode: 'sit',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 48,
    seatOffset: { x: 0, y: 8 },
    preview: '#4F7FA3',
    keywords: ['sofa'],
  },
  {
    id: 'meja',
    label: 'Meja',
    category: 'perabot',
    defaultMode: 'place',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 48,
    preview: '#A8744B',
    keywords: ['meja kayu', 'meja'],
  },

  // Benda & Panggung (4)
  {
    id: 'pohon',
    label: 'Pohon',
    category: 'benda',
    defaultMode: 'place',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 110,
    preview: '#4E9442',
    keywords: ['pohon besar', 'pohon'],
  },
  {
    id: 'batu',
    label: 'Batu',
    category: 'benda',
    defaultMode: 'place',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 28,
    preview: '#7C8591',
    keywords: ['batu besar', 'batu'],
  },
  {
    id: 'api_unggun',
    label: 'Api Unggun',
    category: 'benda',
    defaultMode: 'place',
    defaultLayer: 'front',
    defaultScale: 1,
    groundOffsetY: 30,
    preview: '#F07D2B',
    keywords: ['api unggun', 'perapian'],
  },
  {
    id: 'kotak',
    label: 'Kotak Kayu',
    category: 'benda',
    defaultMode: 'place',
    defaultLayer: 'back',
    defaultScale: 1,
    groundOffsetY: 38,
    preview: '#C49A64',
    keywords: ['kotak kayu', 'peti', 'kotak', 'kardus'],
  },
];

export function getBuiltinPropMeta(id?: BuiltinPropId): BuiltinPropMeta | undefined {
  if (!id) return undefined;
  return BUILTIN_PROPS.find((p) => p.id === id);
}

export function matchBuiltinProp(text: string): BuiltinPropMeta | undefined {
  const lower = text.toLowerCase();
  const candidates: Array<{ meta: BuiltinPropMeta; kw: string }> = [];
  for (const meta of BUILTIN_PROPS) {
    for (const kw of meta.keywords) {
      candidates.push({ meta, kw });
    }
  }
  candidates.sort((a, b) => b.kw.length - a.kw.length);
  for (const { meta, kw } of candidates) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (re.test(lower)) return meta;
  }
  return undefined;
}

function drawWheel(g: Graphics, x: number, y: number, r: number, rimColor = 0xd6dce4): void {
  g.circle(x, y, r).fill(0x23272f).stroke({ color: 0x111318, width: 2 });
  g.circle(x, y, r * 0.56).fill(rimColor);
  g.circle(x, y, r * 0.22).fill(0x4a5260);
}

export function buildBuiltinPropContainer(id: BuiltinPropId, text?: string): Container {
  const container = new Container();
  const g = new Graphics();
  container.addChild(g);

  switch (id) {
    case 'sepeda_motor': {
      // Knalpot belakang
      g.roundRect(-84, 8, 52, 12, 4).fill(0x6e7682).stroke({ color: 0x171a21, width: 2 });
      // Roda belakang & depan
      drawWheel(g, -64, 14, 24);
      drawWheel(g, 66, 14, 24);
      // Spakbor & bodi merah
      g.poly([-86, -8, -42, -32, 26, -24, 58, -36, 78, -8, 42, 4, -56, 8])
        .fill(0xd94b4b)
        .stroke({ color: 0x171a21, width: 2.5 });
      // Tangki bensin
      g.roundRect(0, -48, 42, 24, 10).fill(0xe65c5c).stroke({ color: 0x171a21, width: 2.2 });
      // Jok hitam
      g.roundRect(-58, -42, 64, 16, 7).fill(0x23272f).stroke({ color: 0x171a21, width: 2 });
      // Garpu depan & stang
      g.moveTo(46, -68).lineTo(66, 14).stroke({ color: 0x9aa4b2, width: 6 });
      g.moveTo(32, -72).lineTo(54, -72).stroke({ color: 0x23272f, width: 7 });
      // Lampu depan
      g.circle(68, -44, 11).fill(0xfdf2a6).stroke({ color: 0x171a21, width: 2 });
      // Blok mesin
      g.roundRect(-24, -10, 42, 28, 6).fill(0x4b535e).stroke({ color: 0x171a21, width: 2 });
      break;
    }

    case 'mobil': {
      // Kaca semi-transparan di belakang pintu agar tokoh terlihat duduk di dalam
      g.roundRect(-72, -100, 148, 56, 14)
        .fill({ color: 0x9cd3f5, alpha: 0.42 })
        .stroke({ color: 0x171a21, width: 3 });
      // Atap & pilar
      g.roundRect(-76, -106, 152, 16, 8).fill(0x4a90d9).stroke({ color: 0x171a21, width: 2.5 });
      g.rect(-74, -96, 10, 52).fill(0x3a78ba);
      g.rect(64, -96, 10, 52).fill(0x3a78ba);
      // Bodi mobil depan/pintu
      g.roundRect(-124, -48, 250, 62, 16)
        .fill(0x4a90d9)
        .stroke({ color: 0x171a21, width: 3 });
      // Gagang pintu & garis aksen
      g.rect(-12, -24, 22, 6).fill(0x2b323d);
      g.rect(-116, -8, 234, 6).fill({ color: 0xffffff, alpha: 0.28 });
      // Lampu depan & belakang
      g.roundRect(112, -32, 16, 18, 4).fill(0xfdf2a6).stroke({ color: 0x171a21, width: 2 });
      g.roundRect(-128, -32, 14, 18, 4).fill(0xd94b4b).stroke({ color: 0x171a21, width: 2 });
      // Bumper
      g.roundRect(-130, 6, 262, 14, 6).fill(0x2d333d).stroke({ color: 0x171a21, width: 2 });
      // Roda
      drawWheel(g, -74, 16, 28);
      drawWheel(g, 76, 16, 28);
      break;
    }

    case 'sepeda': {
      // Roda berjari-jari
      for (const wx of [-54, 54]) {
        g.circle(wx, 14, 26).stroke({ color: 0x23272f, width: 6 });
        g.circle(wx, 14, 22).stroke({ color: 0xd0d6df, width: 2 });
        g.circle(wx, 14, 4).fill(0x4a5260);
      }
      // Rangka sepeda
      g.moveTo(-54, 14).lineTo(-10, 14).lineTo(36, -34).lineTo(-22, -34).closePath()
        .stroke({ color: 0x3fa382, width: 6 });
      g.moveTo(54, 14).lineTo(32, -52).lineTo(48, -56)
        .stroke({ color: 0x3fa382, width: 6 });
      g.moveTo(-22, -34).lineTo(-26, -48).stroke({ color: 0x4b535e, width: 5 });
      // Sadel & stang
      g.roundRect(-40, -52, 28, 10, 5).fill(0x5c3a22).stroke({ color: 0x171a21, width: 2 });
      g.moveTo(22, -56).lineTo(48, -56).stroke({ color: 0x23272f, width: 6 });
      // Keranjang depan
      g.poly([42, -46, 70, -46, 66, -24, 46, -24]).fill(0xc49a64).stroke({ color: 0x7a5430, width: 2 });
      break;
    }

    case 'gerobak': {
      // Atap kanopi
      g.poly([-86, -124, 86, -124, 96, -100, -96, -100]).fill(0xd94b4b).stroke({ color: 0x171a21, width: 2.5 });
      g.rect(-82, -102, 10, 74).fill(0x6e472c);
      g.rect(72, -102, 10, 74).fill(0x6e472c);
      // Kaca etalase
      g.rect(-68, -68, 136, 40).fill({ color: 0xbde4fa, alpha: 0.7 }).stroke({ color: 0x5c3a22, width: 2.5 });
      // Bodi kayu gerobak
      g.rect(-84, -28, 168, 68).fill(0xb87b4a).stroke({ color: 0x171a21, width: 2.5 });
      g.rect(-84, -12, 168, 16).fill(0x4a90d9);
      // Pegangan dorong
      g.moveTo(-84, -12).lineTo(-112, -28).stroke({ color: 0x5c3a22, width: 6 });
      drawWheel(g, -46, 42, 26, 0x8a5e3c);
      drawWheel(g, 48, 42, 26, 0x8a5e3c);
      break;
    }

    case 'perahu': {
      // Dayung
      g.moveTo(-26, -18).lineTo(-82, -74).stroke({ color: 0x7c5335, width: 5 });
      g.ellipse(-86, -78, 14, 7).fill(0x9e6c44).stroke({ color: 0x171a21, width: 2 });
      // Lambung perahu
      g.poly([-116, -24, 118, -24, 88, 22, -88, 22])
        .fill(0x8c5835)
        .stroke({ color: 0x171a21, width: 3 });
      g.rect(-108, -14, 216, 10).fill(0xb87b4a);
      g.rect(-48, -24, 96, 8).fill(0x5c371f);
      break;
    }

    case 'pedang': {
      // Bilah pedang
      g.poly([-6, -16, 6, -16, 5, -96, 0, -116, -5, -96])
        .fill(0xdde4ed)
        .stroke({ color: 0x171a21, width: 2 });
      g.moveTo(0, -18).lineTo(0, -104).stroke({ color: 0xffffff, width: 2 });
      // Pelindung tangan emas
      g.roundRect(-20, -18, 40, 9, 4).fill(0xe5a035).stroke({ color: 0x171a21, width: 2 });
      // Gagang
      g.roundRect(-5, -9, 10, 26, 3).fill(0x5c371f).stroke({ color: 0x171a21, width: 2 });
      g.circle(0, 19, 6).fill(0xe5a035).stroke({ color: 0x171a21, width: 1.8 });
      break;
    }

    case 'bendera': {
      g.rect(-3, -158, 6, 186).fill(0x8a5e3c).stroke({ color: 0x171a21, width: 1.5 });
      g.circle(0, -162, 6).fill(0xe5a035).stroke({ color: 0x171a21, width: 1.5 });
      g.rect(3, -154, 92, 28).fill(0xd93838);
      g.rect(3, -126, 92, 28).fill(0xffffff);
      g.rect(3, -154, 92, 56).stroke({ color: 0x171a21, width: 2 });
      break;
    }

    case 'banner_demo': {
      // Tiang kayu
      g.rect(-4, -142, 8, 174).fill(0x8a5e3c).stroke({ color: 0x171a21, width: 2 });
      const label = (text || 'SUARA RAKYAT!').trim() || 'SUARA RAKYAT!';
      const txt = new Text({
        text: label,
        style: new TextStyle({
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 18,
          fontWeight: '800',
          fill: 0x171a21,
          align: 'center',
          wordWrap: true,
          wordWrapWidth: 150,
        }),
      });
      txt.anchor.set(0.5);
      txt.label = 'prop-text';
      const pw = Math.max(128, Math.min(184, txt.width + 24));
      const ph = Math.max(76, Math.min(112, txt.height + 24));
      txt.position.set(0, -118);
      g.roundRect(-pw / 2, -118 - ph / 2, pw, ph, 6)
        .fill(0xfdf6e4)
        .stroke({ color: 0xd94b4b, width: 4 });
      container.addChild(txt);
      break;
    }

    case 'spanduk': {
      g.rect(-92, -88, 6, 114).fill(0x8a5e3c).stroke({ color: 0x171a21, width: 1.5 });
      g.rect(86, -88, 6, 114).fill(0x8a5e3c).stroke({ color: 0x171a21, width: 1.5 });
      const label = (text || 'AYO BERSATU').trim() || 'AYO BERSATU';
      const txt = new Text({
        text: label,
        style: new TextStyle({
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 17,
          fontWeight: '800',
          fill: 0x171a21,
          align: 'center',
          wordWrap: true,
          wordWrapWidth: 172,
        }),
      });
      txt.anchor.set(0.5);
      txt.label = 'prop-text';
      txt.position.set(0, -56);
      g.roundRect(-96, -86, 192, 60, 4)
        .fill(0xf7d060)
        .stroke({ color: 0x171a21, width: 2.5 });
      container.addChild(txt);
      break;
    }

    case 'perisai': {
      g.poly([0, -44, 34, -30, 28, 18, 0, 42, -28, 18, -34, -30])
        .fill(0x7c5335)
        .stroke({ color: 0xc2cbd6, width: 6 });
      g.poly([0, -44, 34, -30, 28, 18, 0, 42, -28, 18, -34, -30])
        .stroke({ color: 0x171a21, width: 2 });
      g.circle(0, -4, 11).fill(0xe5a035).stroke({ color: 0x171a21, width: 2 });
      break;
    }

    case 'tongkat': {
      g.moveTo(0, -76).lineTo(0, 62).stroke({ color: 0x8a5e3c, width: 8 });
      g.roundRect(-18, -82, 26, 10, 5).fill(0x6e472c).stroke({ color: 0x171a21, width: 2 });
      g.circle(0, -76, 6).fill(0xe5a035);
      break;
    }

    case 'payung': {
      g.moveTo(0, -56).lineTo(0, 34).stroke({ color: 0x3a404a, width: 5 });
      g.moveTo(0, 34).arc(10, 34, 10, Math.PI, 0, true).stroke({ color: 0x3a404a, width: 5 });
      g.moveTo(-68, -40).arc(0, -40, 68, Math.PI, 0).closePath()
        .fill(0xe06a7b)
        .stroke({ color: 0x171a21, width: 2.5 });
      g.poly([0, -108, -28, -40, 28, -40]).fill(0xf7c1c8);
      break;
    }

    case 'mikrofon': {
      g.roundRect(-5, -8, 10, 34, 4).fill(0x2a313b).stroke({ color: 0x171a21, width: 2 });
      g.circle(0, -16, 12).fill(0x98a4b3).stroke({ color: 0x171a21, width: 2 });
      g.rect(-10, -17, 20, 3).fill(0x4b535e);
      break;
    }

    case 'tas': {
      g.moveTo(-12, -16).arc(0, -16, 12, Math.PI, 0).stroke({ color: 0x5c371f, width: 4.5 });
      g.roundRect(-24, -14, 48, 38, 6).fill(0xb97a4a).stroke({ color: 0x171a21, width: 2.2 });
      g.rect(-24, -2, 48, 6).fill(0x8a5832);
      g.rect(-5, -4, 10, 10).fill(0xe5a035).stroke({ color: 0x171a21, width: 1.5 });
      break;
    }

    case 'kursi': {
      g.rect(-26, -58, 12, 112).fill(0x7c5335).stroke({ color: 0x171a21, width: 2 });
      g.rect(18, 2, 12, 52).fill(0x7c5335).stroke({ color: 0x171a21, width: 2 });
      g.roundRect(-30, -4, 66, 12, 4).fill(0x9a6c48).stroke({ color: 0x171a21, width: 2 });
      g.rect(-20, 34, 40, 7).fill(0x6e472c);
      break;
    }

    case 'bangku': {
      g.rect(-78, -32, 156, 16).fill(0x8a5b35).stroke({ color: 0x171a21, width: 2 });
      g.rect(-78, -8, 156, 16).fill(0x9e6b42).stroke({ color: 0x171a21, width: 2 });
      g.rect(-68, -34, 10, 78).fill(0x3a404a);
      g.rect(58, -34, 10, 78).fill(0x3a404a);
      break;
    }

    case 'sofa': {
      g.roundRect(-84, -42, 168, 70, 14).fill(0x457396).stroke({ color: 0x171a21, width: 2.5 });
      g.roundRect(-96, -12, 26, 56, 10).fill(0x3a6484).stroke({ color: 0x171a21, width: 2 });
      g.roundRect(70, -12, 26, 56, 10).fill(0x3a6484).stroke({ color: 0x171a21, width: 2 });
      g.roundRect(-74, 4, 148, 34, 8).fill(0x558ab2).stroke({ color: 0x171a21, width: 2 });
      g.rect(-76, 38, 16, 12).fill(0x4b3626);
      g.rect(60, 38, 16, 12).fill(0x4b3626);
      break;
    }

    case 'meja': {
      g.rect(-72, -38, 144, 16).fill(0xb88456).stroke({ color: 0x171a21, width: 2.5 });
      g.rect(-58, -22, 14, 70).fill(0x7c5335).stroke({ color: 0x171a21, width: 2 });
      g.rect(44, -22, 14, 70).fill(0x7c5335).stroke({ color: 0x171a21, width: 2 });
      break;
    }

    case 'pohon': {
      g.rect(-14, -40, 28, 150).fill(0x6e4a2d).stroke({ color: 0x171a21, width: 2 });
      g.circle(-42, -74, 48).fill(0x458e3b);
      g.circle(42, -70, 44).fill(0x458e3b);
      g.circle(0, -114, 58).fill(0x5ca84f);
      g.circle(-16, -84, 38).fill(0x6ab85c);
      break;
    }

    case 'batu': {
      g.poly([-58, 28, -46, -14, -8, -30, 34, -20, 56, 6, 48, 28])
        .fill(0x7c8591)
        .stroke({ color: 0x171a21, width: 2.5 });
      g.poly([-38, -8, -8, -22, 22, -12, 10, 6, -24, 4]).fill(0x98a1ad);
      break;
    }

    case 'api_unggun': {
      g.roundRect(-42, 12, 84, 14, 6).fill(0x6e472c).stroke({ color: 0x171a21, width: 2 });
      g.poly([-34, 24, 28, 2, 34, 14, -28, 34]).fill(0x8a5e3c).stroke({ color: 0x171a21, width: 2 });
      g.poly([-26, 12, -14, -22, 0, -48, 14, -20, 26, 12]).fill(0xf07d2b);
      g.poly([-14, 12, -4, -14, 0, -30, 8, -12, 14, 12]).fill(0xfae064);
      break;
    }

    case 'kotak': {
      g.rect(-40, -40, 80, 78).fill(0xc49a64).stroke({ color: 0x5c3a22, width: 5 });
      g.moveTo(-40, -40).lineTo(40, 38).moveTo(40, -40).lineTo(-40, 38)
        .stroke({ color: 0x8a6239, width: 4 });
      g.rect(-40, -40, 80, 78).stroke({ color: 0x171a21, width: 2.5 });
      break;
    }
  }

  addProp25DVolume(g, id);
  return container;
}

function addProp25DVolume(g: Graphics, id: BuiltinPropId): void {
  const shine = 0xfff8e6;
  const shade = 0x0b0f18;
  switch (id) {
    case 'sepeda_motor':
      g.ellipse(16, -40, 16, 5).fill({ color: shine, alpha: 0.25 });
      g.ellipse(68, -46, 5, 4).fill({ color: 0xffffff, alpha: 0.6 });
      g.roundRect(-52, 2, 102, 7, 3).fill({ color: shade, alpha: 0.16 });
      break;
    case 'mobil':
      g.ellipse(-34, -46, 36, 7).fill({ color: shine, alpha: 0.22 });
      g.roundRect(-108, 12, 214, 10, 5).fill({ color: shade, alpha: 0.18 });
      break;
    case 'sepeda':
    case 'gerobak':
    case 'perahu':
      g.roundRect(-62, -16, 80, 6, 3).fill({ color: shine, alpha: 0.18 });
      g.roundRect(-60, 8, 120, 8, 4).fill({ color: shade, alpha: 0.14 });
      break;
    case 'kursi':
    case 'bangku':
    case 'sofa':
    case 'meja':
      g.roundRect(-48, -22, 74, 6, 3).fill({ color: shine, alpha: 0.2 });
      g.roundRect(-42, 6, 88, 7, 3).fill({ color: shade, alpha: 0.14 });
      break;
    case 'pohon':
      g.ellipse(-28, -124, 24, 16).fill({ color: shine, alpha: 0.2 });
      g.ellipse(32, -56, 26, 18).fill({ color: shade, alpha: 0.15 });
      g.rect(4, -36, 9, 144).fill({ color: shade, alpha: 0.18 });
      break;
    case 'batu':
      g.ellipse(-18, -14, 22, 9).fill({ color: shine, alpha: 0.22 });
      g.roundRect(-46, 14, 96, 12, 6).fill({ color: shade, alpha: 0.16 });
      break;
    case 'kotak':
      g.rect(-38, -38, 76, 10).fill({ color: shine, alpha: 0.18 });
      g.rect(20, -38, 18, 74).fill({ color: shade, alpha: 0.14 });
      break;
    case 'api_unggun':
      g.circle(0, -18, 56).fill({ color: 0xffb347, alpha: 0.18 });
      g.circle(0, -14, 34).fill({ color: 0xffe066, alpha: 0.2 });
      break;
    case 'payung':
      g.ellipse(-20, -48, 22, 9).fill({ color: shine, alpha: 0.24 });
      break;
    case 'perisai':
      g.ellipse(-10, -24, 12, 20).fill({ color: shine, alpha: 0.2 });
      break;
    case 'pedang':
    case 'mikrofon':
    case 'tas':
      g.ellipse(-6, -18, 6, 12).fill({ color: shine, alpha: 0.22 });
      break;
    default:
      break;
  }
}
