import { BoneId, CharacterAsset, ExpressionId } from '../types/puppet';
import { Graphics } from 'pixi.js';
import { createStarterBones } from './skeleton';
import { evaluateFaceExpression } from './animations';

export type CharacterSpecies = 'human' | 'cow' | 'bird' | 'fish' | 'cat';
export type CharacterCategory = 'warga' | 'profesi' | 'hewan' | 'hantu';
export type CharacterViewProfile = 'front' | 'side';

export interface BuiltinCharacterMeta {
  id: string;
  name: string;
  species: CharacterSpecies;
  category?: CharacterCategory;
  roleLabel: string;
  skin: number;
  skinShade: number;
  outfit: number;
  outfitDark: number;
  accent: number;
  secondary: number;
  hair: number;
  hairHighlight: number;
  shoe: number;
  faceOffsetY: number;
  faceScale: number;
  avatarSkin: string;
  avatarPrimary: string;
  avatarHair: string;
  avatarAccent: string;
  style:
    | 'sunny'
    | 'sari'
    | 'budi'
    | 'dewi'
    | 'raka'
    | 'darma'
    | 'sapi'
    | 'burung'
    | 'ikan'
    | 'polisi'
    | 'tentara'
    | 'dokter'
    | 'perawat'
    | 'pemadam'
    | 'satpam'
    | 'guru'
    | 'koki'
    | 'petani'
    | 'proyek'
    | 'ojol'
    | 'hakim'
    | 'pedagang'
    | 'anak_sd'
    | 'nenek'
    | 'kucing'
    | 'pocong'
    | 'kuntilanak'
    | 'tuyul';
}

export const BUILTIN_CHARACTER_META: BuiltinCharacterMeta[] = [
  {
    id: 'starter-sunny-puppet',
    name: 'Sunny (Boneka Awal)',
    species: 'human',
    roleLabel: 'Karakter bawaan',
    skin: 0xf5c8a4,
    skinShade: 0xe4ad86,
    outfit: 0xe06a3b,
    outfitDark: 0xbd5027,
    accent: 0xf5efe6,
    secondary: 0x3b4d6e,
    hair: 0x3f2b22,
    hairHighlight: 0x62463a,
    shoe: 0xf0f2f6,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F5C8A4',
    avatarPrimary: '#E06A3B',
    avatarHair: '#3F2B22',
    avatarAccent: '#E5A035',
    style: 'sunny',
  },
  {
    id: 'starter-sari',
    name: 'Sari (Perempuan · Ceria)',
    species: 'human',
    roleLabel: 'Manusia · Perempuan',
    skin: 0xefc09a,
    skinShade: 0xdca47a,
    outfit: 0x2f9e95,
    outfitDark: 0x1f766f,
    accent: 0xf8e7d3,
    secondary: 0x8b4a5e,
    hair: 0x281e1c,
    hairHighlight: 0x4b3833,
    shoe: 0xf2e8dc,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#EFC09A',
    avatarPrimary: '#2F9E95',
    avatarHair: '#281E1C',
    avatarAccent: '#F06A82',
    style: 'sari',
  },
  {
    id: 'starter-budi',
    name: 'Budi (Laki-laki · Petualang)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xdca57a,
    skinShade: 0xc28a60,
    outfit: 0x5c7c48,
    outfitDark: 0x435c34,
    accent: 0xf2eadc,
    secondary: 0x6b4c35,
    hair: 0x2b211a,
    hairHighlight: 0x4b3b2f,
    shoe: 0x5b3b26,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA57A',
    avatarPrimary: '#5C7C48',
    avatarHair: '#2B211A',
    avatarAccent: '#E5A035',
    style: 'budi',
  },
  {
    id: 'starter-dewi',
    name: 'Dewi (Perempuan · Anggun)',
    species: 'human',
    roleLabel: 'Manusia · Perempuan',
    skin: 0xf6d3b6,
    skinShade: 0xe6b994,
    outfit: 0x9b3b5a,
    outfitDark: 0x742841,
    accent: 0xf2c15a,
    secondary: 0x2d3247,
    hair: 0x1d1a22,
    hairHighlight: 0x3b3545,
    shoe: 0x4c2030,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F6D3B6',
    avatarPrimary: '#9B3B5A',
    avatarHair: '#1D1A22',
    avatarAccent: '#F2C15A',
    style: 'dewi',
  },
  {
    id: 'starter-raka',
    name: 'Raka (Laki-laki · Keren)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xecbe98,
    skinShade: 0xd9a279,
    outfit: 0x385c94,
    outfitDark: 0x27426d,
    accent: 0xf3f5f8,
    secondary: 0x2c3442,
    hair: 0x25202a,
    hairHighlight: 0x4a3f54,
    shoe: 0xe8edf5,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#ECBE98',
    avatarPrimary: '#385C94',
    avatarHair: '#25202A',
    avatarAccent: '#7BB6F0',
    style: 'raka',
  },
  {
    id: 'starter-darma',
    name: 'Pak Darma (Laki-laki · Bijak)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xd8a67e,
    skinShade: 0xbe8b62,
    outfit: 0x2e6f5e,
    outfitDark: 0x215245,
    accent: 0xdcb463,
    secondary: 0x2a2d36,
    hair: 0xdce1e8,
    hairHighlight: 0xf2f5f9,
    shoe: 0x3a2a1e,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D8A67E',
    avatarPrimary: '#2E6F5E',
    avatarHair: '#DCE1E8',
    avatarAccent: '#DCB463',
    style: 'darma',
  },
  {
    id: 'starter-sapi',
    name: 'Sapi Moli (Hewan)',
    species: 'cow',
    roleLabel: 'Hewan · Sapi',
    skin: 0xfaf7f2,
    skinShade: 0xe6dfd4,
    outfit: 0xf6f1ea,
    outfitDark: 0x2d2926,
    accent: 0xf2a3ad,
    secondary: 0x312b27,
    hair: 0x2d2926,
    hairHighlight: 0xe8c99b,
    shoe: 0x362f2a,
    faceOffsetY: -50,
    faceScale: 1,
    avatarSkin: '#FAF7F2',
    avatarPrimary: '#2D2926',
    avatarHair: '#E8C99B',
    avatarAccent: '#F2A3AD',
    style: 'sapi',
  },
  {
    id: 'starter-burung',
    name: 'Burung Pipit (Hewan)',
    species: 'bird',
    roleLabel: 'Hewan · Burung',
    skin: 0x4ca6e0,
    skinShade: 0x317fb4,
    outfit: 0x3c97d3,
    outfitDark: 0x266ea0,
    accent: 0xfbe5a2,
    secondary: 0xf0932b,
    hair: 0xf5b942,
    hairHighlight: 0xfce08b,
    shoe: 0xf0932b,
    faceOffsetY: -46,
    faceScale: 0.96,
    avatarSkin: '#4CA6E0',
    avatarPrimary: '#3C97D3',
    avatarHair: '#F5B942',
    avatarAccent: '#F0932B',
    style: 'burung',
  },
  {
    id: 'starter-ikan',
    name: 'Ikan Koki (Hewan)',
    species: 'fish',
    roleLabel: 'Hewan · Ikan',
    skin: 0xf47c32,
    skinShade: 0xd45d1c,
    outfit: 0xf47c32,
    outfitDark: 0xcc5519,
    accent: 0xfdf1d6,
    secondary: 0xffb347,
    hair: 0xffb347,
    hairHighlight: 0xffe29e,
    shoe: 0xffb347,
    faceOffsetY: -42,
    faceScale: 0.95,
    avatarSkin: '#F47C32',
    avatarPrimary: '#F47C32',
    avatarHair: '#FFB347',
    avatarAccent: '#FDF1D6',
    style: 'ikan',
  },
  // 16 Karakter Baru (Profesi, Warga & Hewan)
  {
    id: 'starter-polisi',
    name: 'Pak Polisi (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Polisi',
    skin: 0xdca77e,
    skinShade: 0xc28c63,
    outfit: 0x9c8265,
    outfitDark: 0x766048,
    accent: 0xe5a035,
    secondary: 0x3b2f24,
    hair: 0x221d1a,
    hairHighlight: 0x3f3630,
    shoe: 0x1c1e24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA77E',
    avatarPrimary: '#9C8265',
    avatarHair: '#3B2F24',
    avatarAccent: '#E5A035',
    style: 'polisi',
  },
  {
    id: 'starter-tentara',
    name: 'Tentara (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · TNI',
    skin: 0xd8a074,
    skinShade: 0xbe865b,
    outfit: 0x4f6b3c,
    outfitDark: 0x364b29,
    accent: 0x8d7b4b,
    secondary: 0x35472b,
    hair: 0x1f1b17,
    hairHighlight: 0x3a322a,
    shoe: 0x1c1e24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D8A074',
    avatarPrimary: '#4F6B3C',
    avatarHair: '#364B29',
    avatarAccent: '#8D7B4B',
    style: 'tentara',
  },
  {
    id: 'starter-dokter',
    name: 'Dokter (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Medis',
    skin: 0xf1c7a4,
    skinShade: 0xdead86,
    outfit: 0xf5f7fa,
    outfitDark: 0xd3dae3,
    accent: 0x2d9cdb,
    secondary: 0x2c4866,
    hair: 0x231e1b,
    hairHighlight: 0x473d36,
    shoe: 0x2b313a,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F1C7A4',
    avatarPrimary: '#F5F7FA',
    avatarHair: '#231E1B',
    avatarAccent: '#2D9CDB',
    style: 'dokter',
  },
  {
    id: 'starter-perawat',
    name: 'Perawat (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Medis',
    skin: 0xf4ccb0,
    skinShade: 0xe3b492,
    outfit: 0x45b3a8,
    outfitDark: 0x2d8a81,
    accent: 0xffffff,
    secondary: 0xeef6f6,
    hair: 0x261d19,
    hairHighlight: 0x4a3830,
    shoe: 0xf2f5f7,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F4CCB0',
    avatarPrimary: '#45B3A8',
    avatarHair: '#261D19',
    avatarAccent: '#FFFFFF',
    style: 'perawat',
  },
  {
    id: 'starter-pemadam',
    name: 'Pemadam (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Damkar',
    skin: 0xdea97e,
    skinShade: 0xc28e64,
    outfit: 0xc93b32,
    outfitDark: 0x99261f,
    accent: 0xf5d442,
    secondary: 0x2e323c,
    hair: 0x231d19,
    hairHighlight: 0x42362e,
    shoe: 0x1a1d24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DEA97E',
    avatarPrimary: '#C93B32',
    avatarHair: '#C93B32',
    avatarAccent: '#F5D442',
    style: 'pemadam',
  },
  {
    id: 'starter-satpam',
    name: 'Satpam (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Keamanan',
    skin: 0xd9a277,
    skinShade: 0xbd875e,
    outfit: 0x263f6e,
    outfitDark: 0x1a2c4f,
    accent: 0xeef2f6,
    secondary: 0x1e2533,
    hair: 0x211c19,
    hairHighlight: 0x3e3530,
    shoe: 0x191b22,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D9A277',
    avatarPrimary: '#263F6E',
    avatarHair: '#1A2C4F',
    avatarAccent: '#EEF2F6',
    style: 'satpam',
  },
  {
    id: 'starter-guru',
    name: 'Guru (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Pendidik',
    skin: 0xf0c49e,
    skinShade: 0xdba980,
    outfit: 0xb68a5c,
    outfitDark: 0x8f6941,
    accent: 0xf5efe6,
    secondary: 0x3e362e,
    hair: 0x2a201b,
    hairHighlight: 0x4d3c33,
    shoe: 0x3d2a1c,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F0C49E',
    avatarPrimary: '#B68A5C',
    avatarHair: '#2A201B',
    avatarAccent: '#F5EFE6',
    style: 'guru',
  },
  {
    id: 'starter-koki',
    name: 'Koki (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Kuliner',
    skin: 0xf2c59f,
    skinShade: 0xdea97f,
    outfit: 0xf6f7f9,
    outfitDark: 0xd6dbe2,
    accent: 0xd94b4b,
    secondary: 0x2d3138,
    hair: 0x2e231c,
    hairHighlight: 0x523e31,
    shoe: 0x22252b,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F2C59F',
    avatarPrimary: '#F6F7F9',
    avatarHair: '#FFFFFF',
    avatarAccent: '#D94B4B',
    style: 'koki',
  },
  {
    id: 'starter-petani',
    name: 'Petani (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Pertanian',
    skin: 0xd49b70,
    skinShade: 0xb88157,
    outfit: 0x6f8b58,
    outfitDark: 0x526940,
    accent: 0xe3c37f,
    secondary: 0x4f3d2f,
    hair: 0x241d17,
    hairHighlight: 0x44372d,
    shoe: 0x5c3e26,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D49B70',
    avatarPrimary: '#6F8B58',
    avatarHair: '#E3C37F',
    avatarAccent: '#8C6239',
    style: 'petani',
  },
  {
    id: 'starter-proyek',
    name: 'Pekerja Proyek (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Konstruksi',
    skin: 0xd69f74,
    skinShade: 0xba845a,
    outfit: 0xe88b2e,
    outfitDark: 0xbf6c19,
    accent: 0xf4f7fa,
    secondary: 0x355070,
    hair: 0x241e1a,
    hairHighlight: 0x453a32,
    shoe: 0x593a22,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D69F74',
    avatarPrimary: '#E88B2E',
    avatarHair: '#F5C93B',
    avatarAccent: '#F4F7FA',
    style: 'proyek',
  },
  {
    id: 'starter-ojol',
    name: 'Driver Ojol (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Ojek Online',
    skin: 0xdca77e,
    skinShade: 0xc28d64,
    outfit: 0x25a55f,
    outfitDark: 0x187c45,
    accent: 0x1c2026,
    secondary: 0x2b303a,
    hair: 0x201c1a,
    hairHighlight: 0x3c3531,
    shoe: 0x2b303a,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA77E',
    avatarPrimary: '#25A55F',
    avatarHair: '#25A55F',
    avatarAccent: '#1C2026',
    style: 'ojol',
  },
  {
    id: 'starter-hakim',
    name: 'Hakim (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Hukum',
    skin: 0xe8bc98,
    skinShade: 0xd1a17b,
    outfit: 0x1f222a,
    outfitDark: 0x12141a,
    accent: 0xf7f8fa,
    secondary: 0x181a20,
    hair: 0x3a3d45,
    hairHighlight: 0x626773,
    shoe: 0x14161c,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#E8BC98',
    avatarPrimary: '#1F222A',
    avatarHair: '#3A3D45',
    avatarAccent: '#F7F8FA',
    style: 'hakim',
  },
  {
    id: 'starter-pedagang',
    name: 'Pedagang (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Pasar',
    skin: 0xdfa97f,
    skinShade: 0xc58e64,
    outfit: 0xd46a4c,
    outfitDark: 0xab4f35,
    accent: 0xf4dfba,
    secondary: 0x4b5c6b,
    hair: 0x241d19,
    hairHighlight: 0x453730,
    shoe: 0x5c3c28,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DFA97F',
    avatarPrimary: '#D46A4C',
    avatarHair: '#241D19',
    avatarAccent: '#F4DFBA',
    style: 'pedagang',
  },
  {
    id: 'starter-anak-sd',
    name: 'Anak SD (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Pelajar',
    skin: 0xf5caa6,
    skinShade: 0xe3b189,
    outfit: 0xf7f8fa,
    outfitDark: 0xd9dee6,
    accent: 0xc93b3b,
    secondary: 0xb83030,
    hair: 0x211b18,
    hairHighlight: 0x453932,
    shoe: 0x1e222a,
    faceOffsetY: -48,
    faceScale: 1.03,
    avatarSkin: '#F5CAA6',
    avatarPrimary: '#F7F8FA',
    avatarHair: '#211B18',
    avatarAccent: '#C93B3B',
    style: 'anak_sd',
  },
  {
    id: 'starter-nenek',
    name: 'Nenek (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Lansia',
    skin: 0xe6bc9b,
    skinShade: 0xd1a37f,
    outfit: 0x7b4c80,
    outfitDark: 0x5c3561,
    accent: 0xf0d6a8,
    secondary: 0x4a312c,
    hair: 0xd9dfe8,
    hairHighlight: 0xf2f5f9,
    shoe: 0x3b2a24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#E6BC9B',
    avatarPrimary: '#7B4C80',
    avatarHair: '#D9DFE8',
    avatarAccent: '#F0D6A8',
    style: 'nenek',
  },
  {
    id: 'starter-kucing',
    name: 'Kucing Oren (Hewan)',
    species: 'cat',
    category: 'hewan',
    roleLabel: 'Hewan · Kucing',
    skin: 0xf29938,
    skinShade: 0xd4781e,
    outfit: 0xf29938,
    outfitDark: 0xc96914,
    accent: 0xfff3de,
    secondary: 0xc96914,
    hair: 0xc96914,
    hairHighlight: 0xfbc268,
    shoe: 0xfff3de,
    faceOffsetY: -46,
    faceScale: 0.98,
    avatarSkin: '#F29938',
    avatarPrimary: '#F29938',
    avatarHair: '#C96914',
    avatarAccent: '#FFF3DE',
    style: 'kucing',
  },
  // 3 Karakter Hantu Komedi (Horor Lucu)
  {
    id: 'starter-pocong',
    name: 'Pocong (Hantu)',
    species: 'human',
    category: 'hantu',
    roleLabel: 'Hantu · Komedi',
    skin: 0xdbe6dc,
    skinShade: 0xb7c9ba,
    outfit: 0xf4f6f9,
    outfitDark: 0xd2dae6,
    accent: 0xb8c4d6,
    secondary: 0xe6ebf2,
    hair: 0xf4f6f9,
    hairHighlight: 0xffffff,
    shoe: 0xe6ebf2,
    faceOffsetY: -46,
    faceScale: 0.96,
    avatarSkin: '#DBE6DC',
    avatarPrimary: '#F4F6F9',
    avatarHair: '#D2DAE6',
    avatarAccent: '#B8C4D6',
    style: 'pocong',
  },
  {
    id: 'starter-kuntilanak',
    name: 'Kuntilanak (Hantu)',
    species: 'human',
    category: 'hantu',
    roleLabel: 'Hantu · Komedi',
    skin: 0xe7edf5,
    skinShade: 0xc8d4e5,
    outfit: 0xf6f9fc,
    outfitDark: 0xd3deec,
    accent: 0xd94b5a,
    secondary: 0xe9f0f8,
    hair: 0x181b24,
    hairHighlight: 0x353c4f,
    shoe: 0xdce6f2,
    faceOffsetY: -45,
    faceScale: 0.98,
    avatarSkin: '#E7EDF5',
    avatarPrimary: '#F6F9FC',
    avatarHair: '#181B24',
    avatarAccent: '#D94B5A',
    style: 'kuntilanak',
  },
  {
    id: 'starter-tuyul',
    name: 'Tuyul (Hantu)',
    species: 'human',
    category: 'hantu',
    roleLabel: 'Hantu · Komedi',
    skin: 0xb9d8b2,
    skinShade: 0x95b88e,
    outfit: 0xb9d8b2,
    outfitDark: 0x95b88e,
    accent: 0xf2c14e,
    secondary: 0xd64545,
    hair: 0xb9d8b2,
    hairHighlight: 0xe8f6e4,
    shoe: 0xb9d8b2,
    faceOffsetY: -45,
    faceScale: 1.02,
    avatarSkin: '#B9D8B2',
    avatarPrimary: '#B9D8B2',
    avatarHair: '#E8F6E4',
    avatarAccent: '#D64545',
    style: 'tuyul',
  },
];

