import { Container, Graphics } from 'pixi.js';
import type { BackgroundPresetId } from '../types/puppet';

type AmbientKind =
  | 'bird'
  | 'bat'
  | 'gecko'
  | 'steam'
  | 'firefly'
  | 'leaf'
  | 'dust'
  | 'cloud'
  | 'star'
  | 'butterfly'
  | 'ripple'
  | 'streak'
  | 'blencong';

interface AmbientActor {
  kind: AmbientKind;
  g: Graphics;
  x: number;
  y: number;
  baseY: number;
  speed: number;
  phase: number;
  scale: number;
  dir: 1 | -1;
}

const OUTDOOR_BIRD_BGS = new Set<BackgroundPresetId>([
  'taman_kota',
  'halaman_sekolah',
  'sawah',
  'sky',
  'depan_rumah',
  'lapangan',
  'gunung',
  'sungai',
  'pinggir_jalan',
  'pantai',
  'masjid',
]);

const NIGHT_BAT_BGS = new Set<BackgroundPresetId>(['night', 'kuburan', 'angkringan']);

const INDOOR_GECKO_BGS = new Set<BackgroundPresetId>([
  'dalam_rumah',
  'ruang_tamu',
  'room',
  'dapur',
  'kantor',
  'kelas',
  'perpustakaan',
  'rumah_sakit',
  'kantor_polisi',
  'bengkel',
]);

const STEAM_BGS = new Set<BackgroundPresetId>(['warung', 'kafe', 'angkringan', 'dapur']);

const NATURE_LEAF_BGS = new Set<BackgroundPresetId>([
  'taman_kota',
  'hutan',
  'sawah',
  'gunung',
  'sungai',
  'depan_rumah',
]);

const CLOUD_BGS = new Set<BackgroundPresetId>([
  'sky',
  'depan_rumah',
  'pinggir_jalan',
  'pasar',
  'halaman_sekolah',
  'taman_kota',
  'sawah',
  'pantai',
  'lapangan',
  'gunung',
  'sungai',
  'stasiun',
  'masjid',
]);

const WATER_BGS = new Set<BackgroundPresetId>(['pantai', 'sungai']);
const STREAK_BGS = new Set<BackgroundPresetId>([
  'pinggir_jalan',
  'pasar',
  'stasiun',
  'mall',
  'bioskop',
]);

/**
 * Mengelola animasi bawaan latar (burung lewat, kelelawar malam, cicak di dinding rumah,
 * uap warung, kunang-kunang, daun jatuh, riak air, bintang berkedip, lampu blencong).
 * Berjalan otomatis tanpa perlu perintah naskah & ikut terekam pada ekspor video.
 */
export class BackgroundAmbientController {
  public readonly container = new Container();
  private preset: BackgroundPresetId | null = null;
  private actors: AmbientActor[] = [];
  private time = 0;

  public setPreset(preset: BackgroundPresetId): void {
    if (this.preset === preset) return;
    this.preset = preset;
    this.clear();

    if (preset === 'custom' || preset === 'studio' || preset === 'polos') return;

    // 1. Soft drifting clouds
    if (CLOUD_BGS.has(preset)) {
      for (let i = 0; i < 3; i++) {
        const g = new Graphics();
        const s = 0.75 + i * 0.25;
        g.circle(0, 0, 26 * s).fill({ color: 0xffffff, alpha: 0.42 });
        g.circle(-24 * s, 7 * s, 18 * s).fill({ color: 0xffffff, alpha: 0.36 });
        g.circle(26 * s, 6 * s, 20 * s).fill({ color: 0xffffff, alpha: 0.38 });
        this.spawn({
          kind: 'cloud',
          g,
          x: -540 + i * 440,
          y: -250 + (i % 2) * 58,
          baseY: -250 + (i % 2) * 58,
          speed: 12 + i * 4,
          phase: i * 1.9,
          scale: s,
          dir: 1,
        });
      }
    }

    // 2. Flying birds / seagulls across upper sky
    if (OUTDOOR_BIRD_BGS.has(preset)) {
      const count = preset === 'taman_kota' || preset === 'sawah' || preset === 'pantai' ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const g = new Graphics();
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        this.spawn({
          kind: 'bird',
          g,
          x: -680 + i * 380,
          y: -230 + (i % 3) * 48,
          baseY: -230 + (i % 3) * 48,
          speed: 52 + i * 14,
          phase: i * 1.4,
          scale: preset === 'pantai' ? 1.15 : 0.9 + (i % 2) * 0.2,
          dir,
        });
      }
    }

