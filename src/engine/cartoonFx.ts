import type { Graphics } from 'pixi.js';
import type { ExpressionId, MovementId } from '../types/puppet';

function drawHeart(g: Graphics, cx: number, cy: number, size: number, color: number, alpha = 1): void {
  const s = size;
  g.moveTo(cx, cy + s * 0.45)
    .bezierCurveTo(cx - s * 1.15, cy - s * 0.25, cx - s * 0.55, cy - s * 1.05, cx, cy - s * 0.35)
    .bezierCurveTo(cx + s * 0.55, cy - s * 1.05, cx + s * 1.15, cy - s * 0.25, cx, cy + s * 0.45)
    .fill({ color, alpha })
    .stroke({ color: 0x171a21, width: 1.8, alpha });
}

function drawStar(g: Graphics, cx: number, cy: number, rOuter: number, rInner: number, rot: number, color: number, alpha = 1): void {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
  }
  g.poly(pts).fill({ color, alpha }).stroke({ color: 0x171a21, width: 1.6, alpha });
}

function drawExclamation(g: Graphics, x: number, y: number, scale: number): void {
  const s = scale;
  // Crisp comic yellow "!" with bold cartoon outline
  g.roundRect(x - 5.5 * s, y - 34 * s, 11 * s, 26 * s, 5 * s)
    .fill(0xffe14d)
    .stroke({ color: 0x171a21, width: 2.8 });
  g.circle(x, y + 1 * s, 5.5 * s)
    .fill(0xffe14d)
    .stroke({ color: 0x171a21, width: 2.8 });
}

function drawQuestion(g: Graphics, x: number, y: number, scale: number): void {
  const s = scale;
  const ax = x;
  const ay = y - 22 * s;
  const r = 10 * s;
  const a0 = Math.PI * 1.02;
  const a1 = Math.PI * 2.18;
  const sx = ax + Math.cos(a0) * r;
  const sy = ay + Math.sin(a0) * r;

  // Comic sky-blue "?" outline + bright fill (moveTo arc start prevents PixiJS v8 stray line from 0,0)
  g.moveTo(sx, sy)
    .arc(ax, ay, r, a0, a1)
    .stroke({ color: 0x171a21, width: 11 * s, cap: 'round' });
  g.moveTo(x + 8.5 * s, y - 16 * s)
    .quadraticCurveTo(x + 1 * s, y - 12 * s, x, y - 4 * s)
    .stroke({ color: 0x171a21, width: 11 * s, cap: 'round' });

  g.moveTo(sx, sy)
    .arc(ax, ay, r, a0, a1)
    .stroke({ color: 0x7fd4ff, width: 6 * s, cap: 'round' });
  g.moveTo(x + 8.5 * s, y - 16 * s)
    .quadraticCurveTo(x + 1 * s, y - 12 * s, x, y - 4 * s)
    .stroke({ color: 0x7fd4ff, width: 6 * s, cap: 'round' });

  g.circle(x, y + 5 * s, 4.8 * s)
    .fill(0x7fd4ff)
    .stroke({ color: 0x171a21, width: 2.4 });
}

function drawAngerVein(g: Graphics, cx: number, cy: number, scale: number): void {
  const s = scale;
  const r = 9 * s;
  const gap = 3.2 * s;
  // Classic anime/cartoon throbbing red anger cross-vein
  const drawArms = (color: number, width: number) => {
    g.moveTo(cx - r, cy - gap).quadraticCurveTo(cx - gap, cy - gap, cx - gap, cy - r).stroke({ color, width, cap: 'round' });
    g.moveTo(cx + r, cy - gap).quadraticCurveTo(cx + gap, cy - gap, cx + gap, cy - r).stroke({ color, width, cap: 'round' });
    g.moveTo(cx - r, cy + gap).quadraticCurveTo(cx - gap, cy + gap, cx - gap, cy + r).stroke({ color, width, cap: 'round' });
    g.moveTo(cx + r, cy + gap).quadraticCurveTo(cx + gap, cy + gap, cx + gap, cy + r).stroke({ color, width, cap: 'round' });
  };
  drawArms(0x171a21, 7.2 * s);
  drawArms(0xff4242, 3.6 * s);
}

function drawSweatDrop(g: Graphics, cx: number, cy: number, scale: number, alpha = 1): void {
  const s = scale;
  g.moveTo(cx, cy - 11 * s)
    .bezierCurveTo(cx + 8 * s, cy - 1 * s, cx + 8 * s, cy + 9 * s, cx, cy + 9 * s)
    .bezierCurveTo(cx - 8 * s, cy + 9 * s, cx - 8 * s, cy - 1 * s, cx, cy - 11 * s)
    .fill({ color: 0x7cd8ff, alpha })
    .stroke({ color: 0x171a21, width: 2, alpha });
  g.circle(cx - 2 * s, cy + 1 * s, 2 * s).fill({ color: 0xffffff, alpha: alpha * 0.85 });
}