export const BUILTIN_CHARACTER_IDS = new Set(
  BUILTIN_CHARACTER_META.map((m) => m.id)
);

export function getBuiltinMeta(
  id: string,
  rigId?: string
): BuiltinCharacterMeta | undefined {
  const direct = BUILTIN_CHARACTER_META.find((m) => m.id === id);
  if (direct) return direct;
  if (rigId) {
    const clean = rigId.replace(/^rig-/, '');
    return BUILTIN_CHARACTER_META.find((m) => m.id === clean);
  }
  return undefined;
}

export function isBuiltinCharacterId(id: string): boolean {
  return BUILTIN_CHARACTER_IDS.has(id);
}

export function createBuiltinCharacters(): CharacterAsset[] {
  const now = Date.now();
  return BUILTIN_CHARACTER_META.map((meta, idx) => ({
    id: meta.id,
    name: meta.name,
    sourceType: 'starter-vector-rig',
    sourceImageDataUrl: null,
    naturalWidth: 280,
    naturalHeight: 420,
    rig: {
      id: `rig-${meta.id}`,
      name: `Rig ${meta.roleLabel} · 14 Tulang`,
      bones: createStarterBones(),
      faceOverlay: {
        enabled: true,
        offsetX: 0,
        offsetY: meta.faceOffsetY,
        scale: meta.faceScale,
      },
      referenceHeight: 380,
    },
    createdAt: now - idx * 10,
    updatedAt: now - idx * 10,
  }));
}

