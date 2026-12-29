import { Container, Graphics } from 'pixi.js';
import type { ExpressionId, WeatherId } from '../types/puppet';
import { playCartoonSfx } from './cartoonSfx';

export interface WeatherMeta {
  id: WeatherId;
  label: string;
  keywords: string[];
}

export const WEATHER_LIST: ReadonlyArray<WeatherMeta> = [
  { id: 'cerah', label: 'Cerah', keywords: ['cerah', 'normal', 'terang', 'biasa', 'mati', 'bersih', 'clear'] },
  { id: 'hujan', label: 'Hujan', keywords: ['hujan', 'gerimis', 'rain', 'basah', 'mendung'] },
  { id: 'petir', label: 'Petir', keywords: ['petir', 'badai', 'kilat', 'guntur', 'storm', 'thunder'] },
  { id: 'senja', label: 'Senja', keywords: ['senja', 'sore', 'sunset', 'golden', 'jingga', 'magrib'] },
  { id: 'malam', label: 'Malam', keywords: ['malam', 'gelap', 'night', 'remang', 'biru'] },
  { id: 'salju', label: 'Salju', keywords: ['salju', 'snow', 'dingin', 'es'] },
  { id: 'sorot', label: 'Sorot', keywords: ['sorot', 'spotlight', 'lampu sorot', 'drama', 'dramatis', 'fokus lampu', 'panggung'] },
];

export function matchWeatherPreset(raw: string): WeatherId | undefined {
  const norm = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return undefined;
  for (const w of WEATHER_LIST) {
    if (norm === w.id) return w.id;
  }
  for (const w of WEATHER_LIST) {
    if (w.keywords.some((kw) => norm.includes(kw))) return w.id;
  }
  return undefined;
}

export function getWeatherLabel(id?: WeatherId): string {
  if (!id) return 'Cerah';
  return WEATHER_LIST.find((w) => w.id === id)?.label ?? id;
}

interface DropParticle {
  x: number;
  y: number;
  speed: number;
  len: number;
  phase: number;
}

/**
 * Mengelola efek cuaca & pencahayaan sinematik layar penuh (hujan, petir, senja,
 * malam biru, salju, dan lampu sorot spotlight ke pembicara).
 * Ikut terekam saat ekspor video.
 */
export class WeatherOverlayController {
  public readonly container = new Container();
  private tintG = new Graphics();
  private fxG = new Graphics();
  private flashG = new Graphics();
  private weather: WeatherId = 'cerah';
  private drops: DropParticle[] = [];
  private time = 0;
  private flashAlpha = 0;
  private nextLightningAt = 3.5;

  constructor() {
    this.container.eventMode = 'none';
    this.container.addChild(this.tintG);
    this.container.addChild(this.fxG);
    this.container.addChild(this.flashG);
  }