function drawZLetter(g: Graphics, cx: number, cy: number, size: number, alpha = 1): void {
  const s = size;
  const strokeZ = (color: number, width: number) => {
    g.moveTo(cx - s, cy - s)
      .lineTo(cx + s, cy - s)
      .lineTo(cx - s, cy + s)
      .lineTo(cx + s, cy + s)
      .stroke({ color, width, cap: 'round', join: 'round', alpha });
  };
  strokeZ(0x171a21, 6.2);
  strokeZ(0xf4f7fb, 3.1);
}

function drawDustPuff(g: Graphics, cx: number, cy: number, r: number, alpha: number): void {
  g.circle(cx, cy, r).fill({ color: 0xf4f2eb, alpha }).stroke({ color: 0x171a21, width: 1.5, alpha: alpha * 0.5 });
  g.circle(cx - r * 0.65, cy + r * 0.25, r * 0.72).fill({ color: 0xf4f2eb, alpha: alpha * 0.92 });
  g.circle(cx + r * 0.6, cy + r * 0.28, r * 0.64).fill({ color: 0xf4f2eb, alpha: alpha * 0.92 });
}

/**
 * Menggambar efek komedi kartun otomatis (tanda ! / ?, urat marah, keringat dingin,
 * bintang pusing, asap lari, Zzz tidur, hati jatuh cinta, ledakan pukulan, garis angin).
 * Digambar dalam koordinat dunia tanpa flip agar simbol selalu terbaca benar.
 */