function drawHumanPart(
  g: Graphics,
  meta: BuiltinCharacterMeta,
  boneId: BoneId
): void {
  const ink = 0x171a21;
  const { skin, skinShade, outfit, outfitDark, accent, secondary, hair, hairHighlight, shoe, style } = meta;

  switch (boneId) {
    case 'body': {
      // Lower pants / skirt
      if (
        style === 'sari' ||
        style === 'dewi' ||
        style === 'perawat' ||
        style === 'nenek' ||
        style === 'hakim' ||
        style === 'pocong' ||
        style === 'kuntilanak'
      ) {
        if (style === 'kuntilanak') {
          // Billowing ghostly white gown hem (scalloped bottom edge)
          g.moveTo(-38, -14)
            .lineTo(38, -14)
            .lineTo(54, 42)
            .quadraticCurveTo(38, 56, 24, 42)
            .quadraticCurveTo(10, 58, -4, 44)
            .quadraticCurveTo(-18, 58, -32, 42)
            .quadraticCurveTo(-44, 54, -54, 42)
            .closePath()
            .fill(outfit)
            .stroke({ color: ink, width: 3 });
          g.moveTo(-26, -6).quadraticCurveTo(-22, 18, -32, 36).stroke({ color: outfitDark, width: 3 });
          g.moveTo(22, -6).quadraticCurveTo(18, 18, 28, 36).stroke({ color: outfitDark, width: 3 });
        } else if (style === 'pocong') {
          // Tied candy-wrapper bottom shroud (kain kafan)
          g.moveTo(-38, -12)
            .lineTo(38, -12)
            .lineTo(30, 34)
            .quadraticCurveTo(0, 44, -30, 34)
            .closePath()
            .fill(outfit)
            .stroke({ color: ink, width: 3 });
          g.roundRect(-29, 10, 58, 9, 4).fill(accent).stroke({ color: ink, width: 2.2 });
          g.circle(-2, 14.5, 5).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        } else {
          g.moveTo(-36, -12)
            .lineTo(36, -12)
            .lineTo(48, 32)
            .quadraticCurveTo(0, 40, -48, 32)
            .closePath()
            .fill(secondary)
            .stroke({ color: ink, width: 3 });
          // Decorative batik/gold border on skirt
          if (style !== 'hakim') {
            g.moveTo(-44, 21)
              .quadraticCurveTo(0, 29, 44, 21)
              .stroke({ color: accent, width: style === 'nenek' ? 5 : 4 });
          }
        }
      } else {
        g.roundRect(-36, -12, 72, 34, 14)
          .fill(secondary)
          .stroke({ color: ink, width: 3 });
      }

      // Main torso jacket / blouse / batik shirt
      g.moveTo(-46, -98)
        .quadraticCurveTo(0, -108, 46, -98)
        .lineTo(40, 2)
        .quadraticCurveTo(0, 12, -40, 2)
        .closePath()
        .fill(outfit)
        .stroke({ color: ink, width: 3 });

      if (style === 'sunny' || style === 'raka') {
        // Open jacket / hoodie with inner shirt
        g.roundRect(-16, -99, 32, 102, 8)
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.moveTo(-16, -99).lineTo(-16, 2).moveTo(16, -99).lineTo(16, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(-24, -100).lineTo(-12, -82).lineTo(-4, -99).closePath().fill(outfitDark).stroke({ color: ink, width: 2 });
        g.moveTo(24, -100).lineTo(12, -82).lineTo(4, -99).closePath().fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'budi') {
        // Adventurer vest with pocket + strap
        g.roundRect(-14, -99, 28, 100, 6)
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.moveTo(-34, -98).lineTo(26, 2).stroke({ color: secondary, width: 7 });
        g.roundRect(-38, -48, 18, 18, 4).fill(outfitDark).stroke({ color: ink, width: 2 });
        g.roundRect(20, -48, 18, 18, 4).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'sari') {
        // Kebaya V-collar + ribbon bow
        g.moveTo(-16, -100)
          .lineTo(0, -64)
          .lineTo(16, -100)
          .closePath()
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.circle(0, -64, 5.5).fill(0xf06a82).stroke({ color: ink, width: 1.8 });
        g.roundRect(-38, -6, 76, 11, 5).fill(0xf06a82).stroke({ color: ink, width: 2 });
      } else if (style === 'dewi') {
        // Elegant tunic with golden diagonal sash
        g.moveTo(-32, -98)
          .lineTo(36, -6)
          .lineTo(18, 2)
          .lineTo(-44, -84)
          .closePath()
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.roundRect(-18, -101, 36, 12, 6).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'darma') {
        // Traditional batik shirt with gold diamond motif + buttons
        for (const ry of [-78, -50, -22]) {
          for (const rx of [-26, 0, 26]) {
            g.moveTo(rx, ry - 7)
              .lineTo(rx + 7, ry)
              .lineTo(rx, ry + 7)
              .lineTo(rx - 7, ry)
              .closePath()
              .fill({ color: accent, alpha: 0.72 });
          }
        }
        g.moveTo(0, -98).lineTo(0, 2).stroke({ color: outfitDark, width: 3 });
        for (const by of [-82, -62, -42, -22]) {
          g.circle(0, by, 3).fill(accent).stroke({ color: ink, width: 1.2 });
        }
      } else if (style === 'polisi' || style === 'satpam') {
        // Uniform shirt placket, dual chest pockets, badge & whistle cord
        g.moveTo(0, -98).lineTo(0, 2).stroke({ color: outfitDark, width: 2.8 });
        g.roundRect(-36, -74, 22, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.roundRect(14, -74, 22, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.circle(-25, -80, 6).fill(accent).stroke({ color: ink, width: 1.4 });
        g.moveTo(14, -98).quadraticCurveTo(28, -76, 18, -58).stroke({ color: accent, width: 3 });
        g.moveTo(-14, -100).lineTo(0, -82).lineTo(14, -100).stroke({ color: ink, width: 2.2 });
      } else if (style === 'tentara') {
        // Camo patches + tactical harness
        g.ellipse(-24, -68, 16, 11).fill(0x2f3e24);
        g.ellipse(22, -42, 18, 12).fill(0x6c5c3e);
        g.ellipse(-10, -24, 15, 10).fill(0x354729);
        g.ellipse(20, -82, 14, 9).fill(0x7c6f46);
        g.moveTo(-26, -100).lineTo(-26, 2).moveTo(26, -100).lineTo(26, 2).stroke({ color: 0x262e1e, width: 6 });
        g.roundRect(-38, -28, 76, 10, 3).fill(0x2f3626).stroke({ color: ink, width: 1.8 });
      } else if (style === 'dokter') {
        // White doctor coat open over teal shirt + stethoscope
        g.moveTo(-16, -100).lineTo(0, -36).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(-24, -98).quadraticCurveTo(-28, -54, -10, -48).stroke({ color: 0x242933, width: 4 });
        g.moveTo(24, -98).quadraticCurveTo(28, -54, 10, -48).stroke({ color: 0x242933, width: 4 });
        g.circle(0, -46, 7).fill(0xb8c2d0).stroke({ color: ink, width: 2 });
        g.roundRect(18, -42, 18, 20, 3).fill(outfitDark).stroke({ color: ink, width: 1.6 });
        g.moveTo(24, -42).lineTo(24, -52).stroke({ color: accent, width: 3 });
      } else if (style === 'perawat') {
        g.moveTo(-18, -100).lineTo(0, -72).lineTo(18, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.roundRect(-34, -68, 20, 18, 3).fill(accent).stroke({ color: ink, width: 1.6 });
        g.rect(-26, -64, 4, 10).fill(0xd94b4b);
        g.rect(-29, -61, 10, 4).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        // High-visibility yellow reflective stripes
        g.rect(-42, -52, 84, 10).fill(accent).stroke({ color: ink, width: 1.4 });
        g.rect(-40, -22, 80, 10).fill(accent).stroke({ color: ink, width: 1.4 });
        g.moveTo(-24, -98).lineTo(-24, 2).moveTo(24, -98).lineTo(24, 2).stroke({ color: outfitDark, width: 3 });
      } else if (style === 'guru') {
        // Warm batik/safari pocket shirt + collar + pen
        g.moveTo(-16, -100).lineTo(0, -76).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(0, -76).lineTo(0, 2).stroke({ color: outfitDark, width: 2.5 });
        g.roundRect(14, -68, 20, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.moveTo(20, -68).lineTo(20, -78).stroke({ color: 0x385c94, width: 3 });
        for (const ry of [-44, -22]) {
          g.circle(-22, ry, 4).fill({ color: accent, alpha: 0.65 });
          g.circle(22, ry, 4).fill({ color: accent, alpha: 0.65 });
        }
      } else if (style === 'koki') {
        // Double-breasted buttons + red neckerchief + dark apron waist
        g.moveTo(-18, -100).lineTo(0, -78).lineTo(18, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        for (const by of [-68, -50, -32]) {
          g.circle(-12, by, 3.2).fill(0x2d3138);
          g.circle(12, by, 3.2).fill(0x2d3138);
        }
        g.roundRect(-40, -14, 80, 24, 4).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'petani') {
        // Plaid farming shirt + cloth sash
        for (const gx of [-22, 0, 22]) {
          g.moveTo(gx, -96).lineTo(gx, 2).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        }
        for (const gy of [-72, -46, -20]) {
          g.moveTo(-40, gy).lineTo(40, gy).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        }
        g.roundRect(-40, -12, 80, 18, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'proyek') {
        // High-vis vest over dark tee + silver reflective strips
        g.rect(-42, -52, 84, 9).fill(accent).stroke({ color: ink, width: 1.2 });
        g.rect(-28, -98, 9, 98).fill(accent).stroke({ color: ink, width: 1.2 });
        g.rect(19, -98, 9, 98).fill(accent).stroke({ color: ink, width: 1.2 });
      } else if (style === 'ojol') {
        // Iconic green-black ride-hailing jacket
        g.roundRect(-14, -99, 28, 100, 6).fill(accent).stroke({ color: ink, width: 2 });
        g.rect(-43, -52, 86, 8).fill(0xd9f5df);
        g.moveTo(0, -99).lineTo(0, 2).stroke({ color: 0xe6f2ea, width: 2 });
      } else if (style === 'hakim') {
        // Black robe with crisp white judge collar bibs
        g.roundRect(-16, -100, 14, 34, 3).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(2, -100, 14, 34, 3).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-24, -102, 48, 10, 4).fill(outfitDark).stroke({ color: ink, width: 1.8 });
      } else if (style === 'pedagang') {
        // Market apron + waist money pouch
        g.roundRect(-26, -68, 52, 74, 8).fill(accent).stroke({ color: ink, width: 2.2 });
        g.moveTo(-22, -98).lineTo(-22, -68).moveTo(22, -98).lineTo(22, -68).stroke({ color: accent, width: 5 });
        g.roundRect(-30, -14, 60, 16, 6).fill(0x6e4a2d).stroke({ color: ink, width: 2 });
      } else if (style === 'anak_sd') {
        // Red & white Indonesian elementary school uniform + tie
        g.moveTo(-18, -100).lineTo(0, -80).lineTo(18, -100).closePath().fill(0xf0f2f6).stroke({ color: ink, width: 1.8 });
        g.poly([-5, -84, 5, -84, 8, -32, 0, -20, -8, -32]).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-38, -8, 76, 18, 4).fill(secondary).stroke({ color: ink, width: 2 });
      } else if (style === 'nenek') {
        // Traditional kebaya with soft golden brooches
        g.moveTo(-16, -100).lineTo(0, -56).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.circle(0, -68, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
        g.circle(0, -48, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
        g.circle(0, -28, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
      } else if (style === 'pocong') {
        // Wrapped kain kafan creases + tied ropes at chest & waist
        g.moveTo(-32, -82).quadraticCurveTo(0, -70, 32, -82).stroke({ color: outfitDark, width: 3 });
        g.moveTo(-34, -46).quadraticCurveTo(0, -34, 34, -46).stroke({ color: outfitDark, width: 3 });
        g.roundRect(-41, -18, 82, 10, 5).fill(accent).stroke({ color: ink, width: 2.2 });
        g.circle(0, -13, 5.5).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        // Cute funny stitched patch on chest
        g.roundRect(12, -70, 16, 14, 3).fill(0xf4c2cf).stroke({ color: ink, width: 1.6 });
      } else if (style === 'kuntilanak') {
        // Soft eerie vertical gown folds + tiny lace collar
        g.moveTo(-22, -96).quadraticCurveTo(-24, -44, -20, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(22, -96).quadraticCurveTo(24, -44, 20, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(-18, -100).quadraticCurveTo(0, -82, 18, -100).stroke({ color: outfitDark, width: 3 });
        // Long ghostly hair strands draping onto shoulders
        g.moveTo(-42, -100).quadraticCurveTo(-48, -68, -36, -42).lineTo(-26, -46).quadraticCurveTo(-34, -72, -26, -98).closePath().fill(hair).stroke({ color: ink, width: 2.2 });
        g.moveTo(42, -100).quadraticCurveTo(48, -68, 36, -42).lineTo(26, -46).quadraticCurveTo(34, -72, 26, -98).closePath().fill(hair).stroke({ color: ink, width: 2.2 });
      } else if (style === 'tuyul') {
        // Cute chubby green-grey belly + belly button + golden coin medallion!
        g.ellipse(0, -28, 28, 24).fill({ color: 0xd3ebcd, alpha: 0.55 });
        g.circle(0, -24, 3).fill(skinShade);
        // String + shiny gold coin necklace
        g.moveTo(-16, -98).quadraticCurveTo(0, -68, 16, -98).stroke({ color: 0x6b4b22, width: 2.6 });
        g.circle(0, -78, 9).fill(accent).stroke({ color: ink, width: 2 });
        g.rect(-2.5, -81.5, 5, 7).fill(0x9e7114);
        // Bright red comedy shorts waistband
        g.roundRect(-39, -12, 78, 18, 6).fill(secondary).stroke({ color: ink, width: 2.4 });
        g.moveTo(-36, -4).lineTo(36, -4).stroke({ color: 0xffffff, width: 3, alpha: 0.8 });
      }

      // Belt & buckle (skip for ghosts so their iconic outfits stay pure)
      if (style !== 'pocong' && style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-38, -5, 76, 10, 4).fill(0x2a3347).stroke({ color: ink, width: 2 });
        g.roundRect(-9, -6, 18, 12, 3).fill(style === 'dewi' || style === 'darma' ? accent : 0xe5a035).stroke({ color: ink, width: 1.8 });
      }
      // Neck
      g.roundRect(-12, -118, 24, 24, 8).fill(style === 'pocong' ? outfit : skinShade).stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        // Neck tie rope
        g.roundRect(-16, -109, 32, 8, 4).fill(accent).stroke({ color: ink, width: 2 });
      }
      break;
    }

    case 'head': {
      // Back hair silhouettes
      if (style === 'sari') {
        // Side ponytail + cute ribbon
        g.ellipse(54, -74, 24, 34).fill(hair).stroke({ color: ink, width: 3 });
        g.circle(46, -98, 9).fill(0xf06a82).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi' || style === 'guru') {
        // Flowing shoulder bob
        g.roundRect(-62, -104, 124, style === 'guru' ? 68 : 96, 36).fill(hair).stroke({ color: ink, width: 3 });
      } else if (style === 'nenek') {
        // Classic white hair bun (sanggul) with golden hairpin
        g.circle(46, -98, 22).fill(hair).stroke({ color: ink, width: 3 });
        g.moveTo(26, -110).lineTo(66, -86).stroke({ color: 0xf2c15a, width: 4, cap: 'round' });
      } else if (style === 'kuntilanak') {
        // Long dramatic flowing black ghost hair behind head & shoulders
        g.moveTo(-64, -102)
          .quadraticCurveTo(-72, -28, -58, 34)
          .quadraticCurveTo(-24, 22, 0, 36)
          .quadraticCurveTo(28, 20, 58, 34)
          .quadraticCurveTo(72, -28, 64, -102)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
      } else if (style === 'pocong') {
        // Iconic tied candy-wrapper topknot (tali pocong atas!)
        g.moveTo(-12, -112)
          .lineTo(-26, -148)
          .quadraticCurveTo(-12, -158, 0, -142)
          .quadraticCurveTo(14, -158, 26, -146)
          .lineTo(12, -112)
          .closePath()
          .fill(outfit)
          .stroke({ color: ink, width: 3 });
        g.roundRect(-18, -118, 36, 10, 4).fill(accent).stroke({ color: ink, width: 2.4 });
      }

      // Ears (covered by shroud on pocong, extra cute & slightly bigger on tuyul)
      if (style === 'tuyul') {
        g.ellipse(-56, -48, 15, 16).fill(skinShade).stroke({ color: ink, width: 2.8 });
        g.ellipse(56, -48, 15, 16).fill(skinShade).stroke({ color: ink, width: 2.8 });
      } else if (style !== 'pocong') {
        g.circle(-54, -48, 12).fill(skinShade).stroke({ color: ink, width: 2.8 });
        g.circle(54, -48, 12).fill(skinShade).stroke({ color: ink, width: 2.8 });
      }

      // Back hair cap / Pocong shroud hood
      if (style === 'pocong') {
        g.roundRect(-60, -114, 120, 122, 54).fill(outfit).stroke({ color: ink, width: 3.2 });
        // Shroud shadow edge around face opening
        g.ellipse(0, -48, 44, 42).fill(outfitDark).stroke({ color: ink, width: 2.4 });
      } else if (style !== 'dewi' && style !== 'tuyul') {
        g.roundRect(-56, -108, 112, 62, 34).fill(hair).stroke({ color: ink, width: 3 });
      }

      // Face
      if (style === 'pocong') {
        g.ellipse(0, -48, 39, 37).fill(skin).stroke({ color: ink, width: 2.2 });
        // Subtle funny dark under-eye rings + rosy comedy cheeks
        g.ellipse(-18, -42, 10, 5.5).fill({ color: 0x8ea49c, alpha: 0.45 });
        g.ellipse(18, -42, 10, 5.5).fill({ color: 0x8ea49c, alpha: 0.45 });
        g.circle(-24, -34, 5.5).fill({ color: 0xf2a3ad, alpha: 0.45 });
        g.circle(24, -34, 5.5).fill({ color: 0xf2a3ad, alpha: 0.45 });
      } else {
        g.roundRect(-52, -98, 104, 98, 44).fill(skin).stroke({ color: ink, width: 3 });
      }

      if (style === 'kuntilanak') {
        // Subtle spooky-cute eye shadow & pale rosy cheeks
        g.ellipse(-19, -46, 12, 6.5).fill({ color: 0x9aa4be, alpha: 0.35 });
        g.ellipse(19, -46, 12, 6.5).fill({ color: 0x9aa4be, alpha: 0.35 });
        g.circle(-28, -32, 6).fill({ color: 0xf08fa0, alpha: 0.35 });
        g.circle(28, -32, 6).fill({ color: 0xf08fa0, alpha: 0.35 });
      } else if (style === 'tuyul') {
        // Glossy shiny bald head highlight + funny rosy cheeks!
        g.ellipse(-16, -80, 18, 9).fill({ color: 0xffffff, alpha: 0.62 });
        g.circle(10, -84, 5.5).fill({ color: 0xffffff, alpha: 0.55 });
        g.circle(-28, -34, 6.5).fill({ color: 0xf08fa0, alpha: 0.42 });
        g.circle(28, -34, 6.5).fill({ color: 0xf08fa0, alpha: 0.42 });
      }

      // Front hair / hat styles
      if (style === 'sunny') {
        g.moveTo(-54, -68)
          .quadraticCurveTo(-58, -118, -6, -120)
          .quadraticCurveTo(42, -122, 55, -72)
          .quadraticCurveTo(32, -86, 14, -76)
          .quadraticCurveTo(-6, -98, -30, -82)
          .quadraticCurveTo(-44, -74, -54, -68)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-22, -106).quadraticCurveTo(4, -114, 24, -102).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'sari') {
        g.moveTo(-55, -62)
          .quadraticCurveTo(-56, -118, 0, -120)
          .quadraticCurveTo(56, -118, 55, -62)
          .quadraticCurveTo(28, -88, 0, -82)
          .quadraticCurveTo(-28, -88, -55, -62)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-22, -106).quadraticCurveTo(0, -113, 22, -105).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      } else if (style === 'budi') {
        // Spiky hair + orange bandana
        g.moveTo(-54, -70)
          .lineTo(-48, -112)
          .lineTo(-24, -102)
          .lineTo(-8, -124)
          .lineTo(14, -105)
          .lineTo(36, -120)
          .lineTo(54, -72)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.roundRect(-53, -84, 106, 13, 5).fill(0xe5a035).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi') {
        // Side-parted sleek bob + golden hairpin
        g.moveTo(-56, -42)
          .quadraticCurveTo(-60, -116, 0, -118)
          .quadraticCurveTo(60, -116, 56, -42)
          .quadraticCurveTo(44, -84, 12, -88)
          .quadraticCurveTo(-18, -76, -48, -68)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(16, -96).lineTo(44, -86).stroke({ color: accent, width: 4.5, cap: 'round' });
        g.circle(44, -86, 5).fill(accent).stroke({ color: ink, width: 1.5 });
      } else if (style === 'raka') {
        // Swept wavy hair + cool round glasses frame (drawn around eyes cleanly)
        g.moveTo(-55, -66)
          .quadraticCurveTo(-60, -118, 6, -122)
          .quadraticCurveTo(56, -118, 56, -68)
          .quadraticCurveTo(22, -96, -10, -84)
          .quadraticCurveTo(-34, -82, -55, -66)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-18, -109).quadraticCurveTo(8, -117, 30, -103).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'darma') {
        // Side white hair tufts + traditional dark peci/kopiah cap
        g.roundRect(-55, -76, 16, 30, 6).fill(hair).stroke({ color: ink, width: 2.4 });
        g.roundRect(39, -76, 16, 30, 6).fill(hair).stroke({ color: ink, width: 2.4 });
        g.roundRect(-48, -122, 96, 40, 9).fill(0x20232b).stroke({ color: ink, width: 3 });
        g.roundRect(-46, -89, 92, 6, 2).fill(accent);
      } else if (style === 'polisi' || style === 'satpam') {
        // Peaked service cap with emblem
        g.roundRect(-58, -126, 116, 40, 14).fill(style === 'polisi' ? 0x3d3024 : 0x1a2c4f).stroke({ color: ink, width: 3 });
        g.roundRect(-64, -92, 128, 12, 6).fill(0x16191f).stroke({ color: ink, width: 2.4 });
        g.circle(0, -108, 9).fill(style === 'polisi' ? 0xe5a035 : 0xeef2f6).stroke({ color: ink, width: 1.8 });
      } else if (style === 'tentara') {
        // Military green beret tilted with gold pin
        g.moveTo(-54, -84).quadraticCurveTo(-50, -132, 14, -128).quadraticCurveTo(64, -124, 58, -82).closePath().fill(0x264222).stroke({ color: ink, width: 3 });
        g.roundRect(-52, -90, 104, 10, 4).fill(0x1b2419).stroke({ color: ink, width: 2 });
        g.circle(-24, -104, 6.5).fill(0xe5a035).stroke({ color: ink, width: 1.5 });
      } else if (style === 'perawat') {
        // Classic hair + crisp white nurse cap with red cross
        g.moveTo(-55, -62).quadraticCurveTo(-56, -112, 0, -114).quadraticCurveTo(56, -112, 55, -62).quadraticCurveTo(28, -88, 0, -82).quadraticCurveTo(-28, -88, -55, -62).closePath().fill(hair).stroke({ color: ink, width: 2.8 });
        g.poly([-34, -102, -26, -132, 26, -132, 34, -102]).fill(0xffffff).stroke({ color: ink, width: 2.6 });
        g.rect(-4, -126, 8, 18).fill(0xd94b4b);
        g.rect(-9, -121, 18, 8).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        // Firefighter red helmet with yellow ridge & badge
        g.moveTo(-60, -76).quadraticCurveTo(-58, -134, 0, -134).quadraticCurveTo(58, -134, 60, -76).closePath().fill(outfit).stroke({ color: ink, width: 3 });
        g.roundRect(-66, -86, 132, 12, 6).fill(outfitDark).stroke({ color: ink, width: 2.4 });
        g.roundRect(-12, -132, 24, 38, 6).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'koki') {
        // Tall puffy white chef hat (toque)
        g.circle(-28, -128, 22).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(0, -136, 26).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(28, -128, 22).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.roundRect(-44, -122, 88, 38, 6).fill(0xffffff).stroke({ color: ink, width: 2.8 });
      } else if (style === 'petani') {
        // Wide conical Indonesian woven bamboo caping hat
        g.poly([-84, -84, 0, -144, 84, -84]).fill(0xe3c37f).stroke({ color: ink, width: 3 });
        g.moveTo(-60, -98).lineTo(60, -98).moveTo(-36, -118).lineTo(36, -118).stroke({ color: 0xb8914b, width: 2.2 });
        g.moveTo(-54, -84).quadraticCurveTo(0, -72, 54, -84).stroke({ color: 0x8c6239, width: 3 });
      } else if (style === 'proyek') {
        // Yellow construction hard hat
        g.moveTo(-58, -80).quadraticCurveTo(-56, -132, 0, -132).quadraticCurveTo(56, -132, 58, -80).closePath().fill(0xf5c93b).stroke({ color: ink, width: 3 });
        g.roundRect(-64, -86, 128, 11, 5).fill(0xd9a818).stroke({ color: ink, width: 2.4 });
        g.roundRect(-8, -132, 16, 46, 5).fill(0xffe066).stroke({ color: ink, width: 1.8 });
      } else if (style === 'ojol') {
        // Iconic green ride-hailing helmet with clear visor rim
        g.moveTo(-58, -68).quadraticCurveTo(-60, -128, 0, -128).quadraticCurveTo(60, -128, 58, -68).quadraticCurveTo(32, -88, 0, -88).quadraticCurveTo(-32, -88, -58, -68).closePath().fill(0x25a55f).stroke({ color: ink, width: 3 });
        g.roundRect(-52, -96, 104, 18, 8).fill({ color: 0xcbeeff, alpha: 0.48 }).stroke({ color: ink, width: 2 });
        g.rect(-56, -108, 112, 8).fill(0x182026);
      } else if (style === 'kuntilanak') {
        // Center-parted dramatic black bangs + tiny red flower ribbon accent
        g.moveTo(-56, -24)
          .quadraticCurveTo(-62, -116, 0, -118)
          .quadraticCurveTo(62, -116, 56, -24)
          .lineTo(42, -52)
          .quadraticCurveTo(22, -90, 0, -88)
          .quadraticCurveTo(-22, -90, -42, -52)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-20, -104).quadraticCurveTo(0, -112, 20, -104).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
        // Spooky-cute red ribbon flower on side
        g.circle(36, -92, 8).fill(accent).stroke({ color: ink, width: 1.8 });
        g.circle(36, -92, 3).fill(0xffe17d);
      } else if (style === 'dokter' || style === 'guru' || style === 'hakim' || style === 'anak_sd' || style === 'pedagang' || style === 'nenek') {
        // Neat hair / white hair for nenek
        g.moveTo(-55, -66)
          .quadraticCurveTo(-58, -118, 0, -120)
          .quadraticCurveTo(58, -118, 55, -66)
          .quadraticCurveTo(28, -90, 0, -84)
          .quadraticCurveTo(-28, -90, -55, -66)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        if (style === 'pedagang') {
          g.roundRect(-54, -90, 108, 12, 5).fill(0xd94b4b).stroke({ color: ink, width: 2 });
        }
        g.moveTo(-20, -106).quadraticCurveTo(0, -114, 20, -105).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      }

      // Cute subtle nose
      const noseColor = style === 'pocong' ? 0x8ea49c : style === 'kuntilanak' ? 0xaab6c9 : style === 'tuyul' ? 0x76996e : 0xb97c56;
      g.moveTo(5.5 * Math.cos(-0.3), -40 + 5.5 * Math.sin(-0.3))
        .arc(0, -40, 5.5, -0.3, Math.PI + 0.3)
        .stroke({ color: noseColor, width: 2.4, cap: 'round' });
      break;
    }

    case 'leftUpperArm':
    case 'rightUpperArm':
      // Rendered seamlessly by drawSeamlessBuiltinLimbs (no hard shoulder dot or closed seam)
      break;
    case 'leftForearm':
    case 'rightForearm':
      // Crisp wrist cuff band centered right on the forearm-to-hand joint (skip for bare tuyul/ghosts)
      if (style === 'pocong') {
        g.roundRect(-12, 35, 24, 11, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-12, 35, 24, 13, 5).fill(accent).stroke({ color: ink, width: 2.2 });
      }
      break;
    case 'leftHand':
      // Seamless wrist overlap + rounded hand & thumb
      g.circle(0, 13, 13.5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(6, 5, 10, 13, 5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.2 });
      g.circle(0, 2, 8.5).fill(style === 'pocong' ? outfit : skin);
      break;
    case 'rightHand':
      g.circle(0, 13, 13.5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(-16, 5, 10, 13, 5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.2 });
      g.circle(0, 2, 8.5).fill(style === 'pocong' ? outfit : skin);
      break;
    case 'leftThigh':
    case 'rightThigh':
      // Rendered seamlessly by drawSeamlessBuiltinLimbs (blends straight into hips & knees)
      break;
    case 'leftShin':
    case 'rightShin':
      // Crisp sock collar & stripe right above the shoe (skip for ghosts)
      if (style !== 'pocong' && style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-12.5, 36, 25, 24, 6).fill(accent).stroke({ color: ink, width: 2.3 });
        g.roundRect(-12.5, 40, 25, 4, 2).fill(outfit);
      }
      break;
    case 'leftFoot':
      g.moveTo(-26, 18)
        .quadraticCurveTo(-28, -2, -4, -4)
        .lineTo(14, -4)
        .quadraticCurveTo(22, 2, 18, 20)
        .quadraticCurveTo(0, 24, -26, 18)
        .closePath()
        .fill(style === 'pocong' ? outfit : style === 'tuyul' || style === 'kuntilanak' ? skin : shoe)
        .stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        g.roundRect(-22, 2, 36, 7, 3).fill(accent).stroke({ color: ink, width: 1.8 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-27, 15, 46, 7, 3).fill(outfit).stroke({ color: ink, width: 2 });
      }
      break;
    case 'rightFoot':
      g.moveTo(26, 18)
        .quadraticCurveTo(28, -2, 4, -4)
        .lineTo(-14, -4)
        .quadraticCurveTo(-22, 2, -18, 20)
        .quadraticCurveTo(0, 24, 26, 18)
        .closePath()
        .fill(style === 'pocong' ? outfit : style === 'tuyul' || style === 'kuntilanak' ? skin : shoe)
        .stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        g.roundRect(-14, 2, 36, 7, 3).fill(accent).stroke({ color: ink, width: 1.8 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-19, 15, 46, 7, 3).fill(outfit).stroke({ color: ink, width: 2 });
      }
      break;
  }
}

function drawCowPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const white = 0xfaf7f2;
  const spot = 0x2d2926;
  const pink = 0xf2a3ad;
  const horn = 0xe8c99b;
  const bell = 0xe5a035;
  const hoof = 0x3b322c;

  switch (boneId) {
    case 'body': {
      // Cute swinging tail behind body
      g.moveTo(36, 4)
        .quadraticCurveTo(68, 12, 62, 42)
        .stroke({ color: white, width: 9, cap: 'round' });
      g.moveTo(36, 4)
        .quadraticCurveTo(68, 12, 62, 42)
        .stroke({ color: ink, width: 2.4, cap: 'round' });
      g.ellipse(62, 46, 9, 13).fill(spot).stroke({ color: ink, width: 2.4 });

      // Plump cow belly torso
      g.roundRect(-52, -102, 104, 124, 48).fill(white).stroke({ color: ink, width: 3.2 });
      // Characteristic black cow patches
      g.ellipse(-26, -54, 22, 26).fill(spot);
      g.ellipse(28, -22, 20, 18).fill(spot);
      g.ellipse(16, -80, 16, 12).fill(spot);
      // Soft pink belly patch
      g.ellipse(0, -14, 24, 18).fill(pink).stroke({ color: ink, width: 2 });
      // Red collar & golden cowbell
      g.roundRect(-38, -108, 76, 14, 7).fill(0xd94b4b).stroke({ color: ink, width: 2.4 });
      g.circle(0, -88, 11).fill(bell).stroke({ color: ink, width: 2.4 });
      g.circle(0, -85, 3).fill(0x5c3c11);
      break;
    }
    case 'head': {
      // Cute curved horns
      g.moveTo(-36, -98).quadraticCurveTo(-58, -124, -44, -134).quadraticCurveTo(-30, -124, -22, -102).closePath().fill(horn).stroke({ color: ink, width: 2.8 });
      g.moveTo(36, -98).quadraticCurveTo(58, -124, 44, -134).quadraticCurveTo(30, -124, 22, -102).closePath().fill(horn).stroke({ color: ink, width: 2.8 });
      // Floppy ears
      g.ellipse(-62, -74, 20, 12).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(-62, -74, 12, 6).fill(pink);
      g.ellipse(62, -74, 20, 12).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(62, -74, 12, 6).fill(pink);
      // Rounded cow head
      g.roundRect(-54, -104, 108, 104, 42).fill(white).stroke({ color: ink, width: 3.2 });
      // Black eye patch spot
      g.ellipse(-26, -64, 24, 28).fill(spot);
      // Big friendly pink snout base
      g.roundRect(-42, -40, 84, 42, 22).fill(pink).stroke({ color: ink, width: 2.8 });
      // Nostrils
      g.ellipse(-16, -24, 5.5, 4).fill(0x6e3a42);
      g.ellipse(16, -24, 5.5, 4).fill(0x6e3a42);
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
      g.ellipse(0, 24, 10, 13).fill(spot);
      break;
    case 'leftForearm':
    case 'rightForearm':
      break;
    case 'leftHand':
    case 'rightHand':
      g.roundRect(-14, 0, 28, 24, 8).fill(hoof).stroke({ color: ink, width: 2.6 });
      g.moveTo(0, 6).lineTo(0, 24).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.ellipse(2, 22, 11, 15).fill(spot);
      break;
    case 'leftShin':
    case 'rightShin':
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.roundRect(-22, -2, 44, 24, 9).fill(hoof).stroke({ color: ink, width: 2.8 });
      g.moveTo(0, 4).lineTo(0, 22).stroke({ color: ink, width: 2.4 });
      break;
  }
}

function drawBirdPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const blue = 0x4ca6e0;
  const blueDark = 0x2a76aa;
  const belly = 0xfbe5a2;
  const orange = 0xf0932b;
  const crest = 0xf5b942;

  switch (boneId) {
    case 'body': {
      // Decorative fanned tail feathers behind
      g.moveTo(-22, -4)
        .lineTo(-56, 36)
        .lineTo(-34, 48)
        .lineTo(-10, 14)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.6 });
      g.moveTo(22, -4)
        .lineTo(56, 36)
        .lineTo(34, 48)
        .lineTo(10, 14)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.6 });

      // Plump teardrop bird torso
      g.ellipse(0, -44, 52, 66).fill(blue).stroke({ color: ink, width: 3.2 });
      // Cream chest feathers
      g.ellipse(0, -34, 34, 48).fill(belly).stroke({ color: ink, width: 2.2 });
      // Soft feather arcs on chest
      g.moveTo(-10 + 7 * Math.cos(0.2), -28 + 7 * Math.sin(0.2)).arc(-10, -28, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      g.moveTo(10 + 7 * Math.cos(0.2), -28 + 7 * Math.sin(0.2)).arc(10, -28, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      g.moveTo(7 * Math.cos(0.2), -12 + 7 * Math.sin(0.2)).arc(0, -12, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      break;
    }
    case 'head': {
      // Cute golden crest feathers
      g.moveTo(-10, -96)
        .quadraticCurveTo(-24, -128, -2, -124)
        .quadraticCurveTo(6, -138, 16, -118)
        .quadraticCurveTo(28, -126, 20, -94)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.8 });
      // Rounded bird head
      g.circle(0, -52, 50).fill(blue).stroke({ color: ink, width: 3.2 });
      // Cheek light circle behind eyes
      g.ellipse(0, -42, 36, 28).fill({ color: belly, alpha: 0.45 });
      break;
    }
    case 'leftUpperArm':
      g.moveTo(6, -12)
        .quadraticCurveTo(-28, 0, -24, 56)
        .quadraticCurveTo(-4, 68, 10, 42)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.8 });
      break;
    case 'rightUpperArm':
      g.moveTo(-6, -12)
        .quadraticCurveTo(28, 0, 24, 56)
        .quadraticCurveTo(4, 68, -10, 42)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.8 });
      break;
    case 'leftForearm':
      g.moveTo(4, -6)
        .quadraticCurveTo(-26, 12, -20, 58)
        .quadraticCurveTo(0, 62, 12, 30)
        .closePath()
        .fill(blue)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightForearm':
      g.moveTo(-4, -6)
        .quadraticCurveTo(26, 12, 20, 58)
        .quadraticCurveTo(0, 62, -12, 30)
        .closePath()
        .fill(blue)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftHand':
      g.moveTo(2, -4)
        .quadraticCurveTo(-18, 10, -14, 34)
        .quadraticCurveTo(2, 28, 8, 8)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'rightHand':
      g.moveTo(-2, -4)
        .quadraticCurveTo(18, 10, 14, 34)
        .quadraticCurveTo(-2, 28, -8, 8)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'leftThigh':
    case 'rightThigh':
    case 'leftShin':
    case 'rightShin':
      // Rendered seamlessly by drawSeamlessBuiltinLimbs
      break;
    case 'leftFoot':
    case 'rightFoot':
      // Cute 3-toed bird foot
      g.moveTo(0, -2)
        .lineTo(-22, 16)
        .moveTo(0, -2)
        .lineTo(0, 20)
        .moveTo(0, -2)
        .lineTo(22, 16)
        .stroke({ color: orange, width: 9, cap: 'round' });
      g.moveTo(0, -2)
        .lineTo(-22, 16)
        .moveTo(0, -2)
        .lineTo(0, 20)
        .moveTo(0, -2)
        .lineTo(22, 16)
        .stroke({ color: ink, width: 2.2, cap: 'round' });
      break;
  }
}

function drawFishPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf47c32;
  const gold = 0xffb84d;
  const cream = 0xfdf1d6;
  const deep = 0xd25517;

  switch (boneId) {
    case 'body': {
      // Sweeping dorsal fin top back
      g.moveTo(-18, -98)
        .quadraticCurveTo(0, -138, 22, -96)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });

      // Plump teardrop goldfish body
      g.ellipse(0, -42, 56, 68).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream koi patches & belly shine
      g.ellipse(0, -26, 36, 44).fill(cream);
      g.ellipse(-26, -64, 16, 12).fill(deep);
      g.ellipse(28, -50, 14, 18).fill(cream);
      // Decorative fish scale arcs
      for (const [sx, sy] of [
        [-14, -46],
        [14, -46],
        [0, -28],
        [-16, -12],
        [16, -12],
      ]) {
        g.moveTo(sx + 9 * Math.cos(0.2), sy + 9 * Math.sin(0.2))
          .arc(sx, sy, 9, 0.2, Math.PI - 0.2)
          .stroke({ color: 0xdf9b55, width: 2.2 });
      }
      break;
    }
    case 'head': {
      // Cute top fin crown
      g.moveTo(-26, -90)
        .quadraticCurveTo(0, -128, 26, -90)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.8 });
      // Rounded big cartoon fish head
      g.ellipse(0, -46, 56, 50).fill(orange).stroke({ color: ink, width: 3.2 });
      // Shiny cream highlight on forehead
      g.ellipse(-18, -74, 18, 10).fill({ color: cream, alpha: 0.72 });
      // Subtle cute gill curves
      g.moveTo(-40 + 14 * Math.cos(-0.7), -34 + 14 * Math.sin(-0.7))
        .arc(-40, -34, 14, -0.7, 0.7)
        .stroke({ color: deep, width: 3, cap: 'round' });
      g.moveTo(40 + 14 * Math.cos(Math.PI - 0.7), -34 + 14 * Math.sin(Math.PI - 0.7))
        .arc(40, -34, 14, Math.PI - 0.7, Math.PI + 0.7)
        .stroke({ color: deep, width: 3, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
      g.moveTo(4, -6)
        .quadraticCurveTo(-36, 0, -34, 48)
        .quadraticCurveTo(-6, 56, 10, 26)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightUpperArm':
      g.moveTo(-4, -6)
        .quadraticCurveTo(36, 0, 34, 48)
        .quadraticCurveTo(6, 56, -10, 26)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftForearm':
    case 'rightForearm':
      g.ellipse(0, 22, 16, 26).fill(cream).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftHand':
    case 'rightHand':
      g.ellipse(0, 10, 12, 18).fill(gold).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftThigh':
      // Left caudal flowing tail fin
      g.moveTo(8, -10)
        .quadraticCurveTo(-34, 24, -28, 70)
        .quadraticCurveTo(-2, 74, 12, 34)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightThigh':
      g.moveTo(-8, -10)
        .quadraticCurveTo(34, 24, 28, 70)
        .quadraticCurveTo(2, 74, -12, 34)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftShin':
      g.moveTo(4, -6)
        .quadraticCurveTo(-32, 26, -24, 64)
        .quadraticCurveTo(-2, 54, 8, 22)
        .closePath()
        .fill(orange)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'rightShin':
      g.moveTo(-4, -6)
        .quadraticCurveTo(32, 26, 24, 64)
        .quadraticCurveTo(2, 54, -8, 22)
        .closePath()
        .fill(orange)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.ellipse(0, 8, 18, 10).fill(cream).stroke({ color: ink, width: 2.2 });
      break;
  }
}

function drawCatPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf29938;
  const stripe = 0xc96914;
  const cream = 0xfff3de;
  const pink = 0xf2a3ad;
  const bell = 0xe5a035;

  switch (boneId) {
    case 'body': {
      // Cute curled orange tabby tail
      g.moveTo(30, 0)
        .bezierCurveTo(78, 8, 86, -48, 56, -72)
        .stroke({ color: orange, width: 16, cap: 'round' });
      g.moveTo(30, 0)
        .bezierCurveTo(78, 8, 86, -48, 56, -72)
        .stroke({ color: ink, width: 2.8, cap: 'round' });
      g.circle(56, -72, 6).fill(cream);

      // Plump cat torso
      g.roundRect(-48, -100, 96, 120, 44).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream chest/belly patch
      g.ellipse(0, -34, 28, 42).fill(cream);
      // Tabby stripes on flanks
      g.roundRect(-46, -66, 20, 8, 4).fill(stripe);
      g.roundRect(-46, -48, 16, 8, 4).fill(stripe);
      g.roundRect(26, -66, 20, 8, 4).fill(stripe);
      g.roundRect(30, -48, 16, 8, 4).fill(stripe);
      // Cute red collar + tiny gold bell
      g.roundRect(-36, -104, 72, 13, 6).fill(0xd94b4b).stroke({ color: ink, width: 2.2 });
      g.circle(0, -86, 9).fill(bell).stroke({ color: ink, width: 2 });
      g.circle(0, -84, 2.4).fill(0x5c3c11);
      break;
    }
    case 'head': {
      // Pointy cat ears
      g.poly([-50, -78, -46, -132, -12, -98]).fill(orange).stroke({ color: ink, width: 3 });
      g.poly([-42, -90, -40, -118, -22, -98]).fill(pink);
      g.poly([50, -78, 46, -132, 12, -98]).fill(orange).stroke({ color: ink, width: 3 });
      g.poly([42, -90, 40, -118, 22, -98]).fill(pink);
      // Fluffy rounded cat head
      g.roundRect(-56, -102, 112, 98, 44).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream muzzle cheeks
      g.ellipse(0, -28, 34, 22).fill(cream);
      // Forehead tabby M stripes
      g.roundRect(-4, -98, 8, 22, 4).fill(stripe);
      g.roundRect(-20, -94, 7, 16, 3.5).fill(stripe);
      g.roundRect(13, -94, 7, 16, 3.5).fill(stripe);
      // Cute pink triangle nose
      g.poly([-7, -34, 7, -34, 0, -26]).fill(pink).stroke({ color: ink, width: 1.6 });
      // Adorable whiskers
      g.moveTo(-34, -30).lineTo(-64, -36).moveTo(-34, -22).lineTo(-62, -20).stroke({ color: ink, width: 2.2, cap: 'round' });
      g.moveTo(34, -30).lineTo(64, -36).moveTo(34, -22).lineTo(62, -20).stroke({ color: ink, width: 2.2, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-11, 18, 11, 7, 3.5).fill(stripe);
      break;
    case 'leftForearm':
    case 'rightForearm':
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-11.5, 32, 23, 16, 8).fill(cream);
      break;
    case 'leftHand':
    case 'rightHand':
      g.circle(0, 12, 13.5).fill(cream).stroke({ color: ink, width: 2.6 });
      g.circle(0, 2, 8.5).fill(cream);
      g.circle(0, 14, 5).fill(pink);
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.roundRect(-20, -2, 40, 22, 11).fill(cream).stroke({ color: ink, width: 2.6 });
      break;
  }
}