  public setWeather(next: WeatherId): void {
    if (this.weather === next) return;
    this.weather = next;
    this.drops = [];
    this.flashAlpha = 0;
    this.nextLightningAt = this.time + 2.2 + Math.random() * 2.5;
    if (next === 'hujan' || next === 'petir') {
      const count = next === 'petir' ? 72 : 46;
      for (let i = 0; i < count; i++) {
        this.drops.push({
          x: Math.random(),
          y: Math.random(),
          speed: next === 'petir' ? 1.55 + Math.random() * 0.65 : 1.05 + Math.random() * 0.5,
          len: next === 'petir' ? 28 + Math.random() * 14 : 20 + Math.random() * 10,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (next === 'salju') {
      for (let i = 0; i < 48; i++) {
        this.drops.push({
          x: Math.random(),
          y: Math.random(),
          speed: 0.14 + Math.random() * 0.12,
          len: 2.5 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  public update(
    dt: number,
    viewportW: number,
    viewportH: number,
    spotScreenX?: number,
    spotScreenY?: number,
    sfxEnabled = true
  ): void {
    this.tintG.clear();
    this.fxG.clear();
    this.flashG.clear();

    if (this.weather === 'cerah') {
      this.container.visible = false;
      return;
    }
    this.container.visible = true;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;

    if (this.weather === 'senja') {
      this.tintG
        .rect(0, 0, viewportW, viewportH)
        .fill({ color: 0xff8a3d, alpha: 0.18 });
      this.tintG
        .rect(0, 0, viewportW, viewportH * 0.45)
        .fill({ color: 0xff6b57, alpha: 0.1 });
      return;
    }

    if (this.weather === 'malam') {
      this.tintG
        .rect(0, 0, viewportW, viewportH)
        .fill({ color: 0x0b1a3d, alpha: 0.34 });
      return;
    }

    if (this.weather === 'sorot') {
      const sx = spotScreenX ?? viewportW * 0.5;
      const sy = spotScreenY ?? viewportH * 0.52;
      const coneW = Math.max(120, viewportW * 0.19);
      const topW = Math.max(42, coneW * 0.32);

      // Darken stage outside spotlight cone using 4 soft panels + subtle glow cone
      this.tintG
        .rect(0, 0, viewportW, viewportH)
        .fill({ color: 0x05070c, alpha: 0.6 });
      // Bright warm stage beam hitting speaker
      this.fxG
        .poly([
          sx - topW, 0,
          sx + topW, 0,
          sx + coneW, viewportH,
          sx - coneW, viewportH,
        ])
        .fill({ color: 0xffe8a6, alpha: 0.2 });
      this.fxG
        .ellipse(sx, Math.min(viewportH * 0.88, sy + viewportH * 0.28), coneW * 0.82, Math.max(18, viewportH * 0.05))
        .fill({ color: 0xfff3c4, alpha: 0.22 });
      this.fxG
        .circle(sx, sy, Math.max(95, viewportH * 0.26))
        .fill({ color: 0xfff4d2, alpha: 0.12 });
      return;
    }

    if (this.weather === 'hujan' || this.weather === 'petir') {
      this.tintG
        .rect(0, 0, viewportW, viewportH)
        .fill({
          color: this.weather === 'petir' ? 0x101829 : 0x1c2c42,
          alpha: this.weather === 'petir' ? 0.34 : 0.2,
        });

      const slant = this.weather === 'petir' ? 14 : 7;
      for (const d of this.drops) {
        d.y += d.speed * safeDt;
        d.x -= (slant / Math.max(300, viewportW)) * d.speed * safeDt * 18;
        if (d.y > 1.05) {
          d.y = -0.06;
          d.x = Math.random() * 1.15;
        }
        if (d.x < -0.08) d.x += 1.16;
        const px = d.x * viewportW;
        const py = d.y * viewportH;
        this.fxG
          .moveTo(px, py)
          .lineTo(px - slant, py + d.len)
          .stroke({
            color: 0xbfe2ff,
            width: this.weather === 'petir' ? 1.8 : 1.35,
            alpha: this.weather === 'petir' ? 0.58 : 0.44,
          });
      }

      // Ground raindrop splash ripples
      for (let i = 0; i < 6; i++) {
        const sp = (this.time * 2.2 + i * 0.19) % 1;
        const rx = ((i * 173 + 60) % Math.max(120, Math.round(viewportW)));
        const ry = viewportH * (0.86 + (i % 3) * 0.035);
        this.fxG
          .ellipse(rx, ry, 4 + sp * 16, 1.5 + sp * 4.5)
          .stroke({ color: 0xdff2ff, width: 1.3, alpha: Math.max(0, (1 - sp) * 0.5) });
      }

      if (this.weather === 'petir') {
        if (this.time >= this.nextLightningAt) {
          this.flashAlpha = 0.85;
          this.nextLightningAt = this.time + 3.2 + Math.random() * 3.8;
          if (sfxEnabled) playCartoonSfx('thunder', 1200);
        }
        if (this.flashAlpha > 0.01) {
          this.flashG
            .rect(0, 0, viewportW, viewportH)
            .fill({ color: 0xf4f8ff, alpha: this.flashAlpha * 0.55 });
          // Quick jagged lightning bolt
          if (this.flashAlpha > 0.45) {
            const lx = viewportW * (0.28 + Math.sin(this.nextLightningAt) * 0.2);
            this.flashG
              .moveTo(lx, 0)
              .lineTo(lx - 24, viewportH * 0.22)
              .lineTo(lx + 18, viewportH * 0.34)
              .lineTo(lx - 14, viewportH * 0.58)
              .stroke({ color: 0xffffff, width: 4.5, alpha: Math.min(1, this.flashAlpha) });
          }
          this.flashAlpha = Math.max(0, this.flashAlpha - safeDt * 2.6);
        }
      }
      return;
    }

    if (this.weather === 'salju') {
      this.tintG
        .rect(0, 0, viewportW, viewportH)
        .fill({ color: 0xd9eeff, alpha: 0.12 });
      for (const d of this.drops) {
        d.y += d.speed * safeDt;
        d.x += Math.sin(this.time * 1.4 + d.phase) * 0.025 * safeDt;
        if (d.y > 1.04) {
          d.y = -0.04;
          d.x = Math.random();
        }
        if (d.x < 0) d.x += 1;
        if (d.x > 1) d.x -= 1;
        this.fxG
          .circle(d.x * viewportW, d.y * viewportH, d.len)
          .fill({ color: 0xffffff, alpha: 0.8 });
      }
    }
  }

  public destroy(): void {
    this.drops = [];
  }
}

export type ComicBubbleStyle = 'normal' | 'shout' | 'thought' | 'whisper';

export function detectComicBubbleStyle(
  text: string,
  expression?: ExpressionId
): ComicBubbleStyle {
  if (expression === 'angry' || (expression === 'surprised' && /!/.test(text))) {
    return 'shout';
  }
  if (expression === 'thinking' || expression === 'confused') {
    return 'thought';
  }
  if (expression === 'shy' || expression === 'afraid') {
    return 'whisper';
  }
  if (/!!|\?!/.test(text) || (text.length >= 4 && text === text.toUpperCase() && /[A-Z]/.test(text))) {
    return 'shout';
  }
  return 'normal';
}

/**
 * Menggambar balon dialog bergaya komik sesuai emosi: normal, teriak/marah bergerigi,
 * awan pikiran, atau bisikan lembut.
 */
export type ComicBubbleTailSide = 'bottom' | 'left' | 'right';

export function drawComicSpeechBubble(
  g: Graphics,
  bw: number,
  bh: number,
  style: ComicBubbleStyle,
  tailDir: number,
  strokeWidth = 3,
  tailSide: ComicBubbleTailSide = 'bottom'
): void {
  g.clear();

  if (style === 'shout') {
    const spikes = 16;
    const pts: number[] = [];
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes;
      const isOuter = i % 2 === 0;
      const rx = bw * (isOuter ? 0.62 : 0.49);
      const ry = bh * (isOuter ? 0.72 : 0.54);
      pts.push(Math.cos(ang) * rx, Math.sin(ang) * ry);
    }
    const shadowPts = pts.map((v, idx) => v + (idx % 2 === 0 ? 5 : 7));
    g.poly(shadowPts).fill({ color: 0x0b0e14, alpha: 0.24 });
    g.poly(pts)
      .fill(0xfff6d6)
      .stroke({ color: 0x171a21, width: strokeWidth + 0.6, join: 'round' });
    return;
  }

  if (style === 'thought') {
    // Fluffy cloud thought bubble + 2 small trailing bubbles
    const bumps = [
      [-bw * 0.34, -bh * 0.14, bh * 0.44],
      [bw * 0.34, -bh * 0.14, bh * 0.44],
      [-bw * 0.2, -bh * 0.34, bh * 0.4],
      [bw * 0.2, -bh * 0.34, bh * 0.4],
      [0, -bh * 0.4, bh * 0.42],
      [-bw * 0.24, bh * 0.26, bh * 0.38],
      [bw * 0.24, bh * 0.26, bh * 0.38],
    ];
    for (const [bx, by, r] of bumps) {
      g.circle(bx + 4, by + 5, r).fill({ color: 0x0b0e14, alpha: 0.14 });
    }
    g.roundRect(-bw / 2 + 4, -bh / 2 + 6, bw, bh, bh * 0.48)
      .fill({ color: 0x0b0e14, alpha: 0.14 });
    // Outline pass
    for (const [bx, by, r] of bumps) {
      g.circle(bx, by, r).fill(0x171a21);
    }
    g.roundRect(-bw / 2 - 2.5, -bh / 2 - 2.5, bw + 5, bh + 5, bh * 0.5)
      .fill(0x171a21);
    // Crisp white inner fill pass
    for (const [bx, by, r] of bumps) {
      g.circle(bx, by, r - 2.6).fill(0xf7fcff);
    }
    g.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.48).fill(0xf7fcff);
    // Trailing thought dots pointing toward speaker
    if (tailSide === 'left') {
      g.circle(-bw / 2 - 14, bh * 0.14, 6.2)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2.2 });
      g.circle(-bw / 2 - 26, bh * 0.24, 4.1)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2 });
    } else if (tailSide === 'right') {
      g.circle(bw / 2 + 14, bh * 0.14, 6.2)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2.2 });
      g.circle(bw / 2 + 26, bh * 0.24, 4.1)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2 });
    } else {
      g.circle(tailDir * 22, bh / 2 + 10, 6.5)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2.2 });
      g.circle(tailDir * 30, bh / 2 + 23, 4.2)
        .fill(0xf7fcff)
        .stroke({ color: 0x171a21, width: 2 });
    }
    return;
  }

  const drawSideOrBottomTail = (fillColor: number, strokeColor: number, width: number, fillAlpha = 1) => {
    if (tailSide === 'left') {
      g.moveTo(-bw / 2 + 2, -5)
        .lineTo(-bw / 2 - 15, 6)
        .lineTo(-bw / 2 + 2, 13)
        .closePath()
        .fill({ color: fillColor, alpha: fillAlpha })
        .stroke({ color: strokeColor, width });
      g.rect(-bw / 2 - 1, -4, 6, 16).fill({ color: fillColor, alpha: fillAlpha });
    } else if (tailSide === 'right') {
      g.moveTo(bw / 2 - 2, -5)
        .lineTo(bw / 2 + 15, 6)
        .lineTo(bw / 2 - 2, 13)
        .closePath()
        .fill({ color: fillColor, alpha: fillAlpha })
        .stroke({ color: strokeColor, width });
      g.rect(bw / 2 - 5, -4, 6, 16).fill({ color: fillColor, alpha: fillAlpha });
    } else {
      g.moveTo(tailDir * 14, bh / 2 - 2)
        .lineTo(tailDir * 24, bh / 2 + 16)
        .lineTo(tailDir * 32, bh / 2 - 2)
        .closePath()
        .fill({ color: fillColor, alpha: fillAlpha })
        .stroke({ color: strokeColor, width });
      g.rect(Math.min(tailDir * 14, tailDir * 32), bh / 2 - 5, 19, 6).fill({
        color: fillColor,
        alpha: fillAlpha,
      });
    }
  };

  if (style === 'whisper') {
    g.roundRect(-bw / 2 + 4, -bh / 2 + 5, bw, bh, 16)
      .fill({ color: 0x0b0e14, alpha: 0.12 });
    g.roundRect(-bw / 2, -bh / 2, bw, bh, 16)
      .fill({ color: 0xf4f7fb, alpha: 0.92 })
      .stroke({ color: 0x6b7688, width: Math.max(1.8, strokeWidth - 1) });
    drawSideOrBottomTail(0xf4f7fb, 0x6b7688, 1.8, 0.92);
    return;
  }

  // Default crisp comic bubble
  g.roundRect(-bw / 2 + 5, -bh / 2 + 7, bw, bh, 16)
    .fill({ color: 0x0b0e14, alpha: 0.22 });
  g.roundRect(-bw / 2, -bh / 2, bw, bh, 16)
    .fill(0xffffff)
    .stroke({ color: 0x171a21, width: strokeWidth });
  drawSideOrBottomTail(0xffffff, 0x171a21, strokeWidth, 1);
}