    // 3. Night bats + twinkling stars + fireflies
    if (NIGHT_BAT_BGS.has(preset)) {
      for (let i = 0; i < 4; i++) {
        const g = new Graphics();
        this.spawn({
          kind: 'bat',
          g,
          x: -620 + i * 360,
          y: -210 + (i % 2) * 70,
          baseY: -210 + (i % 2) * 70,
          speed: 78 + i * 16,
          phase: i * 1.7,
          scale: 0.9 + (i % 2) * 0.25,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }
      for (let i = 0; i < 16; i++) {
        const g = new Graphics();
        g.circle(0, 0, i % 3 === 0 ? 2.8 : 1.8).fill(0xfff6cf);
        this.spawn({
          kind: 'star',
          g,
          x: -620 + ((i * 179 + 41) % 1240),
          y: -310 + ((i * 89 + 19) % 210),
          baseY: -310 + ((i * 89 + 19) % 210),
          speed: 0,
          phase: i * 0.9,
          scale: 1,
          dir: 1,
        });
      }
    }

    // 4. Fireflies in forests, night, graveyard, angkringan
    if (preset === 'hutan' || NIGHT_BAT_BGS.has(preset)) {
      for (let i = 0; i < 10; i++) {
        const g = new Graphics();
        g.circle(0, 0, 5.5).fill({ color: 0xf7e86d, alpha: 0.28 });
        g.circle(0, 0, 2.2).fill(0xfff8b5);
        this.spawn({
          kind: 'firefly',
          g,
          x: -440 + ((i * 151) % 880),
          y: -60 + ((i * 67) % 220),
          baseY: -60 + ((i * 67) % 220),
          speed: 14 + (i % 3) * 8,
          phase: i * 1.3,
          scale: 1,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }
    }

    // 5. Crawling gecko (cicak) + warm floating dust motes indoors
    if (INDOOR_GECKO_BGS.has(preset)) {
      // Gecko crawling slowly along upper back wall!
      const geckoG = new Graphics();
      this.spawn({
        kind: 'gecko',
        g: geckoG,
        x: -260,
        y: -155,
        baseY: -155,
        speed: 28,
        phase: 0,
        scale: 1.05,
        dir: 1,
      });

      for (let i = 0; i < 12; i++) {
        const g = new Graphics();
        g.circle(0, 0, i % 2 === 0 ? 2.2 : 1.5).fill({ color: 0xfff3d4, alpha: 0.42 });
        this.spawn({
          kind: 'dust',
          g,
          x: -420 + ((i * 137) % 840),
          y: -210 + ((i * 71) % 340),
          baseY: -210 + ((i * 71) % 340),
          speed: 8 + (i % 3) * 3,
          phase: i * 0.85,
          scale: 1,
          dir: 1,
        });
      }
    }

    // 6. Gentle rising steam wisps (warung / kafe / angkringan / dapur)
    if (STEAM_BGS.has(preset)) {
      for (let i = 0; i < 6; i++) {
        const g = new Graphics();
        g.circle(0, 0, 12 + (i % 3) * 4).fill({ color: 0xffffff, alpha: 0.14 });
        const sx = preset === 'warung' ? -120 + (i % 3) * 65 : -80 + (i % 3) * 80;
        this.spawn({
          kind: 'steam',
          g,
          x: sx,
          y: 78 - i * 16,
          baseY: 78,
          speed: 18 + (i % 2) * 8,
          phase: i * 1.1,
          scale: 1,
          dir: 1,
        });
      }
    }

    // 7. Falling leaves & playful butterflies
    if (NATURE_LEAF_BGS.has(preset)) {
      const leafCount = preset === 'hutan' ? 7 : 4;
      for (let i = 0; i < leafCount; i++) {
        const g = new Graphics();
        const col = i % 2 === 0 ? 0x62ab48 : 0xc8a93f;
        g.ellipse(0, 0, 6.5, 3.2).fill({ color: col, alpha: 0.82 });
        this.spawn({
          kind: 'leaf',
          g,
          x: -440 + i * 165,
          y: -260 + ((i * 93) % 340),
          baseY: -260,
          speed: 22 + (i % 3) * 9,
          phase: i * 1.2,
          scale: 1,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }
      if (preset === 'taman_kota' || preset === 'sawah' || preset === 'depan_rumah') {
        for (let i = 0; i < 2; i++) {
          const g = new Graphics();
          this.spawn({
            kind: 'butterfly',
            g,
            x: -260 + i * 480,
            y: 20 - i * 50,
            baseY: 20 - i * 50,
            speed: 36 + i * 10,
            phase: i * 2.1,
            scale: 1,
            dir: i === 0 ? 1 : -1,
          });
        }
      }
    }

    // 8. Water shimmer ripples
    if (WATER_BGS.has(preset)) {
      for (let i = 0; i < 6; i++) {
        const g = new Graphics();
        g.roundRect(-28, -2, 56, 4, 2).fill({ color: 0xffffff, alpha: 0.48 });
        this.spawn({
          kind: 'ripple',
          g,
          x: -420 + i * 170,
          y: preset === 'pantai' ? 112 + (i % 3) * 20 : 100 + (i % 3) * 22,
          baseY: 112,
          speed: 14 + (i % 2) * 8,
          phase: i * 1.1,
          scale: 0.8 + (i % 2) * 0.4,
          dir: 1,
        });
      }
    }

    // 9. Distant sweeping light/motion streaks
    if (STREAK_BGS.has(preset)) {
      for (let i = 0; i < 2; i++) {
        const g = new Graphics();
        g.roundRect(-55, -2, 110, 4, 2).fill({
          color: preset === 'bioskop' ? 0xf3d078 : 0xffffff,
          alpha: preset === 'bioskop' ? 0.16 : 0.22,
        });
        this.spawn({
          kind: 'streak',
          g,
          x: -600 + i * 680,
          y: 120 + i * 34,
          baseY: 120 + i * 34,
          speed: 180 + i * 60,
          phase: i * 2.2,
          scale: 1,
          dir: i === 0 ? 1 : -1,
        });
      }
    }

    // 10. Wayang blencong warm breathing lamp glow
    if (preset === 'kelir') {
      const g = new Graphics();
      g.circle(0, -40, 320).fill({ color: 0xffd27a, alpha: 0.18 });
      g.circle(0, -40, 175).fill({ color: 0xffe4a1, alpha: 0.16 });
      this.spawn({
        kind: 'blencong',
        g,
        x: 0,
        y: -40,
        baseY: -40,
        speed: 0,
        phase: 0,
        scale: 1,
        dir: 1,
      });
    }
  }

  private spawn(actor: AmbientActor): void {
    actor.g.position.set(actor.x, actor.y);
    this.container.addChild(actor.g);
    this.actors.push(actor);
  }

  private clear(): void {
    for (const a of this.actors) {
      a.g.destroy();
    }
    this.actors = [];
    this.container.removeChildren();
  }

  public update(dt: number, enabled: boolean): void {
    this.container.visible = enabled;
    if (!enabled || this.actors.length === 0) return;

    this.time += Math.min(0.05, Math.max(0, dt));
    const t = this.time;

    for (const a of this.actors) {
      if (a.kind === 'cloud') {
        a.x += a.speed * this.dtSafe(dt);
        if (a.x > 760) a.x = -760;
        a.g.position.set(a.x, a.baseY + Math.sin(t * 0.4 + a.phase) * 5);
      } else if (a.kind === 'bird') {
        a.x += a.dir * a.speed * this.dtSafe(dt);
        if (a.dir === 1 && a.x > 760) a.x = -760;
        if (a.dir === -1 && a.x < -760) a.x = 760;
        const flap = Math.sin(t * 9.5 + a.phase) * 9 * a.scale;
        a.g.clear();
        a.g
          .moveTo(-14 * a.scale, flap)
          .quadraticCurveTo(-6 * a.scale, -7 * a.scale, 0, 0)
          .quadraticCurveTo(6 * a.scale, -7 * a.scale, 14 * a.scale, flap)
          .stroke({ color: this.preset === 'pantai' ? 0xffffff : 0x263240, width: 2.2 });
        a.g.position.set(a.x, a.baseY + Math.sin(t * 2.2 + a.phase) * 14);
      } else if (a.kind === 'bat') {
        a.x += a.dir * a.speed * this.dtSafe(dt);
        if (a.dir === 1 && a.x > 760) a.x = -760;
        if (a.dir === -1 && a.x < -760) a.x = 760;
        const flap = Math.sin(t * 14 + a.phase) * 10 * a.scale;
        a.g.clear();
        a.g
          .poly([
            0, 0,
            -8 * a.scale, -7 * a.scale + flap * 0.5,
            -18 * a.scale, flap,
            -10 * a.scale, 5 * a.scale,
            -4 * a.scale, 3 * a.scale,
            0, 6 * a.scale,
            4 * a.scale, 3 * a.scale,
            10 * a.scale, 5 * a.scale,
            18 * a.scale, flap,
            8 * a.scale, -7 * a.scale + flap * 0.5,
          ])
          .fill(0x10101c);
        a.g.position.set(a.x, a.baseY + Math.sin(t * 4.5 + a.phase) * 20);
      } else if (a.kind === 'star') {
        a.g.alpha = 0.25 + (Math.sin(t * 2.4 + a.phase) * 0.5 + 0.5) * 0.72;
      } else if (a.kind === 'firefly') {
        a.g.position.set(
          a.x + Math.sin(t * 0.9 + a.phase) * 44,
          a.baseY + Math.cos(t * 1.3 + a.phase) * 28
        );
        a.g.alpha = 0.25 + (Math.sin(t * 3.8 + a.phase) * 0.5 + 0.5) * 0.75;
      } else if (a.kind === 'gecko') {
        // Pause-and-scurry realistic Indonesian house gecko (cicak)!
        const cycle = (t * 0.55) % 4;
        const moveFactor = cycle < 0.9 || (cycle > 2.0 && cycle < 2.7) ? 1.8 : 0;
        a.x += a.dir * a.speed * moveFactor * this.dtSafe(dt);
        if (a.x > 390) a.dir = -1;
        if (a.x < -390) a.dir = 1;
        const wiggle = moveFactor > 0 ? Math.sin(t * 18) * 3.5 : Math.sin(t * 2) * 0.6;
        a.g.clear();
        const f = a.dir;
        const s = a.scale;
        // Body
        a.g.ellipse(0, 0, 12 * s, 3.8 * s).fill({ color: 0xa69c87, alpha: 0.75 });
        // Head
        a.g.ellipse(13 * f * s, 0, 5.2 * s, 3.6 * s).fill({ color: 0xb0a691, alpha: 0.8 });
        // Tiny eyes
        a.g.circle(15 * f * s, -1.6 * s, 0.9 * s).fill(0x23201b);
        a.g.circle(15 * f * s, 1.6 * s, 0.9 * s).fill(0x23201b);
        // Wiggling tail
        a.g
          .moveTo(-10 * f * s, 0)
          .quadraticCurveTo(-20 * f * s, wiggle * s, -28 * f * s, -wiggle * 0.7 * s)
          .stroke({ color: 0xa69c87, width: 2.2 * s, alpha: 0.72 });
        // 4 tiny legs
        for (const lx of [-6, 6]) {
          a.g.moveTo(lx * f * s, -3 * s).lineTo((lx + wiggle * 0.5) * f * s, -8.5 * s).stroke({ color: 0x9b917c, width: 1.5 * s, alpha: 0.7 });
          a.g.moveTo(lx * f * s, 3 * s).lineTo((lx - wiggle * 0.5) * f * s, 8.5 * s).stroke({ color: 0x9b917c, width: 1.5 * s, alpha: 0.7 });
        }
        a.g.position.set(a.x, a.baseY + Math.sin(t * 0.35) * 8);
      } else if (a.kind === 'dust') {
        a.g.position.set(
          a.x + Math.sin(t * 0.6 + a.phase) * 24,
          a.baseY + Math.cos(t * 0.5 + a.phase) * 18
        );
        a.g.alpha = 0.18 + (Math.sin(t * 1.4 + a.phase) * 0.5 + 0.5) * 0.45;
      } else if (a.kind === 'steam') {
        a.y -= a.speed * this.dtSafe(dt);
        if (a.y < -35) a.y = a.baseY;
        const progress = (a.baseY - a.y) / (a.baseY + 35);
        a.g.position.set(a.x + Math.sin(t * 1.9 + a.phase) * 14, a.y);
        a.g.scale.set(0.65 + progress * 0.9);
        a.g.alpha = Math.max(0, (1 - progress) * 0.65);
      } else if (a.kind === 'leaf') {
        a.y += a.speed * this.dtSafe(dt);
        a.x += Math.sin(t * 1.5 + a.phase) * 18 * this.dtSafe(dt);
        if (a.y > 220) {
          a.y = -280;
          a.x = -420 + Math.random() * 840;
        }
        a.g.position.set(a.x, a.y);
        a.g.rotation = Math.sin(t * 2.2 + a.phase) * 0.9;
      } else if (a.kind === 'butterfly') {
        a.x += a.dir * a.speed * this.dtSafe(dt);
        if (a.x > 460) a.dir = -1;
        if (a.x < -460) a.dir = 1;
        const wing = Math.abs(Math.sin(t * 15 + a.phase));
        a.g.clear();
        a.g.ellipse(-4, -3, 6 * wing + 1.5, 4).fill(a.phase > 1 ? 0xf2b544 : 0x5ec2f0);
        a.g.ellipse(4, -3, 6 * wing + 1.5, 4).fill(a.phase > 1 ? 0xf2b544 : 0x5ec2f0);
        a.g.position.set(a.x, a.baseY + Math.sin(t * 3.1 + a.phase) * 28);
      } else if (a.kind === 'ripple') {
        a.x += a.speed * this.dtSafe(dt);
        if (a.x > 520) a.x = -520;
        a.g.position.set(a.x, a.y);
        a.g.alpha = 0.16 + (Math.sin(t * 2.6 + a.phase) * 0.5 + 0.5) * 0.42;
      } else if (a.kind === 'streak') {
        a.x += a.dir * a.speed * this.dtSafe(dt);
        if (a.dir === 1 && a.x > 760) a.x = -760;
        if (a.dir === -1 && a.x < -760) a.x = 760;
        a.g.position.set(a.x, a.baseY);
      } else if (a.kind === 'blencong') {
        const flicker = 0.72 + Math.sin(t * 5.2) * 0.14 + Math.sin(t * 13.7) * 0.08;
        a.g.alpha = flicker;
        a.g.scale.set(0.95 + Math.sin(t * 2.4) * 0.06);
      }
    }
  }

  private dtSafe(dt: number): number {
    return Math.min(0.05, Math.max(0.001, dt));
  }

  public destroy(): void {
    this.preset = null;
    this.clear();
  }
}