function applyCharacter25DVolume(
  g: Graphics,
  boneId: BoneId,
  species: CharacterSpecies
): void {
  const shade = 0x0b0f18;
  const shine = 0xfff8e6;

  switch (boneId) {
    case 'body': {
      const rx = species === 'fish' || species === 'bird' ? 50 : species === 'cow' ? 48 : 40;
      // Soft top-left key-light sheen
      g.ellipse(-rx * 0.42, -62, rx * 0.34, 30).fill({ color: shine, alpha: 0.14 });
      // Soft bottom-right core occlusion for plump 2.5D volume
      g.roundRect(rx * 0.18, -86, rx * 0.72, 90, 22).fill({ color: shade, alpha: 0.11 });
      g.ellipse(0, -2, rx * 0.85, 11).fill({ color: shade, alpha: 0.12 });
      break;
    }
    case 'head': {
      // Soft rounded cheek/forehead specular highlight
      g.ellipse(-26, -74, 18, 12).fill({ color: shine, alpha: 0.18 });
      g.ellipse(-34, -56, 7, 5).fill({ color: shine, alpha: 0.22 });
      // Subtle lower-right jaw shading arc
      g.moveTo(6 + 42 * Math.cos(-0.35), -42 + 42 * Math.sin(-0.35))
        .arc(6, -42, 42, -0.35, 1.35)
        .stroke({ color: shade, width: 10, alpha: 0.09, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh':
    case 'leftForearm':
    case 'rightForearm':
    case 'leftShin':
    case 'rightShin': {
      // Soft limb shading is rendered smoothly along the bent limb centerline by drawSeamlessBuiltinLimbs
      break;
    }
    case 'leftFoot':
    case 'rightFoot': {
      g.ellipse(0, 14, 18, 4).fill({ color: shade, alpha: 0.14 });
      g.ellipse(-6, 4, 10, 4).fill({ color: shine, alpha: 0.18 });
      break;
    }
    case 'leftHand':
    case 'rightHand': {
      g.ellipse(-4, 8, 5, 4).fill({ color: shine, alpha: 0.18 });
      break;
    }
  }
}

function darkenHex(color: number, factor: number): number {
  const r = Math.max(0, Math.min(255, Math.round(((color >> 16) & 0xff) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((color >> 8) & 0xff) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((color & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

/**
 * True 2D side-profile human character facing +X (right).
 * Mirrored automatically by visualFlip.scale.x when facing left.
 */
function drawHumanSidePart(
  g: Graphics,
  meta: BuiltinCharacterMeta,
  boneId: BoneId
): void {
  const ink = 0x171a21;
  const {
    skin,
    skinShade,
    outfit,
    outfitDark,
    accent,
    secondary,
    hair,
    hairHighlight,
    shoe,
    style,
  } = meta;

  switch (boneId) {
    case 'body': {
      // Lower skirt / pants in true lateral profile
      if (
        style === 'sari' ||
        style === 'dewi' ||
        style === 'perawat' ||
        style === 'nenek' ||
        style === 'hakim' ||
        style === 'pocong' ||
        style === 'kuntilanak'
      ) {
        if (style === 'kuntilanak') {
          g.moveTo(-26, -14)
            .lineTo(26, -14)
            .lineTo(38, 42)
            .quadraticCurveTo(22, 54, 8, 42)
            .quadraticCurveTo(-8, 56, -24, 42)
            .quadraticCurveTo(-34, 52, -38, 42)
            .closePath()
            .fill(outfit)
            .stroke({ color: ink, width: 3 });
        } else if (style === 'pocong') {
          g.moveTo(-26, -12)
            .lineTo(26, -12)
            .lineTo(22, 34)
            .quadraticCurveTo(0, 42, -22, 34)
            .closePath()
            .fill(outfit)
            .stroke({ color: ink, width: 3 });
          g.roundRect(-22, 10, 44, 9, 4).fill(accent).stroke({ color: ink, width: 2 });
        } else {
          g.moveTo(-24, -12)
            .lineTo(25, -12)
            .lineTo(34, 32)
            .quadraticCurveTo(2, 39, -30, 32)
            .closePath()
            .fill(secondary)
            .stroke({ color: ink, width: 3 });
          if (style !== 'hakim') {
            g.moveTo(-28, 22)
              .quadraticCurveTo(2, 28, 31, 22)
              .stroke({ color: accent, width: style === 'nenek' ? 5 : 4 });
          }
        }
      } else {
        g.roundRect(-24, -12, 48, 34, 14)
          .fill(secondary)
          .stroke({ color: ink, width: 3 });
      }

      // True side-profile torso (curved chest toward +X, flatter back toward -X)
      g.moveTo(-24, -96)
        .quadraticCurveTo(-2, -106, 22, -96)
        .quadraticCurveTo(33, -62, 26, -24)
        .lineTo(24, 2)
        .quadraticCurveTo(0, 10, -24, 2)
        .quadraticCurveTo(-29, -46, -24, -96)
        .closePath()
        .fill(outfit)
        .stroke({ color: ink, width: 3 });

      // Subtle back-side shading for crisp volume
      g.roundRect(-26, -90, 14, 88, 7).fill({ color: 0x0b0f18, alpha: 0.12 });

      // Style-specific side-profile torso details
      if (style === 'sunny' || style === 'raka') {
        g.roundRect(10, -96, 15, 98, 6).fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(10, -96).lineTo(10, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(8, -98).lineTo(22, -78).lineTo(2, -96).closePath().fill(outfitDark).stroke({ color: ink, width: 1.8 });
      } else if (style === 'budi') {
        g.roundRect(10, -96, 14, 98, 5).fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(-18, -96).lineTo(20, 2).stroke({ color: secondary, width: 6 });
        g.roundRect(-14, -46, 20, 18, 4).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'sari') {
        g.moveTo(4, -98).lineTo(25, -62).lineTo(22, -96).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.circle(23, -62, 5).fill(0xf06a82).stroke({ color: ink, width: 1.6 });
        g.roundRect(-25, -6, 51, 10, 5).fill(0xf06a82).stroke({ color: ink, width: 2 });
      } else if (style === 'dewi') {
        g.moveTo(-16, -96).lineTo(26, -4).lineTo(12, 2).lineTo(-24, -76).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.roundRect(-16, -100, 32, 11, 5).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'darma') {
        for (const ry of [-76, -48, -22]) {
          for (const rx of [-12, 10]) {
            g.moveTo(rx, ry - 6).lineTo(rx + 6, ry).lineTo(rx, ry + 6).lineTo(rx - 6, ry).closePath().fill({ color: accent, alpha: 0.72 });
          }
        }
        g.moveTo(22, -94).lineTo(22, 0).stroke({ color: outfitDark, width: 2.5 });
      } else if (style === 'polisi' || style === 'satpam') {
        g.roundRect(2, -74, 18, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.circle(12, -82, 5.5).fill(accent).stroke({ color: ink, width: 1.4 });
        g.moveTo(-8, -96).quadraticCurveTo(18, -74, 12, -56).stroke({ color: accent, width: 2.8 });
      } else if (style === 'tentara') {
        g.ellipse(-10, -68, 12, 10).fill(0x2f3e24);
        g.ellipse(10, -40, 13, 10).fill(0x6c5c3e);
        g.ellipse(-4, -22, 12, 8).fill(0x354729);
        g.moveTo(6, -98).lineTo(6, 2).stroke({ color: 0x262e1e, width: 6 });
        g.roundRect(-25, -28, 51, 10, 3).fill(0x2f3626).stroke({ color: ink, width: 1.8 });
      } else if (style === 'dokter') {
        g.moveTo(12, -96).lineTo(25, -42).lineTo(25, -96).closePath().fill(accent).stroke({ color: ink, width: 1.8 });
        g.moveTo(-4, -96).quadraticCurveTo(14, -56, 20, -46).stroke({ color: 0x242933, width: 3.8 });
        g.circle(20, -46, 6).fill(0xb8c2d0).stroke({ color: ink, width: 1.8 });
        g.roundRect(-4, -40, 18, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.6 });
      } else if (style === 'perawat') {
        g.moveTo(10, -98).lineTo(25, -72).lineTo(24, -96).closePath().fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-2, -68, 18, 16, 3).fill(accent).stroke({ color: ink, width: 1.5 });
        g.rect(5, -64, 3.5, 9).fill(0xd94b4b);
        g.rect(2.5, -61.5, 8.5, 3.5).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        g.rect(-26, -52, 53, 10).fill(accent).stroke({ color: ink, width: 1.4 });
        g.rect(-25, -22, 50, 10).fill(accent).stroke({ color: ink, width: 1.4 });
      } else if (style === 'guru') {
        g.moveTo(8, -98).lineTo(24, -76).lineTo(22, -96).closePath().fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-2, -68, 18, 17, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.moveTo(4, -68).lineTo(4, -78).stroke({ color: 0x385c94, width: 3 });
      } else if (style === 'koki') {
        g.moveTo(6, -98).lineTo(25, -76).lineTo(22, -96).closePath().fill(accent).stroke({ color: ink, width: 1.8 });
        for (const by of [-68, -50, -32]) {
          g.circle(16, by, 3).fill(0x2d3138);
        }
        g.roundRect(-25, -14, 51, 24, 4).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'petani') {
        g.moveTo(0, -96).lineTo(0, 2).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        for (const gy of [-72, -46, -20]) {
          g.moveTo(-25, gy).lineTo(25, gy).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        }
        g.roundRect(-25, -12, 51, 18, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'proyek') {
        g.rect(-26, -52, 53, 9).fill(accent).stroke({ color: ink, width: 1.2 });
        g.rect(4, -98, 9, 98).fill(accent).stroke({ color: ink, width: 1.2 });
      } else if (style === 'ojol') {
        g.roundRect(10, -96, 15, 98, 5).fill(accent).stroke({ color: ink, width: 2 });
        g.rect(-27, -52, 55, 8).fill(0xd9f5df);
      } else if (style === 'hakim') {
        g.roundRect(10, -98, 12, 32, 3).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-22, -101, 44, 10, 4).fill(outfitDark).stroke({ color: ink, width: 1.8 });
      } else if (style === 'pedagang') {
        g.roundRect(4, -68, 22, 72, 6).fill(accent).stroke({ color: ink, width: 2.2 });
        g.moveTo(8, -96).lineTo(8, -68).stroke({ color: accent, width: 5 });
        g.roundRect(-24, -14, 50, 15, 5).fill(0x6e4a2d).stroke({ color: ink, width: 2 });
      } else if (style === 'anak_sd') {
        g.moveTo(10, -98).lineTo(25, -78).lineTo(24, -96).closePath().fill(0xf0f2f6).stroke({ color: ink, width: 1.8 });
        g.poly([14, -84, 21, -84, 26, -30, 18, -20, 12, -32]).fill(accent).stroke({ color: ink, width: 1.6 });
        g.roundRect(-25, -8, 51, 18, 4).fill(secondary).stroke({ color: ink, width: 2 });
      } else if (style === 'nenek') {
        g.moveTo(6, -98).lineTo(24, -56).lineTo(23, -96).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.circle(21, -66, 4.5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
        g.circle(21, -46, 4.5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
      } else if (style === 'pocong') {
        g.moveTo(-22, -78).quadraticCurveTo(4, -68, 24, -78).stroke({ color: outfitDark, width: 2.8 });
        g.moveTo(-24, -44).quadraticCurveTo(2, -34, 24, -44).stroke({ color: outfitDark, width: 2.8 });
        g.roundRect(-26, -18, 52, 10, 5).fill(accent).stroke({ color: ink, width: 2.2 });
      } else if (style === 'kuntilanak') {
        g.moveTo(-14, -92).quadraticCurveTo(-18, -42, -16, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(-24, -98).quadraticCurveTo(-30, -56, -18, -32).lineTo(-6, -38).quadraticCurveTo(-12, -68, -6, -96).closePath().fill(hair).stroke({ color: ink, width: 2 });
      } else if (style === 'tuyul') {
        g.ellipse(12, -28, 14, 22).fill({ color: 0xd3ebcd, alpha: 0.55 });
        g.moveTo(0, -96).quadraticCurveTo(18, -72, 22, -76).stroke({ color: 0x6b4b22, width: 2.4 });
        g.circle(22, -76, 7.5).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-25, -12, 51, 18, 6).fill(secondary).stroke({ color: ink, width: 2.2 });
      }

      // Side-profile belt & front-edge buckle (skip for ghosts)
      if (style !== 'pocong' && style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-25, -5, 51, 10, 4).fill(0x2a3347).stroke({ color: ink, width: 2 });
        g.roundRect(14, -6, 13, 12, 3)
          .fill(style === 'dewi' || style === 'darma' ? accent : 0xe5a035)
          .stroke({ color: ink, width: 1.8 });
      }
      // Neck angled slightly forward
      g.roundRect(-10, -118, 22, 25, 8).fill(style === 'pocong' ? outfit : skinShade).stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        g.roundRect(-14, -109, 28, 8, 4).fill(accent).stroke({ color: ink, width: 2 });
      }
      break;
    }

    case 'head': {
      // Back hair silhouettes trailing behind skull (-X)
      if (style === 'sari') {
        g.ellipse(-54, -72, 24, 34).fill(hair).stroke({ color: ink, width: 3 });
        g.circle(-38, -94, 9).fill(0xf06a82).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi' || style === 'guru') {
        g.moveTo(-48, -92)
          .quadraticCurveTo(-56, -42, -38, style === 'guru' ? -24 : -8)
          .lineTo(-4, -18)
          .lineTo(-2, -98)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
      } else if (style === 'nenek') {
        g.circle(-48, -92, 21).fill(hair).stroke({ color: ink, width: 3 });
        g.moveTo(-64, -106).lineTo(-28, -80).stroke({ color: 0xf2c15a, width: 4, cap: 'round' });
      } else if (style === 'kuntilanak') {
        g.moveTo(-54, -96)
          .quadraticCurveTo(-74, -22, -52, 36)
          .quadraticCurveTo(-18, 20, -2, 32)
          .lineTo(-4, -98)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
      } else if (style === 'pocong') {
        g.moveTo(-16, -110)
          .lineTo(-28, -148)
          .quadraticCurveTo(-8, -158, 6, -142)
          .quadraticCurveTo(18, -156, 26, -144)
          .lineTo(10, -108)
          .closePath()
          .fill(outfit)
          .stroke({ color: ink, width: 3 });
        g.roundRect(-20, -118, 40, 10, 4).fill(accent).stroke({ color: ink, width: 2.2 });
      }

      // True side-profile head silhouette facing +X (rounded cranium + forehead + nose + chin!)
      g.moveTo(-18, -4)
        .quadraticCurveTo(-48, -14, -46, -54)
        .quadraticCurveTo(-44, -102, 2, -102)
        .quadraticCurveTo(38, -100, 42, -62)
        // Subtle nose bridge + protruding cartoon nose pointing +X!
        .lineTo(52, -44)
        .quadraticCurveTo(54, -36, 43, -34)
        // Upper lip / mouth curve / rounded chin
        .lineTo(42, -16)
        .quadraticCurveTo(38, -2, 10, -2)
        .closePath()
        .fill(skin)
        .stroke({ color: ink, width: 3 });

      // Side cheek highlight & subtle jawline shading
      g.ellipse(8, -74, 15, 10).fill({ color: 0xfff8e6, alpha: 0.16 });
      g.moveTo(-4 + 30 * Math.cos(0.85), -36 + 30 * Math.sin(0.85))
        .arc(-4, -36, 30, 0.85, 2.1)
        .stroke({ color: 0x0b0f18, width: 7, alpha: 0.08, cap: 'round' });

      // Single profile ear set toward the back-middle of the head
      g.ellipse(-16, -46, 10, 13).fill(skinShade).stroke({ color: ink, width: 2.6 });
      g.moveTo(-16 + 5 * Math.cos(1.2), -46 + 5 * Math.sin(1.2))
        .arc(-16, -46, 5, 1.2, 4.9)
        .stroke({ color: 0xb97c56, width: 1.8, cap: 'round' });

      // Side-profile hair & hats matching every single character style
      if (style === 'sunny') {
        g.moveTo(-42, -40)
          .quadraticCurveTo(-56, -78, -32, -112)
          .quadraticCurveTo(8, -128, 42, -96)
          .lineTo(50, -78)
          .quadraticCurveTo(28, -86, 12, -74)
          .quadraticCurveTo(-12, -90, -18, -60)
          .lineTo(-26, -38)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-18, -104).quadraticCurveTo(8, -114, 28, -100).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'sari') {
        g.moveTo(-42, -38)
          .quadraticCurveTo(-52, -104, -2, -116)
          .quadraticCurveTo(38, -116, 44, -72)
          .quadraticCurveTo(18, -88, -6, -74)
          .quadraticCurveTo(-24, -64, -28, -36)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-16, -102).quadraticCurveTo(8, -112, 26, -98).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      } else if (style === 'budi') {
        g.moveTo(-42, -44)
          .lineTo(-52, -88)
          .lineTo(-30, -104)
          .lineTo(-14, -124)
          .lineTo(8, -106)
          .lineTo(30, -120)
          .lineTo(44, -84)
          .lineTo(-16, -76)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.roundRect(-45, -86, 86, 12, 5).fill(0xe5a035).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi') {
        g.moveTo(-44, -28)
          .quadraticCurveTo(-54, -108, -2, -114)
          .quadraticCurveTo(40, -112, 43, -68)
          .quadraticCurveTo(18, -84, -8, -74)
          .quadraticCurveTo(-24, -62, -28, -28)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-2, -92).lineTo(26, -84).stroke({ color: accent, width: 4.5, cap: 'round' });
        g.circle(26, -84, 4.5).fill(accent).stroke({ color: ink, width: 1.5 });
      } else if (style === 'raka') {
        g.moveTo(-42, -42)
          .quadraticCurveTo(-52, -104, 0, -118)
          .quadraticCurveTo(40, -118, 48, -78)
          .quadraticCurveTo(22, -90, 0, -76)
          .quadraticCurveTo(-20, -68, -26, -40)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-12, -104).quadraticCurveTo(12, -112, 30, -98).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'darma') {
        g.roundRect(-42, -82, 24, 34, 8).fill(hair).stroke({ color: ink, width: 2.4 });
        g.roundRect(-44, -122, 84, 40, 8).fill(0x20232b).stroke({ color: ink, width: 3 });
        g.roundRect(-42, -89, 80, 6, 2).fill(accent);
      } else if (style === 'polisi' || style === 'satpam') {
        // Side-view peaked service cap with crisp forward brim visor!
        g.roundRect(-46, -124, 90, 38, 13)
          .fill(style === 'polisi' ? 0x3d3024 : 0x1a2c4f)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-44, -90)
          .lineTo(64, -84)
          .quadraticCurveTo(60, -74, 34, -78)
          .lineTo(-42, -82)
          .closePath()
          .fill(0x16191f)
          .stroke({ color: ink, width: 2.4 });
        g.circle(32, -106, 7).fill(style === 'polisi' ? 0xe5a035 : 0xeef2f6).stroke({ color: ink, width: 1.6 });
      } else if (style === 'tentara') {
        g.moveTo(-46, -84).quadraticCurveTo(-50, -130, 6, -126).quadraticCurveTo(48, -120, 44, -82).closePath().fill(0x264222).stroke({ color: ink, width: 3 });
        g.roundRect(-44, -90, 88, 10, 4).fill(0x1b2419).stroke({ color: ink, width: 2 });
        g.circle(24, -104, 6).fill(0xe5a035).stroke({ color: ink, width: 1.5 });
      } else if (style === 'perawat') {
        g.moveTo(-42, -40).quadraticCurveTo(-50, -104, -2, -110).quadraticCurveTo(38, -110, 42, -70).quadraticCurveTo(18, -86, -8, -74).quadraticCurveTo(-24, -64, -28, -40).closePath().fill(hair).stroke({ color: ink, width: 2.8 });
        g.poly([-28, -104, -18, -134, 24, -130, 28, -100]).fill(0xffffff).stroke({ color: ink, width: 2.6 });
        g.rect(2, -124, 7, 16).fill(0xd94b4b);
        g.rect(-2.5, -119.5, 16, 7).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        g.moveTo(-48, -78).quadraticCurveTo(-48, -134, 0, -132).quadraticCurveTo(46, -130, 48, -78).closePath().fill(outfit).stroke({ color: ink, width: 3 });
        g.moveTo(-62, -74).lineTo(60, -78).quadraticCurveTo(56, -88, 42, -88).lineTo(-46, -86).closePath().fill(outfitDark).stroke({ color: ink, width: 2.4 });
        g.roundRect(-6, -130, 20, 36, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'koki') {
        g.circle(-20, -126, 20).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(2, -136, 24).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(24, -126, 20).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.roundRect(-36, -120, 74, 36, 6).fill(0xffffff).stroke({ color: ink, width: 2.8 });
      } else if (style === 'petani') {
        g.poly([-74, -84, 2, -144, 78, -82]).fill(0xe3c37f).stroke({ color: ink, width: 3 });
        g.moveTo(-54, -98).lineTo(58, -96).moveTo(-30, -118).lineTo(34, -116).stroke({ color: 0xb8914b, width: 2.2 });
        g.moveTo(-46, -84).quadraticCurveTo(2, -74, 48, -82).stroke({ color: 0x8c6239, width: 3 });
      } else if (style === 'proyek') {
        g.moveTo(-46, -80).quadraticCurveTo(-46, -132, 0, -130).quadraticCurveTo(44, -128, 46, -80).closePath().fill(0xf5c93b).stroke({ color: ink, width: 3 });
        g.moveTo(-50, -78).lineTo(58, -78).quadraticCurveTo(56, -88, 40, -88).lineTo(-46, -86).closePath().fill(0xd9a818).stroke({ color: ink, width: 2.4 });
        g.roundRect(0, -130, 14, 44, 5).fill(0xffe066).stroke({ color: ink, width: 1.8 });
      } else if (style === 'ojol') {
        g.moveTo(-46, -34)
          .quadraticCurveTo(-58, -126, 0, -126)
          .quadraticCurveTo(50, -124, 48, -72)
          .lineTo(14, -76)
          .quadraticCurveTo(-18, -70, -24, -30)
          .closePath()
          .fill(0x25a55f)
          .stroke({ color: ink, width: 3 });
        g.roundRect(14, -96, 38, 22, 8).fill({ color: 0xcbeeff, alpha: 0.52 }).stroke({ color: ink, width: 2 });
        g.rect(-46, -108, 92, 8).fill(0x182026);
      } else if (style === 'pocong') {
        // Side-profile shroud hood wrapping back & top of head
        g.moveTo(4, -112)
          .quadraticCurveTo(-58, -112, -56, -50)
          .quadraticCurveTo(-56, 8, 2, 10)
          .lineTo(14, -2)
          .quadraticCurveTo(-16, -8, -14, -52)
          .quadraticCurveTo(-12, -88, 26, -86)
          .quadraticCurveTo(36, -108, 4, -112)
          .closePath()
          .fill(outfit)
          .stroke({ color: ink, width: 3 });
      } else if (style === 'kuntilanak') {
        g.moveTo(-46, -24)
          .quadraticCurveTo(-58, -112, -2, -116)
          .quadraticCurveTo(42, -114, 44, -72)
          .quadraticCurveTo(18, -88, -6, -74)
          .quadraticCurveTo(-24, -60, -24, -24)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.circle(8, -92, 7.5).fill(accent).stroke({ color: ink, width: 1.8 });
        g.circle(8, -92, 2.8).fill(0xffe17d);
      } else if (style === 'tuyul') {
        // Glossy bald shine in side profile!
        g.ellipse(-6, -82, 16, 8).fill({ color: 0xffffff, alpha: 0.6 });
        g.circle(18, -82, 4.5).fill({ color: 0xffffff, alpha: 0.55 });
      } else {
        g.moveTo(-42, -40)
          .quadraticCurveTo(-52, -108, -2, -116)
          .quadraticCurveTo(40, -114, 44, -74)
          .quadraticCurveTo(18, -88, -6, -74)
          .quadraticCurveTo(-24, -64, -26, -38)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        if (style === 'pedagang') {
          g.roundRect(-45, -88, 88, 12, 5).fill(0xd94b4b).stroke({ color: ink, width: 2 });
        }
        g.moveTo(-14, -102).quadraticCurveTo(8, -112, 26, -98).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      }
      break;
    }

    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh':
      break;
    case 'leftForearm':
      if (style === 'pocong') {
        g.roundRect(-11, 35, 22, 11, 5).fill(darkenHex(accent, 0.85)).stroke({ color: ink, width: 2 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-11, 35, 22, 13, 5).fill(darkenHex(accent, 0.85)).stroke({ color: ink, width: 2.2 });
      }
      break;
    case 'rightForearm':
      if (style === 'pocong') {
        g.roundRect(-11, 35, 22, 11, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-11, 35, 22, 13, 5).fill(accent).stroke({ color: ink, width: 2.2 });
      }
      break;
    case 'leftHand': {
      const s = darkenHex(style === 'pocong' ? outfit : skin, 0.86);
      g.circle(2, 13, 12.5).fill(s).stroke({ color: ink, width: 2.6 });
      g.roundRect(6, 4, 11, 10, 5).fill(s).stroke({ color: ink, width: 2.1 });
      g.circle(0, 2, 8).fill(s);
      break;
    }
    case 'rightHand':
      g.circle(2, 13, 12.5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(6, 4, 11, 10, 5).fill(style === 'pocong' ? outfit : skin).stroke({ color: ink, width: 2.1 });
      g.circle(0, 2, 8).fill(style === 'pocong' ? outfit : skin);
      break;
    case 'leftShin':
      if (style !== 'pocong' && style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-11.5, 36, 23, 24, 6).fill(darkenHex(accent, 0.85)).stroke({ color: ink, width: 2.3 });
        g.roundRect(-11.5, 40, 23, 4, 2).fill(darkenHex(outfit, 0.85));
      }
      break;
    case 'rightShin':
      if (style !== 'pocong' && style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-11.5, 36, 23, 24, 6).fill(accent).stroke({ color: ink, width: 2.3 });
        g.roundRect(-11.5, 40, 23, 4, 2).fill(outfit);
      }
      break;
    case 'leftFoot': {
      const baseFoot = style === 'pocong' ? outfit : style === 'tuyul' || style === 'kuntilanak' ? skin : shoe;
      const sh = darkenHex(baseFoot, 0.82);
      g.moveTo(-14, 18)
        .lineTo(-14, -2)
        .lineTo(6, -2)
        .quadraticCurveTo(22, 0, 34, 10)
        .quadraticCurveTo(38, 19, 26, 21)
        .lineTo(-12, 21)
        .closePath()
        .fill(sh)
        .stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        g.roundRect(-12, 2, 26, 6.5, 3).fill(darkenHex(accent, 0.82)).stroke({ color: ink, width: 1.8 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-14, 15, 48, 6.5, 3).fill(darkenHex(outfit, 0.82)).stroke({ color: ink, width: 2 });
      }
      break;
    }
    case 'rightFoot': {
      const baseFoot = style === 'pocong' ? outfit : style === 'tuyul' || style === 'kuntilanak' ? skin : shoe;
      g.moveTo(-14, 18)
        .lineTo(-14, -2)
        .lineTo(6, -2)
        .quadraticCurveTo(22, 0, 34, 10)
        .quadraticCurveTo(38, 19, 26, 21)
        .lineTo(-12, 21)
        .closePath()
        .fill(baseFoot)
        .stroke({ color: ink, width: 2.8 });
      if (style === 'pocong') {
        g.roundRect(-12, 2, 26, 6.5, 3).fill(accent).stroke({ color: ink, width: 1.8 });
      } else if (style !== 'kuntilanak' && style !== 'tuyul') {
        g.roundRect(-14, 15, 48, 6.5, 3).fill(outfit).stroke({ color: ink, width: 2 });
      }
      break;
    }
  }
}

function drawCowSidePart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const white = 0xfaf7f2;
  const spot = 0x2d2926;
  const pink = 0xf2a3ad;
  const horn = 0xe8c99b;
  const bell = 0xe5a035;
  const hoof = 0x3b322c;

  switch (boneId) {
    case 'body':
      // Swinging tail rising from back (-X)
      g.moveTo(-36, -6)
        .quadraticCurveTo(-70, 6, -62, 42)
        .stroke({ color: white, width: 9, cap: 'round' });
      g.moveTo(-36, -6)
        .quadraticCurveTo(-70, 6, -62, 42)
        .stroke({ color: ink, width: 2.4, cap: 'round' });
      g.ellipse(-62, 46, 9, 13).fill(spot).stroke({ color: ink, width: 2.4 });
      // Plump side-view cow torso
      g.roundRect(-38, -100, 76, 122, 36).fill(white).stroke({ color: ink, width: 3.2 });
      g.ellipse(-12, -52, 20, 24).fill(spot);
      g.ellipse(16, -24, 14, 16).fill(spot);
      g.ellipse(18, -12, 16, 18).fill(pink).stroke({ color: ink, width: 2 });
      g.roundRect(-28, -106, 58, 14, 7).fill(0xd94b4b).stroke({ color: ink, width: 2.4 });
      g.circle(26, -86, 10).fill(bell).stroke({ color: ink, width: 2.2 });
      break;
    case 'head':
      // Curved horn & floppy ear on back-top
      g.moveTo(-16, -98).quadraticCurveTo(-36, -128, -18, -134).quadraticCurveTo(-4, -124, -4, -102).closePath().fill(horn).stroke({ color: ink, width: 2.8 });
      g.ellipse(-26, -74, 22, 12).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(-26, -74, 13, 6).fill(pink);
      // True side-profile cow head with forward pink snout pointing +X
      g.roundRect(-42, -100, 78, 96, 36).fill(white).stroke({ color: ink, width: 3.2 });
      g.ellipse(-4, -64, 20, 24).fill(spot);
      g.roundRect(12, -46, 48, 44, 20).fill(pink).stroke({ color: ink, width: 2.8 });
      g.ellipse(42, -30, 5.5, 4).fill(0x6e3a42);
      break;
    case 'leftUpperArm':
    case 'rightUpperArm':
      g.ellipse(0, 24, 9, 12).fill(spot);
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.ellipse(0, 22, 10, 14).fill(spot);
      break;
    case 'leftHand':
      g.roundRect(-10, 0, 26, 22, 7).fill(darkenHex(hoof, 0.85)).stroke({ color: ink, width: 2.5 });
      break;
    case 'rightHand':
      g.roundRect(-10, 0, 26, 22, 7).fill(hoof).stroke({ color: ink, width: 2.5 });
      break;
    case 'leftFoot':
      g.roundRect(-12, -2, 34, 22, 8).fill(darkenHex(hoof, 0.85)).stroke({ color: ink, width: 2.6 });
      break;
    case 'rightFoot':
      g.roundRect(-12, -2, 34, 22, 8).fill(hoof).stroke({ color: ink, width: 2.6 });
      break;
    default:
      break;
  }
}

function drawBirdSidePart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const blue = 0x4ca6e0;
  const blueDark = 0x2a76aa;
  const belly = 0xfbe5a2;
  const orange = 0xf0932b;
  const crest = 0xf5b942;

  switch (boneId) {
    case 'body':
      // Sweeping tail feathers projecting cleanly backward (-X)
      g.moveTo(-22, -14)
        .lineTo(-76, -8)
        .lineTo(-68, 12)
        .lineTo(-78, 28)
        .lineTo(-24, 16)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.8 });
      // Side-profile plump bird body facing +X
      g.ellipse(0, -44, 42, 62).fill(blue).stroke({ color: ink, width: 3.2 });
      // Cream chest curving along front edge (+X)
      g.ellipse(16, -34, 24, 44).fill(belly).stroke({ color: ink, width: 2 });
      break;
    case 'head':
      // Crest sweeping backward
      g.moveTo(-8, -96)
        .quadraticCurveTo(-34, -124, -14, -122)
        .quadraticCurveTo(-18, -138, 2, -120)
        .quadraticCurveTo(10, -130, 14, -96)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.8 });
      g.circle(4, -52, 46).fill(blue).stroke({ color: ink, width: 3.2 });
      g.ellipse(20, -44, 22, 24).fill({ color: belly, alpha: 0.45 });
      break;
    case 'leftUpperArm':
      g.moveTo(-2, -10).quadraticCurveTo(-28, 14, -16, 56).quadraticCurveTo(8, 60, 14, 28).closePath().fill(darkenHex(blueDark, 0.85)).stroke({ color: ink, width: 2.6 });
      break;
    case 'rightUpperArm':
      g.moveTo(-2, -10).quadraticCurveTo(-28, 14, -16, 56).quadraticCurveTo(8, 60, 14, 28).closePath().fill(blueDark).stroke({ color: ink, width: 2.8 });
      break;
    case 'leftForearm':
    case 'rightForearm':
      g.moveTo(-2, -6).quadraticCurveTo(-24, 16, -12, 54).quadraticCurveTo(8, 54, 12, 26).closePath().fill(blue).stroke({ color: ink, width: 2.6 });
      break;
    case 'leftHand':
    case 'rightHand':
      g.moveTo(0, -4).quadraticCurveTo(-16, 12, -10, 32).quadraticCurveTo(6, 26, 8, 6).closePath().fill(crest).stroke({ color: ink, width: 2.4 });
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.moveTo(-12, 16).lineTo(0, 0).lineTo(28, 12).moveTo(0, 0).lineTo(22, 20).stroke({ color: orange, width: 8.5, cap: 'round' });
      g.moveTo(-12, 16).lineTo(0, 0).lineTo(28, 12).moveTo(0, 0).lineTo(22, 20).stroke({ color: ink, width: 2.1, cap: 'round' });
      break;
    default:
      break;
  }
}