export function drawActorCartoonFx(
  g: Graphics,
  opts: {
    x: number;
    y: number;
    headX: number;
    headY: number;
    scale: number;
    facing: number;
    expression: ExpressionId;
    movement: MovementId;
    time: number;
  }
): void {
  const { x, y, headX, headY, scale, facing, expression, movement, time: t } = opts;
  const s = Math.max(0.6, Math.min(1.5, scale));
  const f = facing >= 0 ? 1 : -1;

  // --- 1. EXPRESSION FX ---
  if (expression === 'surprised') {
    const pop = 1 + Math.abs(Math.sin(t * 10)) * 0.14;
    drawExclamation(g, headX + 36 * f * s, headY - 58 * s, pop * s);
    // Quick comic shock rays around upper head
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI * 0.8 + i * 0.45;
      const r1 = 58 * s;
      const r2 = (74 + Math.sin(t * 18 + i) * 6) * s;
      g.moveTo(headX + Math.cos(ang) * r1, headY - 22 * s + Math.sin(ang) * r1)
        .lineTo(headX + Math.cos(ang) * r2, headY - 22 * s + Math.sin(ang) * r2)
        .stroke({ color: 0xffe14d, width: 3.5 * s, cap: 'round' });
    }
  } else if (expression === 'confused' || expression === 'thinking') {
    const bob = Math.sin(t * 4.5) * 6 * s;
    drawQuestion(g, headX + 34 * f * s, headY - 56 * s + bob, 0.95 * s);
  } else if (expression === 'angry') {
    const pulse = 1 + Math.sin(t * 12) * 0.18;
    drawAngerVein(g, headX + 34 * f * s, headY - 40 * s, pulse * s);
    // Small steam puff above angry head
    const puffP = (t * 2.2) % 1;
    drawDustPuff(
      g,
      headX - 24 * f * s - puffP * 14 * f * s,
      headY - 56 * s - puffP * 26 * s,
      (7 + puffP * 6) * s,
      Math.max(0, (1 - puffP) * 0.72)
    );
  } else if (expression === 'afraid' || expression === 'shy') {
    const dropP = (t * 1.45) % 1;
    drawSweatDrop(
      g,
      headX + 32 * f * s,
      headY - 24 * s + dropP * 24 * s,
      0.95 * s,
      Math.max(0.25, 1 - dropP * 0.65)
    );
  } else if (expression === 'love') {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.7 + i * 0.33) % 1;
      const hx = headX + (Math.sin(t * 3 + i * 2) * 28 + (i - 1) * 18) * s;
      const hy = headY - 48 * s - p * 52 * s;
      drawHeart(g, hx, hy, (7 + (1 - p) * 3) * s, 0xff5f8f, Math.max(0, 1 - p));
    }
  } else if (expression === 'laughing') {
    for (let i = 0; i < 2; i++) {
      const p = (t * 2 + i * 0.5) % 1;
      const lx = headX + (i === 0 ? -42 : 42) * s;
      const ly = headY - 24 * s - p * 22 * s;
      drawStar(g, lx, ly, 7 * s, 3 * s, t * 4 + i, 0xffe46b, Math.max(0, 1 - p));
    }
  } else if (expression === 'crying') {
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const p = (t * 3.1 + i * 0.45) % 1;
      drawSweatDrop(
        g,
        headX + side * (16 + p * 18) * s,
        headY - 2 * s + p * 34 * s,
        0.72 * s,
        Math.max(0, 1 - p * 0.7)
      );
    }
  } else if (expression === 'proud') {
    drawStar(g, headX - 40 * s, headY - 34 * s, 8.5 * s, 3.5 * s, t * 2.5, 0xffe14d);
    drawStar(g, headX + 42 * s, headY - 12 * s, 6.8 * s, 2.8 * s, -t * 3, 0xfff3a1);
  }

  // Always show sweat drop during panic_run even when combined with angry/surprised/confused
  if (movement === 'panic_run' && expression !== 'afraid' && expression !== 'shy') {
    const dropP = (t * 1.65) % 1;
    drawSweatDrop(
      g,
      headX + 32 * f * s,
      headY - 24 * s + dropP * 24 * s,
      0.95 * s,
      Math.max(0.25, 1 - dropP * 0.65)
    );
  }

  // --- 2. SLEEP ZZZ ---
  if (expression === 'sleepy' || movement === 'sleep' || movement === 'lie_down') {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.65 + i * 0.33) % 1;
      drawZLetter(
        g,
        headX + (20 + p * 32) * s,
        headY - 32 * s - p * 54 * s,
        (4.5 + p * 4.5) * s,
        Math.max(0, 1 - p)
      );
    }
  }

  // --- 3. DIZZY ORBITING STARS (dead / slip / fall / roll) ---
  if (
    movement === 'dead' ||
    movement === 'slip' ||
    movement === 'fall' ||
    movement === 'roll'
  ) {
    for (let i = 0; i < 3; i++) {
      const ang = t * 4.2 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(ang) * 34 * s;
      const oy = Math.sin(ang) * 11 * s;
      drawStar(g, headX + ox, headY - 46 * s + oy, 8.5 * s, 3.8 * s, ang * 1.4, 0xffe14d);
    }
  }

  // --- 4. RUNNING / FLEEING / STOMPING DUST PUFFS ---
  if (
    movement === 'run' ||
    movement === 'flee' ||
    movement === 'panic_run' ||
    movement === 'stomp' ||
    movement === 'crawl'
  ) {
    const count = movement === 'flee' || movement === 'panic_run' ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const p = (t * 2.8 + i / count) % 1;
      const dx = -f * (22 + p * 68) * s;
      const dy = 166 * s - p * 28 * s;
      drawDustPuff(g, x + dx, y + dy, (10 + p * 12) * s, Math.max(0, (1 - p) * 0.85));
    }
    if (movement === 'flee' || movement === 'panic_run') {
      // Comic speed lines trailing behind character
      for (let i = 0; i < 3; i++) {
        const ly = y - 60 * s + i * 54 * s;
        const shift = ((t * 260 + i * 40) % 50) * s;
        g.moveTo(x - f * (56 * s + shift), ly)
          .lineTo(x - f * (112 * s + shift), ly)
          .stroke({ color: 0xffffff, width: 3 * s, cap: 'round', alpha: 0.72 });
      }
    }
  }

  // --- 5. IMPACT BURST (punch / kick / scream_up) ---
  if (movement === 'punch' || movement === 'kick') {
    const pulse = Math.sin(t * 4);
    if (pulse > 0.65) {
      const bx = x + f * 78 * s;
      const by = movement === 'punch' ? y - 22 * s : y + 72 * s;
      const scaleB = ((pulse - 0.65) / 0.35) * 1.15 * s;
      drawStar(g, bx, by, 26 * scaleB, 10 * scaleB, t * 5, 0xffe45c, 0.92);
    }
  }

  // --- 6. MOTION WIND LINES (fly / float / jump / flip) ---
  if (movement === 'fly' || movement === 'float' || movement === 'flip') {
    for (let i = 0; i < 3; i++) {
      const p = (t * 2.5 + i * 0.33) % 1;
      const wx = x + (i - 1) * 34 * s;
      const wy = y + 70 * s + p * 75 * s;
      g.moveTo(wx, wy)
        .lineTo(wx, wy + 24 * s)
        .stroke({ color: 0xffffff, width: 2.5 * s, cap: 'round', alpha: Math.max(0, (1 - p) * 0.65) });
    }
  }

  // --- 7. FESTIVE SPARKLES (cheer / dance / hip_sway) ---
  if (movement === 'cheer' || movement === 'dance' || movement === 'hip_sway') {
    const colors = [0xffe14d, 0x62d0ff, 0xff6f91];
    for (let i = 0; i < 3; i++) {
      const p = (t * 1.8 + i * 0.33) % 1;
      const sx = headX + (i - 1) * 44 * s + Math.sin(t * 5 + i) * 10 * s;
      const sy = headY - 26 * s - p * 44 * s;
      drawStar(g, sx, sy, 6.5 * s, 2.6 * s, t * 3 + i, colors[i], Math.max(0, 1 - p));
    }
  }
}