function drawCatSidePart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf29938;
  const stripe = 0xc96914;
  const cream = 0xfff3de;
  const pink = 0xf2a3ad;
  const bell = 0xe5a035;

  switch (boneId) {
    case 'body':
      // Curled tail arching dramatically behind (-X)
      g.moveTo(-26, -2)
        .bezierCurveTo(-78, 8, -92, -48, -56, -74)
        .stroke({ color: orange, width: 15, cap: 'round' });
      g.moveTo(-26, -2)
        .bezierCurveTo(-78, 8, -92, -48, -56, -74)
        .stroke({ color: ink, width: 2.8, cap: 'round' });
      g.circle(-56, -74, 6).fill(cream);
      // Side-profile plump cat torso
      g.roundRect(-34, -98, 68, 118, 34).fill(orange).stroke({ color: ink, width: 3.2 });
      g.ellipse(18, -32, 16, 40).fill(cream);
      g.roundRect(-32, -66, 20, 8, 4).fill(stripe);
      g.roundRect(-32, -48, 16, 8, 4).fill(stripe);
      g.roundRect(-24, -104, 52, 12, 6).fill(0xd94b4b).stroke({ color: ink, width: 2.2 });
      g.circle(24, -86, 8.5).fill(bell).stroke({ color: ink, width: 2 });
      break;
    case 'head':
      // Back ear slightly behind
      g.poly([-8, -86, -12, -132, 18, -96]).fill(darkenHex(orange, 0.88)).stroke({ color: ink, width: 2.8 });
      // Fluffy side cat head + forward muzzle pointing +X
      g.roundRect(-42, -98, 84, 92, 40).fill(orange).stroke({ color: ink, width: 3.2 });
      g.ellipse(34, -28, 22, 18).fill(cream).stroke({ color: ink, width: 2.4 });
      // Front pointy ear
      g.poly([-28, -82, -24, -132, 8, -98]).fill(orange).stroke({ color: ink, width: 3 });
      g.poly([-22, -92, -20, -118, -4, -98]).fill(pink);
      // Side tabby stripes
      g.roundRect(-34, -76, 16, 7, 3.5).fill(stripe);
      g.roundRect(-34, -60, 14, 7, 3.5).fill(stripe);
      // Pink nose on front tip + whiskers pointing right
      g.poly([46, -34, 56, -32, 48, -24]).fill(pink).stroke({ color: ink, width: 1.5 });
      g.moveTo(32, -28).lineTo(66, -34).moveTo(32, -22).lineTo(66, -18).stroke({ color: ink, width: 2.2, cap: 'round' });
      break;
    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-10, 18, 10, 7, 3.5).fill(stripe);
      break;
    case 'leftForearm':
    case 'rightForearm':
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-11, 32, 22, 16, 8).fill(cream);
      break;
    case 'leftHand':
      g.circle(3, 12, 12.5).fill(darkenHex(cream, 0.88)).stroke({ color: ink, width: 2.6 });
      g.circle(0, 2, 8).fill(darkenHex(cream, 0.88));
      break;
    case 'rightHand':
      g.circle(3, 12, 12.5).fill(cream).stroke({ color: ink, width: 2.6 });
      g.circle(0, 2, 8).fill(cream);
      break;
    case 'leftFoot':
      g.roundRect(-12, -2, 34, 22, 11).fill(darkenHex(cream, 0.88)).stroke({ color: ink, width: 2.6 });
      break;
    case 'rightFoot':
      g.roundRect(-12, -2, 34, 22, 11).fill(cream).stroke({ color: ink, width: 2.6 });
      break;
  }
}

function drawFishSidePart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf47c32;
  const gold = 0xffb84d;
  const cream = 0xfdf1d6;
  const deep = 0xd25517;

  switch (boneId) {
    case 'body':
      // Classic sweeping goldfish tail behind (-X)
      g.moveTo(-40, -40)
        .quadraticCurveTo(-96, -86, -88, -36)
        .quadraticCurveTo(-96, 12, -40, -24)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.8 });
      // Top dorsal fin
      g.moveTo(-26, -86).quadraticCurveTo(-8, -134, 20, -88).closePath().fill(gold).stroke({ color: ink, width: 2.6 });
      // Streamlined side-profile fish body
      g.ellipse(2, -40, 58, 52).fill(orange).stroke({ color: ink, width: 3.2 });
      g.ellipse(10, -24, 34, 28).fill(cream);
      g.ellipse(-18, -58, 16, 12).fill(deep);
      for (const [sx, sy] of [
        [-12, -42],
        [8, -42],
        [-2, -24],
      ]) {
        g.moveTo(sx + 8.5 * Math.cos(0.2), sy + 8.5 * Math.sin(0.2))
          .arc(sx, sy, 8.5, 0.2, Math.PI - 0.2)
          .stroke({ color: 0xdf9b55, width: 2.2 });
      }
      break;
    case 'head':
      g.ellipse(8, -44, 52, 46).fill(orange).stroke({ color: ink, width: 3.2 });
      g.ellipse(-4, -68, 18, 9).fill({ color: cream, alpha: 0.72 });
      g.moveTo(-18 + 16 * Math.cos(Math.PI - 0.7), -32 + 16 * Math.sin(Math.PI - 0.7))
        .arc(-18, -32, 16, Math.PI - 0.7, Math.PI + 0.7)
        .stroke({ color: deep, width: 3, cap: 'round' });
      break;
    case 'leftUpperArm':
    case 'rightUpperArm':
      g.moveTo(0, -4).quadraticCurveTo(-30, 8, -28, 44).quadraticCurveTo(-2, 48, 8, 20).closePath().fill(gold).stroke({ color: ink, width: 2.4 });
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.moveTo(0, -4).quadraticCurveTo(-22, 18, -16, 48).quadraticCurveTo(4, 48, 8, 18).closePath().fill(gold).stroke({ color: ink, width: 2.4 });
      break;
    default:
      break;
  }
}

export function buildBuiltinPartGraphics(
  characterId: string,
  boneId: BoneId,
  rigId?: string,
  view: CharacterViewProfile = 'front'
): Graphics {
  const g = new Graphics();
  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];

  if (view === 'side') {
    if (meta.species === 'cow') {
      drawCowSidePart(g, boneId);
    } else if (meta.species === 'bird') {
      drawBirdSidePart(g, boneId);
    } else if (meta.species === 'fish') {
      drawFishSidePart(g, boneId);
    } else if (meta.species === 'cat') {
      drawCatSidePart(g, boneId);
    } else {
      drawHumanSidePart(g, meta, boneId);
    }
    return g;
  }

  if (meta.species === 'cow') {
    drawCowPart(g, boneId);
  } else if (meta.species === 'bird') {
    drawBirdPart(g, boneId);
  } else if (meta.species === 'fish') {
    drawFishPart(g, boneId);
  } else if (meta.species === 'cat') {
    drawCatPart(g, boneId);
  } else {
    drawHumanPart(g, meta, boneId);
  }
  applyCharacter25DVolume(g, boneId, meta.species);
  return g;
}

export interface SeamlessLimbLayers {
  backArm: Graphics;
  frontArm: Graphics;
  leftLeg: Graphics;
  rightLeg: Graphics;
  hipWeld: Graphics;
  shoulderWeld: Graphics;
}

interface JointPt {
  x: number;
  y: number;
}

function drawCapsuleChain(
  g: Graphics,
  a: JointPt,
  b: JointPt,
  c: JointPt,
  upperWidth: number,
  lowerWidth: number,
  upperFill: number,
  lowerFill: number,
  ink: number,
  outlineWidth: number
): void {
  // Pass 1: Continuous outer ink silhouette with rounded caps & joins (zero internal joint seams!)
  if (upperFill === lowerFill && Math.abs(upperWidth - lowerWidth) < 3) {
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .stroke({
        color: ink,
        width: (upperWidth + lowerWidth) * 0.5 + outlineWidth * 2,
        cap: 'round',
        join: 'round',
      });
  } else {
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .stroke({ color: ink, width: upperWidth + outlineWidth * 2, cap: 'round' });
    g.moveTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .stroke({ color: ink, width: lowerWidth + outlineWidth * 2, cap: 'round' });
  }

  // Pass 2: Seamless interior fill (merges shoulder-elbow-wrist and hip-knee-ankle smoothly!)
  if (upperFill === lowerFill) {
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .stroke({
        color: upperFill,
        width: Math.max(upperWidth, lowerWidth) - 0.5,
        cap: 'round',
        join: 'round',
      });
  } else {
    // Draw lower segment (skin/shin) first, then overlap rounded sleeve/shorts hem cleanly over joint
    g.moveTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .stroke({ color: lowerFill, width: lowerWidth, cap: 'round' });
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .stroke({ color: upperFill, width: upperWidth, cap: 'round' });
    // Soft hem shadow ring right under sleeve/shorts cuff
    g.circle(b.x, b.y, upperWidth * 0.44).fill({ color: upperFill, alpha: 0.96 });
  }

  // Pass 3: Subtle 2.5D cylindrical sheen gliding along the bent limb centerline
  const dx1 = b.x - a.x;
  const dy1 = b.y - a.y;
  const len1 = Math.max(1, Math.hypot(dx1, dy1));
  const nx1 = -dy1 / len1;
  const ny1 = dx1 / len1;
  const off1 = upperWidth * 0.2;
  g.moveTo(a.x + nx1 * off1, a.y + ny1 * off1)
    .lineTo(b.x + nx1 * off1, b.y + ny1 * off1)
    .stroke({
      color: 0xfff8e6,
      width: Math.max(3, upperWidth * 0.22),
      cap: 'round',
      alpha: 0.14,
    });
}

function drawLimbWeldCap(
  g: Graphics,
  p: JointPt,
  torsoRef: JointPt,
  radius: number,
  fill: number,
  ink: number,
  drawCrease = true
): void {
  // Smooth fill patch overlapping the shoulder/hip seam so limb grows directly from torso
  const mx = p.x * 0.72 + torsoRef.x * 0.28;
  const my = p.y * 0.78 + torsoRef.y * 0.22;
  g.ellipse(mx, my, radius * 1.15, radius * 0.96).fill(fill);
  g.circle(p.x, p.y, radius * 0.95).fill(fill);

  if (drawCrease) {
    // Delicate armpit fold only on underside — reads like a hand-drawn 2D cartoon rig
    const side = p.x >= torsoRef.x ? 1 : -1;
    g.moveTo(p.x - side * (radius * 0.75), p.y + radius * 0.85)
      .quadraticCurveTo(
        p.x - side * (radius * 0.25),
        p.y + radius * 0.35,
        p.x - side * (radius * 0.8),
        p.y + radius * 0.1
      )
      .stroke({ color: ink, width: 2, cap: 'round', alpha: 0.5 });
  }
}

/**
 * Draws seamless dual-pass limbs (shoulders, elbows, wrists, hips/waist, knees, ankles)
 * using live FK world bone coordinates for starter-vector-rig characters.
 */
export function drawSeamlessBuiltinLimbs(
  layers: SeamlessLimbLayers,
  wbMap: Record<BoneId, JointPt>,
  characterId: string,
  rigId?: string,
  view: CharacterViewProfile = 'front'
): void {
  layers.backArm.clear();
  layers.frontArm.clear();
  layers.leftLeg.clear();
  layers.rightLeg.clear();
  layers.hipWeld.clear();
  layers.shoulderWeld.clear();

  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];
  if (meta.species === 'fish') return;

  const ink = 0x171a21;
  const isSide = view === 'side';
  const body = wbMap.body;
  const lUA = wbMap.leftUpperArm;
  const lFA = wbMap.leftForearm;
  const lH = wbMap.leftHand;
  const rUA = wbMap.rightUpperArm;
  const rFA = wbMap.rightForearm;
  const rH = wbMap.rightHand;
  const lTh = wbMap.leftThigh;
  const lSh = wbMap.leftShin;
  const lFt = wbMap.leftFoot;
  const rTh = wbMap.rightThigh;
  const rSh = wbMap.rightShin;
  const rFt = wbMap.rightFoot;

  if (meta.species === 'bird') {
    drawCapsuleChain(
      layers.leftLeg,
      lTh,
      lSh,
      lFt,
      14,
      11,
      isSide ? darkenHex(0xf0932b, 0.84) : 0xf0932b,
      isSide ? darkenHex(0xf0932b, 0.84) : 0xf0932b,
      ink,
      2.3
    );
    drawCapsuleChain(layers.rightLeg, rTh, rSh, rFt, 14, 11, 0xf0932b, 0xf0932b, ink, 2.3);
    return;
  }

  let upperArmFill = meta.outfit;
  let forearmFill = meta.outfit;
  let shoulderFill = meta.outfit;
  let thighFill = meta.secondary;
  let shinFill = meta.secondary;
  let hipFill = meta.secondary;
  let armUpperW = isSide ? 22 : 24;
  let armLowerW = isSide ? 20 : 22;
  let legUpperW = isSide ? 26 : 28;
  let legLowerW = isSide ? 21 : 22;
  let isSkirt = false;

  if (meta.species === 'cow') {
    upperArmFill = 0xfaf7f2;
    forearmFill = 0xfaf7f2;
    shoulderFill = 0xfaf7f2;
    thighFill = 0xfaf7f2;
    shinFill = 0xfaf7f2;
    hipFill = 0xfaf7f2;
    armUpperW = isSide ? 24 : 26;
    armLowerW = isSide ? 22 : 24;
    legUpperW = isSide ? 28 : 30;
    legLowerW = isSide ? 23 : 25;
  } else if (meta.species === 'cat') {
    upperArmFill = 0xf29938;
    forearmFill = 0xf29938;
    shoulderFill = 0xf29938;
    thighFill = 0xf29938;
    shinFill = 0xf29938;
    hipFill = 0xf29938;
    armUpperW = isSide ? 24 : 26;
    armLowerW = isSide ? 21 : 23;
    legUpperW = isSide ? 26 : 28;
    legLowerW = isSide ? 21 : 23;
  } else {
    forearmFill =
      meta.style === 'budi' || meta.style === 'tuyul' ? meta.skin : meta.outfit;
    shinFill =
      meta.style === 'raka' || meta.style === 'darma' || meta.style === 'pocong'
        ? meta.secondary
        : meta.skin;
    if (meta.style === 'pocong') {
      thighFill = meta.outfit;
      shinFill = meta.outfit;
      hipFill = meta.outfit;
    }
    isSkirt =
      meta.style === 'sari' ||
      meta.style === 'dewi' ||
      meta.style === 'perawat' ||
      meta.style === 'nenek' ||
      meta.style === 'hakim' ||
      meta.style === 'pocong' ||
      meta.style === 'kuntilanak';
  }

  // Far limbs slightly shaded in side view so swinging arms/legs read with crystal-clear 2.5D depth
  const backUpperArmFill = isSide ? darkenHex(upperArmFill, 0.84) : upperArmFill;
  const backForearmFill = isSide ? darkenHex(forearmFill, 0.84) : forearmFill;
  const backThighFill = isSide ? darkenHex(thighFill, 0.82) : thighFill;
  const backShinFill = isSide ? darkenHex(shinFill, 0.82) : shinFill;

  // Back arm (left / far)
  drawCapsuleChain(
    layers.backArm,
    lUA,
    lFA,
    lH,
    armUpperW,
    armLowerW,
    backUpperArmFill,
    backForearmFill,
    ink,
    2.6
  );
  // Front arm (right / near)
  drawCapsuleChain(
    layers.frontArm,
    rUA,
    rFA,
    rH,
    armUpperW,
    armLowerW,
    upperArmFill,
    forearmFill,
    ink,
    2.6
  );
  // Legs (left / far & right / near)
  drawCapsuleChain(
    layers.leftLeg,
    lTh,
    lSh,
    lFt,
    legUpperW,
    legLowerW,
    backThighFill,
    backShinFill,
    ink,
    2.6
  );
  drawCapsuleChain(
    layers.rightLeg,
    rTh,
    rSh,
    rFt,
    legUpperW,
    legLowerW,
    thighFill,
    shinFill,
    ink,
    2.6
  );

  // Seamless shoulder welds
  const torsoShoulderCenter: JointPt = {
    x: (lUA.x + rUA.x) * 0.5,
    y: (lUA.y + rUA.y) * 0.5 + 4,
  };
  drawLimbWeldCap(
    layers.shoulderWeld,
    rUA,
    torsoShoulderCenter,
    armUpperW * (isSide ? 0.52 : 0.5),
    shoulderFill,
    ink,
    meta.species === 'human' && !isSide
  );
  if (!isSide) {
    drawLimbWeldCap(
      layers.shoulderWeld,
      lUA,
      torsoShoulderCenter,
      armUpperW * 0.44,
      shoulderFill,
      ink,
      false
    );
  }

  // Seamless waist / pelvis / hip bridge
  if (!isSkirt) {
    const hipMidX = (lTh.x + rTh.x) * 0.5;
    const hipMidY = (lTh.y + rTh.y) * 0.5;
    if (isSide) {
      layers.hipWeld.ellipse(hipMidX, hipMidY + 8, 22, 11).fill(hipFill);
      layers.hipWeld.circle(rTh.x, rTh.y + 6, legUpperW * 0.48).fill(hipFill);
    } else if (meta.species === 'human') {
      // Keep belt & buckle (y <= 5) 100% crisp while blending lower pants into both thighs seamlessly
      layers.hipWeld.ellipse(hipMidX, hipMidY + 9, 34, 12).fill(hipFill);
      layers.hipWeld.circle(lTh.x, lTh.y + 6, legUpperW * 0.5).fill(hipFill);
      layers.hipWeld.circle(rTh.x, rTh.y + 6, legUpperW * 0.5).fill(hipFill);
      layers.hipWeld.ellipse(body.x, body.y + 11, 28, 9).fill(hipFill);
    } else {
      layers.hipWeld.ellipse(hipMidX, hipMidY + 4, 33, 13).fill(hipFill);
      layers.hipWeld.circle(lTh.x, lTh.y + 2, legUpperW * 0.49).fill(hipFill);
      layers.hipWeld.circle(rTh.x, rTh.y + 2, legUpperW * 0.49).fill(hipFill);
    }
  }
}

export interface FaceOverlayLayers {
  eyes: Graphics;
  brows: Graphics;
  mouth: Graphics;
  extras?: Graphics;
}

export function drawBuiltinFaceLayers(
  layers: FaceOverlayLayers,
  expression: ExpressionId,
  elapsedTime: number,
  characterId: string,
  rigId?: string,
  isTalking = false,
  blinkOpenOverride?: number,
  view: CharacterViewProfile = 'front'
): void {
  const extrasG = layers.extras ?? layers.eyes;
  const cleared = new Set<Graphics>();
  for (const target of [extrasG, layers.eyes, layers.brows, layers.mouth]) {
    if (!cleared.has(target)) {
      target.clear();
      cleared.add(target);
    }
  }
  if (view === 'side') {
    drawBuiltinSideFaceInternal(
      layers.eyes,
      layers.brows,
      layers.mouth,
      extrasG,
      expression,
      elapsedTime,
      characterId,
      rigId,
      isTalking,
      blinkOpenOverride
    );
    return;
  }
  drawBuiltinFaceInternal(
    layers.eyes,
    layers.brows,
    layers.mouth,
    extrasG,
    expression,
    elapsedTime,
    characterId,
    rigId,
    isTalking,
    blinkOpenOverride
  );
}

export function drawBuiltinFaceOverlay(
  g: Graphics,
  expression: ExpressionId,
  elapsedTime: number,
  characterId: string,
  rigId?: string,
  isTalking = false,
  blinkOpenOverride?: number,
  view: CharacterViewProfile = 'front'
): void {
  g.clear();
  if (view === 'side') {
    drawBuiltinSideFaceInternal(
      g,
      g,
      g,
      g,
      expression,
      elapsedTime,
      characterId,
      rigId,
      isTalking,
      blinkOpenOverride
    );
    return;
  }
  drawBuiltinFaceInternal(
    g,
    g,
    g,
    g,
    expression,
    elapsedTime,
    characterId,
    rigId,
    isTalking,
    blinkOpenOverride
  );
}

function drawBuiltinSideFaceInternal(
  eyesG: Graphics,
  browsG: Graphics,
  mouthG: Graphics,
  extrasG: Graphics,
  expression: ExpressionId,
  elapsedTime: number,
  characterId: string,
  rigId?: string,
  isTalking = false,
  blinkOpenOverride?: number
): void {
  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];
  const face = evaluateFaceExpression(
    expression,
    elapsedTime,
    isTalking,
    blinkOpenOverride
  );
  const ink = 0x171a21;

  // Cheek blush on the visible side face
  if (face.showBlush && meta.species !== 'cow') {
    extrasG.ellipse(16, 12, 10, 5.5).fill({ color: 0xea7a7a, alpha: 0.44 });
  }

  // Single expressive side-profile eye looking forward (+X)
  const eyeX = meta.species === 'bird' ? 22 : meta.species === 'fish' ? 30 : 20;
  const eyeY = meta.species === 'cow' ? -14 : meta.species === 'fish' ? -6 : -6;
  const eyeW = meta.species === 'fish' ? 11.5 : 9.8;
  const open = face.rightEyeOpen;
  const h = Math.max(2, (meta.species === 'fish' ? 12.5 : 11.5) * open);

  if (open <= 0.14) {
    eyesG
      .moveTo(eyeX - 8, eyeY + 2)
      .quadraticCurveTo(eyeX + 1, eyeY + 8, eyeX + 9, eyeY + 2)
      .stroke({ color: ink, width: 3.2, cap: 'round' });
  } else {
    eyesG
      .ellipse(eyeX, eyeY, eyeW, h)
      .fill(0xffffff)
      .stroke({ color: ink, width: 2.4 });
    const pr = (meta.species === 'fish' ? 5.8 : 5) * face.pupilScale;
    // Pupil shifted slightly toward +X so character looks forward!
    eyesG
      .circle(eyeX + 2.4, eyeY + 0.5, Math.max(0.8, Math.min(pr, h - 0.8)))
      .fill(ink);
    if (h > 5) {
      eyesG.circle(eyeX + 0.8, eyeY - 2.5, 2).fill(0xffffff);
    }
  }

  // Profile glasses lens + temple arm reaching back to ear
  if (meta.style === 'raka' || meta.style === 'guru' || meta.style === 'nenek') {
    const gc = meta.style === 'guru' ? 0x4b3526 : meta.style === 'nenek' ? 0x9c6e2c : 0x1b2029;
    extrasG.ellipse(eyeX + 4, eyeY, 12, 14).stroke({ color: gc, width: 2.6 });
    extrasG.moveTo(eyeX - 8, eyeY).lineTo(-14, eyeY + 4).stroke({ color: gc, width: 2.6 });
  }

  // Profile eyebrow
  const browY = (meta.species === 'cow' ? -30 : -24) + face.browOffsetY;
  const dx = Math.cos(face.browRightTilt) * 11;
  const dy = Math.sin(face.browRightTilt) * 11;
  const browColor =
    meta.species === 'human'
      ? meta.hair
      : meta.species === 'cow'
      ? 0x2d2926
      : meta.species === 'cat'
      ? 0x8a450e
      : 0x5c3614;
  browsG
    .moveTo(eyeX - dx, browY - dy)
    .lineTo(eyeX + dx, browY + dy)
    .stroke({ color: browColor, width: meta.style === 'darma' ? 5 : 4.2, cap: 'round' });

  // Pak Darma's side-profile white mustache
  if (meta.style === 'darma') {
    extrasG
      .moveTo(22, 14)
      .quadraticCurveTo(36, 8, 43, 15)
      .quadraticCurveTo(36, 20, 22, 17)
      .closePath()
      .fill(0xe4e8ef)
      .stroke({ color: ink, width: 1.8 });
  }

  // Profile beak for birds (pointing boldly +X!)
  if (meta.species === 'bird') {
    const mOpen = Math.max(0.03, face.mouthOpen);
    const by = 4;
    const drop = mOpen * 16;
    mouthG
      .moveTo(42, by - 9)
      .lineTo(74, by + 1 - mOpen * 4)
      .lineTo(42, by + 5)
      .closePath()
      .fill(0xf59e2d)
      .stroke({ color: ink, width: 2.4 });
    mouthG
      .moveTo(42, by + 5)
      .lineTo(68, by + 7 + drop)
      .lineTo(40, by + 14 + drop * 0.4)
      .closePath()
      .fill(mOpen > 0.25 ? 0xd96b27 : 0xe5861e)
      .stroke({ color: ink, width: 2.2 });
    return;
  }

  // Profile lips for fish
  if (meta.species === 'fish') {
    const mOpen = Math.max(0.08, face.mouthOpen);
    mouthG
      .ellipse(58, 12, 7 + mOpen * 4, 5 + mOpen * 7)
      .fill(0x7a2323)
      .stroke({ color: 0xffd2a6, width: 3 });
    mouthG.ellipse(58, 12, 8.5 + mOpen * 4, 6.5 + mOpen * 7).stroke({ color: ink, width: 2 });
    return;
  }

  // Profile expressive mouth nestled near front face edge (+X)
  const my = meta.species === 'cow' ? 28 : 24;
  const mx = meta.species === 'cow' ? 46 : meta.species === 'cat' ? 44 : 36;
  if (face.mouthOpen > 0.24) {
    const openH = 12 * face.mouthOpen;
    mouthG
      .moveTo(mx - 12, my - 2)
      .quadraticCurveTo(mx + 2, my - 3, mx + 6, my + 2)
      .quadraticCurveTo(mx + 4, my + openH + 5, mx - 12, my + openH * 0.45)
      .closePath()
      .fill(0x521d24)
      .stroke({ color: ink, width: 2.5 });
  } else {
    const curveY = my + face.mouthCurve * 10;
    mouthG
      .moveTo(mx - 12, my)
      .quadraticCurveTo(mx - 3, curveY, mx + 5, my - face.mouthCurve * 3)
      .stroke({ color: ink, width: 3.1, cap: 'round' });
  }
}

function drawBuiltinFaceInternal(
  eyesG: Graphics,
  browsG: Graphics,
  mouthG: Graphics,
  extrasG: Graphics,
  expression: ExpressionId,
  elapsedTime: number,
  characterId: string,
  rigId?: string,
  isTalking = false,
  blinkOpenOverride?: number
): void {
  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];
  const face = evaluateFaceExpression(
    expression,
    elapsedTime,
    isTalking,
    blinkOpenOverride
  );
  const ink = 0x171a21;

  if (face.showBlush && meta.species !== 'cow') {
    extrasG.ellipse(-28, 12, 10, 5.5).fill({ color: 0xea7a7a, alpha: 0.42 });
    extrasG.ellipse(28, 12, 10, 5.5).fill({ color: 0xea7a7a, alpha: 0.42 });
  }

  // Eyes layer
  const eyePositions = [
    { x: -19, open: face.leftEyeOpen },
    { x: 19, open: face.rightEyeOpen },
  ];
  const eyeY = meta.species === 'cow' ? -14 : meta.species === 'fish' ? -6 : -4;
  const eyeW = meta.species === 'fish' ? 12.5 : 10.5;

  for (const eye of eyePositions) {
    const h = Math.max(2, (meta.species === 'fish' ? 13 : 11.5) * eye.open);
    if (eye.open <= 0.14) {
      eyesG
        .moveTo(eye.x - 10, eyeY + 2)
        .quadraticCurveTo(eye.x, eyeY + 8, eye.x + 10, eyeY + 2)
        .stroke({ color: ink, width: 3.2, cap: 'round' });
    } else {
      eyesG
        .ellipse(eye.x, eyeY, eyeW, h)
        .fill(0xffffff)
        .stroke({ color: ink, width: 2.4 });
      const pr = (meta.species === 'fish' ? 6.2 : 5.4) * face.pupilScale;
      eyesG
        .circle(eye.x, eyeY + 0.5, Math.max(0.8, Math.min(pr, h - 0.8)))
        .fill(ink);
      if (h > 5) {
        eyesG.circle(eye.x - 2, eyeY - 2.5, 2.2).fill(0xffffff);
      }
    }
  }

  // Glasses for Raka, Guru & Nenek
  if (meta.style === 'raka' || meta.style === 'guru' || meta.style === 'nenek') {
    const gc = meta.style === 'guru' ? 0x4b3526 : meta.style === 'nenek' ? 0x9c6e2c : 0x1b2029;
    extrasG.circle(-19, -4, 15).stroke({ color: gc, width: 2.6 });
    extrasG.circle(19, -4, 15).stroke({ color: gc, width: 2.6 });
    extrasG.moveTo(-4, -4).lineTo(4, -4).stroke({ color: gc, width: 2.6 });
  }

  // Eyebrows layer
  const drawBrow = (cx: number, tilt: number) => {
    const y = (meta.species === 'cow' ? -30 : -22) + face.browOffsetY;
    const dx = Math.cos(tilt) * 11;
    const dy = Math.sin(tilt) * 11;
    const browColor =
      meta.species === 'human' ? meta.hair : meta.species === 'cow' ? 0x2d2926 : meta.species === 'cat' ? 0x8a450e : 0x5c3614;
    browsG
      .moveTo(cx - dx, y - dy)
      .lineTo(cx + dx, y + dy)
      .stroke({ color: browColor, width: meta.style === 'darma' ? 5 : 4.2, cap: 'round' });
  };
  drawBrow(-19, face.browLeftTilt);
  drawBrow(19, face.browRightTilt);

  // Pak Darma's warm white mustache
  if (meta.style === 'darma') {
    extrasG
      .moveTo(-18, 13)
      .quadraticCurveTo(-8, 6, 0, 12)
      .quadraticCurveTo(8, 6, 18, 13)
      .quadraticCurveTo(8, 18, 0, 15)
      .quadraticCurveTo(-8, 18, -18, 13)
      .closePath()
      .fill(0xe4e8ef)
      .stroke({ color: ink, width: 1.8 });
  }

  // Mouth / Beak / Snout layer
  if (meta.species === 'bird') {
    const open = Math.max(0.04, face.mouthOpen);
    const beakY = 12;
    const upperDrop = open * 6;
    const lowerDrop = open * 13;
    mouthG
      .moveTo(-15, beakY - 2)
      .lineTo(0, beakY - 12 - upperDrop * 0.25)
      .lineTo(15, beakY - 2)
      .lineTo(0, beakY + 6 - upperDrop * 0.2)
      .closePath()
      .fill(0xf59e2d)
      .stroke({ color: ink, width: 2.4 });
    mouthG
      .moveTo(-11, beakY + 2)
      .lineTo(0, beakY + 12 + lowerDrop)
      .lineTo(11, beakY + 2)
      .closePath()
      .fill(open > 0.25 ? 0xd96b27 : 0xe5861e)
      .stroke({ color: ink, width: 2.2 });
    return;
  }

  if (meta.species === 'fish') {
    const open = Math.max(0.1, face.mouthOpen);
    const my = 18;
    const rx = 10 + open * 3;
    const ry = 5 + open * 8;
    mouthG.ellipse(0, my, rx, ry).fill(0x7a2323).stroke({ color: 0xffd2a6, width: 3.4 });
    mouthG.ellipse(0, my, rx + 1.5, ry + 1.5).stroke({ color: ink, width: 2 });
    return;
  }

  // Human & Cow expressive mouth
  const my = meta.species === 'cow' ? 30 : 22;
  const mw = (meta.species === 'cow' ? 14 : 17) * face.mouthWidth;
  if (face.mouthOpen > 0.25 && Math.abs(face.mouthCurve) < 0.25) {
    mouthG
      .ellipse(0, my + 2, 10 * face.mouthWidth + 2, 10 * face.mouthOpen + 2)
      .fill(0x4b1d24)
      .stroke({ color: ink, width: 2.6 });
  } else if (face.mouthOpen > 0.22) {
    const dir = face.mouthCurve >= 0 ? 1 : -1;
    const openH = 14 * face.mouthOpen;
    mouthG
      .moveTo(-mw, my - dir * 2)
      .quadraticCurveTo(0, my - dir * 6 + openH * 1.45, mw, my - dir * 2)
      .quadraticCurveTo(0, my - dir * 2 - 2 + (dir < 0 ? 6 : 0), -mw, my - dir * 2)
      .closePath()
      .fill(0x521d24)
      .stroke({ color: ink, width: 2.6 });
    if (dir > 0 && openH > 5) {
      mouthG.ellipse(0, my + openH * 0.56, mw * 0.45, Math.max(3, openH * 0.28)).fill(0xe4747e);
    }
  } else {
    const curveY = my + face.mouthCurve * 15;
    mouthG
      .moveTo(-mw, my)
      .quadraticCurveTo(0, curveY, mw, my)
      .stroke({ color: ink, width: 3.2, cap: 'round' });
  }
}
