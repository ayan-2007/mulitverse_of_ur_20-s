// Truck art, painted at runtime on 2D canvases. No image files.

type C = CanvasRenderingContext2D;

export const PAL = {
  red: '#e0261f', pink: '#f0287e', yellow: '#ffc214', orange: '#ff7a14', green: '#0f9a4a',
  leaf: '#1fbf5c', teal: '#0a8f9c', blue: '#1746b8', sky: '#36b6ea', navy: '#141a4a',
  cream: '#fff6de', white: '#ffffff', maroon: '#7d0f2b',
};
const P = PAL;

export const URDU = '"Noto Nastaliq Urdu", serif';
export const DISPLAY = 'Rakkas, serif';

export function canvas(w: number, h: number, soft = false): [HTMLCanvasElement, C] {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return [el, el.getContext('2d', { willReadFrequently: soft })!]; // soft: painted on the CPU, for canvases that change mid-drive
}

/* ---------- brushes ---------- */

const ink = (c: C, d: string, fill: string | null, line: string | null = P.cream, w = 1.4) => {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
};
const dot = (c: C, x: number, y: number, r: number, fill: string, line: string | null = null, w = 1) => {
  c.beginPath(); c.arc(x, y, Math.max(r, 0.01), 0, 7);
  c.fillStyle = fill; c.fill();
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); }
};
const at = (c: C, x: number, y: number, rot: number, s: number, fn: () => void) => {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); fn(); c.restore();
};
const mirror = (c: C, fn: () => void) => { fn(); c.save(); c.scale(-1, 1); fn(); c.restore(); };

const leaf = (c: C, x: number, y: number, len: number, a: number, fill: string, line: string | null = P.cream) =>
  at(c, x, y, a, len, () => {
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.5, -0.36, 1, 0); c.quadraticCurveTo(0.5, 0.36, 0, 0);
    c.fillStyle = fill; c.fill();
    if (line) {
      c.strokeStyle = line; c.lineWidth = 0.05; c.stroke();
      c.beginPath(); c.moveTo(0.12, 0); c.lineTo(0.78, 0); c.stroke();
    }
  });

/** Layered folk flower: rings of petals, biggest first. */
const flower = (c: C, x: number, y: number, r: number, cols: string[], n = 8, line: string | null = P.cream) =>
  at(c, x, y, 0, r, () => {
    cols.forEach((col, i) => {
      const k = 1 - i / cols.length, m = Math.max(5, n - i);
      if (i === cols.length - 1) return dot(c, 0, 0, k, col, line, 0.05);
      for (let j = 0; j < m; j++) {
        at(c, 0, 0, (j / m) * Math.PI * 2 + i * 0.4, 1, () => {
          c.beginPath(); c.ellipse(k * 0.6, 0, k * 0.42, (k * 1.9) / m, 0, 0, 7);
          c.fillStyle = col; c.fill();
          if (line) { c.strokeStyle = line; c.lineWidth = 0.045; c.stroke(); }
        });
      }
    });
  });

const rays = (c: C, r: number, n: number, a: string, b: string) => {
  for (let i = 0; i < n; i++) {
    c.beginPath(); c.moveTo(0, 0);
    c.arc(0, 0, r, (i / n) * Math.PI * 2, ((i + 1.02) / n) * Math.PI * 2);
    c.fillStyle = i % 2 ? a : b; c.fill();
  }
};
const crescent = (c: C, x: number, y: number, r: number, col: string) => at(c, x, y, -0.5, r, () => {
  c.beginPath(); c.arc(0, 0, 1, 0.75, 5.53); c.arc(0.42, 0, 0.8, 5.35, 0.93, true); c.closePath();
  c.fillStyle = col; c.fill();
});
const star = (c: C, x: number, y: number, r: number, col: string) => at(c, x, y, -Math.PI / 2, r, () => {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const k = i % 2 ? 0.42 : 1, a = (i / 10) * Math.PI * 2; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
  c.fillStyle = col; c.fill();
});

/** Fit text into a box by its real ink bounds (Nastaliq line metrics are enormous). */
export function fit(c: C, txt: string, font: string, x: number, y: number, w: number, h: number, fill: string, stroke?: string, sw = 0) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = `100px ${font}`;
  const m = c.measureText(txt);
  const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
  const l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
  const k = Math.min(w / (l + r), h / (asc + desc));
  c.translate(x, y); c.scale(k, k); c.translate((l - r) / 2, (asc - desc) / 2);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw / k; c.lineJoin = 'round'; c.strokeText(txt, 0, 0); }
  c.fillStyle = fill; c.fillText(txt, 0, 0);
  c.restore();
}

/* ---------- motifs: drawn in a -50..50 box ---------- */

const parrot = (c: C, body: string, wing: string) => {
  for (let i = 0; i < 3; i++) leaf(c, -9 + i * 2, 12, 34 - i * 5, 1.75 - i * 0.12, [P.blue, P.teal, P.yellow][i]);
  c.beginPath(); c.ellipse(-2, 0, 12, 21, 0.38, 0, 7); c.fillStyle = body; c.fill(); c.strokeStyle = P.cream; c.lineWidth = 1.4; c.stroke();
  for (let i = 0; i < 3; i++) leaf(c, -2, -8 + i * 5, 27 - i * 4, 1.72 + i * 0.1, [wing, P.yellow, P.red][i]);
  dot(c, 7, -21, 10, body, P.cream, 1.4);
  ink(c, 'M14 -27 Q25 -24 19 -12 Q16 -16 14 -17Z', P.red);
  dot(c, 9.4, -23, 1.7, P.navy);
  ink(c, 'M-1 -14 Q6 -9 14 -13', null, P.pink, 2.6);
};

type Motif = { bg: [string, string]; draw: (c: C) => void };
export const MOTIFS: Record<string, Motif> = {
  rose: { bg: [P.teal, '#0a7c88'], draw: (c) => {
    mirror(c, () => { leaf(c, 6, 14, 38, 0.5, P.leaf); leaf(c, 4, 18, 30, 1.05, P.green); leaf(c, 16, -6, 28, -0.35, P.green); });
    flower(c, 0, -6, 31, ['#a00428', P.red, '#ff4f7b', '#ff9db4', '#ffd9df'], 8);
    dot(c, 0, -6, 3, P.yellow);
  } },
  eagle: { bg: [P.orange, '#ff8f2e'], draw: (c) => {
    mirror(c, () => {
      for (let i = 0; i < 7; i++) leaf(c, 5, -4 + i * 1.6, 44 - Math.abs(i - 1.5) * 4, -0.62 + i * 0.24, [P.navy, P.blue, P.navy, P.blue, P.navy, P.blue, P.navy][i]);
      for (let i = 0; i < 4; i++) leaf(c, 5, -3 + i * 2, 25 - i * 2, -0.45 + i * 0.28, i % 2 ? P.sky : P.cream, P.navy);
      leaf(c, 2, 14, 25, 1.25, P.blue);
    });
    leaf(c, 0, 12, 28, Math.PI / 2, P.red);
    c.beginPath(); c.ellipse(0, 3, 9, 18, 0, 0, 7); c.fillStyle = P.maroon; c.fill(); c.strokeStyle = P.cream; c.lineWidth = 1.4; c.stroke();
    for (let i = 0; i < 3; i++) ink(c, `M-6 ${2 + i * 5} Q0 ${7 + i * 5} 6 ${2 + i * 5}`, null, P.yellow, 1.3);
    dot(c, 0, -19, 8.5, P.cream, P.maroon, 1.2);
    ink(c, 'M-3.5 -18 L3.5 -18 L0 -9Z', P.yellow, P.maroon, 1);
    mirror(c, () => { ink(c, 'M1.6 -21.4 Q4 -23.4 6.6 -20.6 Q4 -19.8 1.6 -21.4Z', P.navy, null); });
  } },
  clock: { bg: [P.sky, '#5cc6ef'], draw: (c) => {
    ink(c, 'M-13 40 L-11 -14 L11 -14 L13 40Z', P.red);
    ink(c, 'M-15 -14 L-15 -34 L15 -34 L15 -14Z', P.maroon);
    ink(c, 'M-12 -34 Q-12 -45 0 -49 Q12 -45 12 -34Z', P.yellow);
    dot(c, 0, -24, 8.4, P.cream, P.yellow, 2); ink(c, 'M0 -24 L0 -30 M0 -24 L4 -22', null, P.navy, 1.7);
    ink(c, 'M-5 40 L-5 26 Q0 18 5 26 L5 40Z', P.navy); dot(c, 0, 8, 3.4, P.yellow); dot(c, 0, -4, 2.6, P.cream);
    mirror(c, () => {
      ink(c, 'M15 40 L15 20 L36 20 L36 40Z', P.orange); ink(c, 'M15 20 Q25 8 36 20Z', P.pink);
      for (const x of [20.5, 30]) ink(c, `M${x - 3} 40 L${x - 3} 30 Q${x} 25 ${x + 3} 30 L${x + 3} 40Z`, P.navy, P.cream, 1);
      leaf(c, 42, 41, 24, -1.6, P.green);
    });
    ink(c, 'M-48 41 L48 41', null, P.cream, 2.6);
  } },
  kite: { bg: [P.blue, '#2459d6'], draw: (c) => {
    ink(c, 'M2 18 Q-26 26 -14 38 T-34 49', null, P.cream, 1.6);
    at(c, 4, -8, 0.24, 1, () => {
      ink(c, 'M0 -38 L-34 -4 L0 -4Z', P.pink); ink(c, 'M0 -38 L34 -4 L0 -4Z', P.yellow);
      ink(c, 'M0 30 L-34 -4 L0 -4Z', P.yellow); ink(c, 'M0 30 L34 -4 L0 -4Z', P.pink);
      ink(c, 'M-34 -4 Q0 -34 34 -4', null, P.navy, 1.8); ink(c, 'M0 -38 L0 30', null, P.navy, 1.8);
      ink(c, 'M0 26 L-11 41 L11 41Z', P.green); flower(c, 0, -5, 11, [P.red, P.orange, P.cream], 7);
    });
    for (const [x, y] of [[-38, -34], [40, -30], [38, 34], [-40, 12]]) star(c, x, y, 5, P.cream);
  } },
  plane: { bg: ['#ffb02e', '#ffc258'], draw: (c) => {
    dot(c, 24, -24, 15, P.red); c.save(); c.translate(24, -24);
    for (let i = 0; i < 12; i++) at(c, 0, 0, i * 0.5236, 1, () => ink(c, 'M18 -2.4 L27 0 L18 2.4Z', P.red, null)); c.restore();
    for (const [x, y, s] of [[-26, 34, 1], [27, 32, 0.9], [-34, -28, 0.7]]) at(c, x, y, 0, s, () => ink(c, 'M-16 6 Q-20 -4 -9 -4 Q-5 -14 4 -8 Q14 -11 14 -1 Q22 2 15 6Z', P.cream, P.sky));
    at(c, -1, 2, -0.24, 1.08, () => {
      ink(c, 'M-37 -6 L-47 -24 L-38 -24 L-23 -7Z', P.green); ink(c, 'M2 -4 L-9 -21 L-3 -21 L13 -4Z', P.green);
      ink(c, 'M-43 0 Q-41 -9 -20 -9 L24 -9 Q43 -7 44 1 Q40 8 20 8 L-28 8 Q-41 8 -43 0Z', P.white, P.navy);
      ink(c, 'M-42 2 L43 2 Q38 8 20 8 L-28 8 Q-40 8 -42 2Z', P.green, null);
      ink(c, 'M4 3 L-20 29 L-9 29 L20 3Z', P.leaf, P.navy);
      for (let i = 0; i < 7; i++) dot(c, -18 + i * 7, -3.4, 1.9, P.navy); ink(c, 'M33 -6 L40 -2 L33 -2Z', P.navy, null);
    });
  } },
  minar: { bg: [P.pink, '#f5529a'], draw: (c) => {
    crescent(c, -30, -33, 9, P.cream); star(c, -24, -36, 3.6, P.cream);
    ink(c, 'M-24 8 Q-30 -13 0 -31 Q30 -13 24 8Z', P.green); ink(c, 'M-10 7 Q-14 -11 0 -27 Q14 -11 10 7', null, P.yellow, 1.5);
    ink(c, 'M0 -31 L0 -41', null, P.yellow, 2.2); dot(c, 0, -42, 2.6, P.yellow);
    ink(c, 'M-30 8 L30 8 L30 41 L-30 41Z', P.cream, P.teal);
    ink(c, 'M-9 41 L-9 25 Q0 10 9 25 L9 41Z', P.teal, P.yellow);
    mirror(c, () => {
      ink(c, 'M15 41 L15 29 Q20 20 25 29 L25 41Z', P.teal, P.yellow, 1.1);
      ink(c, 'M34 41 L35 -16 L43 -16 L44 41Z', P.yellow, P.maroon, 1); ink(c, 'M32.5 -14 L45.5 -14 L45.5 -10 L32.5 -10Z M33.5 12 L44.5 12 L44.5 16 L33.5 16Z', P.red, null);
      ink(c, 'M35 -16 Q34 -25 39 -30 Q44 -25 43 -16Z', P.green);
    });
    ink(c, 'M-49 42 L49 42', null, P.cream, 2.4);
  } },
  parrots: { bg: [P.yellow, '#ffd04a'], draw: (c) => {
    ink(c, 'M-44 30 Q0 44 44 30', null, P.maroon, 3.4);
    at(c, -23, -2, 0, 0.94, () => parrot(c, P.leaf, P.green));
    c.save(); c.scale(-1, 1); at(c, -23, -2, 0, 0.94, () => parrot(c, P.leaf, P.green)); c.restore();
    at(c, 0, -36, 0, 0.3, () => ink(c, HEART, P.red)); flower(c, 0, 30, 13, [P.red, P.pink, P.cream], 8);
    mirror(c, () => leaf(c, 11, 32, 18, -0.25, P.green));
  } },
  heart: { bg: [P.navy, '#222a6b'], draw: (c) => {
    for (let i = 0; i < 20; i++) at(c, 0, -2, (i / 20) * Math.PI * 2, 1, () => ink(c, 'M34 -4 L48 0 L34 4Z', i % 2 ? P.yellow : P.orange, null));
    at(c, 0, 0, 0, 1.06, () => ink(c, HEART, P.red, P.yellow, 2.4)); at(c, 0, -2, 0, 0.66, () => ink(c, HEART, P.pink, P.cream, 1.8));
    flower(c, 0, -4, 13, [P.yellow, P.orange, P.cream], 8); mirror(c, () => { leaf(c, 9, 4, 13, 0.75, P.leaf); });
  } },
  eyes: { bg: [P.green, '#17ad57'], draw: (c) => {
    mirror(c, () => {
      for (let i = 0; i < 7; i++) at(c, 24, 2, -2.65 + i * 0.37, 1, () => ink(c, 'M16 0 L25 -2', null, P.navy, 2));
      ink(c, 'M3 5 Q22 -21 46 1 Q26 21 3 5Z', P.white, P.navy, 2.8); dot(c, 24, 1, 11, P.teal, P.navy, 1.6);
      for (let i = 0; i < 12; i++) at(c, 24, 1, i * 0.5236, 1, () => ink(c, 'M5 0 L10 0', null, P.sky, 1.2));
      dot(c, 24, 1, 5.2, P.navy); dot(c, 27, -2, 2, P.white);
      ink(c, 'M5 -20 Q24 -37 47 -19 Q24 -30 5 -20Z', P.navy, null); ink(c, 'M46 1 Q51 5 49 9', null, P.navy, 2.2);
      leaf(c, 5, 34, 32, -0.12, P.yellow, P.maroon);
    });
    flower(c, 0, 33, 12, [P.red, P.pink, P.cream], 8); flower(c, 0, -31, 8, [P.pink, P.yellow], 7); for (let i = 0; i < 4; i++) dot(c, 0, -19 + i * 5, 1.7, P.yellow);
  } },
  teapot: { bg: [P.red, '#ef4037'], draw: (c) => {
    for (const x of [-9, 1, 11]) ink(c, `M${x} -34 q-5 -4 0 -8 t0 -8`, null, P.cream, 1.6);
    ink(c, 'M20 -2 Q34 0 33 -17 L42 -21 Q46 14 20 18Z', P.sky); ink(c, 'M-22 -8 C-52 -20 -50 26 -20 18', null, P.sky, 5.4); ink(c, 'M-22 -8 C-52 -20 -50 26 -20 18', null, P.cream, 1.2);
    c.beginPath(); c.ellipse(0, 6, 27, 23, 0, 0, 7); c.fillStyle = P.sky; c.fill(); c.strokeStyle = P.cream; c.lineWidth = 1.6; c.stroke();
    ink(c, 'M-16 -14 Q0 -30 16 -14Z', P.blue); dot(c, 0, -25, 3.8, P.yellow, P.cream);
    flower(c, 0, 5, 14, [P.pink, P.red, P.yellow], 8); mirror(c, () => { leaf(c, 12, 9, 12, 0.35, P.green); leaf(c, 11, 1, 11, -0.45, P.green); });
    ink(c, 'M-14 28 L14 28 L17 33 L-17 33Z', P.blue);
    mirror(c, () => { ink(c, 'M27 29 L45 29 Q44 43 36 43 Q28 43 27 29Z', P.cream, P.blue); ink(c, 'M28.4 32.5 L43.6 32.5', null, P.orange, 2.6); });
  } },
  key: { bg: ['#6a1fa0', '#7d35b4'], draw: (c) => {
    at(c, 3, -3, 0.72, 1, () => {
      ink(c, 'M-4 -8 L4 -8 L4 40 L16 40 L16 33 L11 33 L11 29 L16 29 L16 22 L4 22 L-4 22 L-4 44 L4 44 L4 40', P.yellow, P.maroon, 1.4);
      ink(c, 'M-4 -8 L4 -8 L4 44 L-4 44Z', P.yellow, null); for (let i = 0; i < 3; i++) ink(c, `M-6 ${-3 + i * 6} L6 ${-3 + i * 6}`, null, P.orange, 3);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.9; dot(c, Math.cos(a) * 16, -24 + Math.sin(a) * 16, 9.4, P.yellow, P.maroon, 1.4); }
      dot(c, 0, -24, 15.4, P.yellow); flower(c, 0, -24, 14, [P.red, P.pink, P.cream], 8);
    });
    flower(c, -32, 30, 11, [P.pink, P.orange, P.cream], 7); flower(c, 33, 33, 9, [P.sky, P.teal, P.cream], 7); leaf(c, -24, 22, 15, -0.8, P.leaf); star(c, 38, -14, 5, P.cream); star(c, -36, -12, 4, P.cream);
  } },
  lamp: { bg: [P.maroon, '#961838'], draw: (c) => {
    ink(c, 'M-34 42 L-34 -10 Q-34 -22 -24 -24 Q-22 -38 0 -47 Q22 -38 24 -24 Q34 -22 34 -10 L34 42Z', P.orange);
    ink(c, 'M-25 42 L-25 -7 Q-25 -16 -16 -17 Q-14 -29 0 -37 Q14 -29 16 -17 Q25 -16 25 -7 L25 42Z', P.navy, P.yellow, 2);
    const g = c.createRadialGradient(0, 2, 2, 0, 2, 30); g.addColorStop(0, '#ffdf7acc'); g.addColorStop(1, '#ffdf7a00'); dot(c, 0, 2, 24, '#0000'); c.fillStyle = g; c.fillRect(-24, -26, 48, 64);
    ink(c, 'M0 18 C-13 8 -5 -4 0 -19 C5 -4 13 8 0 18Z', P.orange, null); ink(c, 'M0 17 C-6 10 -3 3 0 -7 C3 3 6 10 0 17Z', P.cream, null);
    ink(c, 'M-20 17 Q0 22 20 17 Q17 33 0 33 Q-17 33 -20 17Z', P.red, P.yellow, 1.8); for (let i = -2; i < 3; i++) dot(c, i * 6, 25 - Math.abs(i), 1.7, P.yellow);
    mirror(c, () => { flower(c, 29.5, 2, 4.4, [P.red, P.cream], 6, null); flower(c, 29.5, 22, 4.4, [P.green, P.cream], 6, null); leaf(c, 38, 42, 40, -1.5, P.leaf); });
    ink(c, 'M-48 43 L48 43', null, P.cream, 2.4);
  } },
  moonroad: { bg: ['#101a5c', '#1b2a80'], draw: (c) => {
    crescent(c, 0, -25, 17, P.yellow); star(c, 9, -28, 6, P.cream);
    for (const [x, y, r] of [[-36, -36, 3], [34, -38, 3.4], [-30, -14, 2.4], [38, -14, 2.6], [-14, -44, 2]]) star(c, x, y, r, P.cream);
    ink(c, 'M-50 20 L-32 -6 L-20 8 L-4 -10 L14 10 L30 -8 L50 18 L50 50 L-50 50Z', P.teal, P.cream); ink(c, 'M-32 -6 L-37 1 L-32 -1 L-27 2Z M-4 -10 L-10 -3 L-4 -5 L2 -3Z M30 -8 L25 -2 L30 -4 L35 -2Z', P.white, null);
    ink(c, 'M-50 26 Q-20 12 0 22 T50 22 L50 50 L-50 50Z', P.green, null); ink(c, 'M-22 50 Q-12 38 6 34 Q18 30 4 24 Q-2 21 1 17 L4 17 Q6 20 12 23 Q32 32 18 40 Q12 44 14 50Z', P.navy, P.cream, 1.6);
    ink(c, 'M-4 48 Q0 40 12 36 Q20 31 9 25', null, P.yellow, 1.6);
  } },
  tree: { bg: ['#7fd3ee', '#9be0f4'], draw: (c) => {
    ink(c, 'M-7 42 Q-3 20 -4 0 L4 0 Q3 20 7 42Z', '#7b3f16'); mirror(c, () => ink(c, 'M2 14 Q14 6 22 -6', null, '#7b3f16', 3.6));
    for (const [x, y, r] of [[0, -26, 19], [-22, -14, 16], [22, -14, 16], [-11, -4, 13], [11, -4, 13]]) dot(c, x, y, r, P.green, P.cream, 1.4);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i) * 5.8; leaf(c, Math.cos(a) * r * 1.12, -15 + Math.sin(a) * r * 0.74, 9, a, i % 2 ? P.leaf : '#5cd76a', null); }
    for (const [x, y] of [[-24, -8], [-10, -26], [6, -12], [22, -18], [13, -34], [-14, -2], [28, -2]]) { ink(c, `M${x} ${y} q-5 5 0 9 q5 -4 0 -9Z`, P.yellow, P.orange, 1); }
    mirror(c, () => { flower(c, 30, 38, 7, [P.red, P.pink, P.cream], 7); leaf(c, 14, 42, 13, -0.9, P.green); });
    ink(c, 'M-48 43 Q0 36 48 43', null, P.green, 4);
  } },
  peacock: { bg: ['#c2145e', '#d62a72'], draw: (c) => {
    for (const [r, n, s, a, b] of [[43, 17, 1, P.green, P.leaf], [33, 13, 0.92, P.teal, P.sky], [23, 9, 0.84, P.blue, P.teal]] as const)
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI * 1.08 + (i / (n - 1)) * Math.PI * 1.16;

        at(c, 0, 14, ang, 1, () => { leaf(c, 4, 0, r + 4, 0, i % 2 ? a : b); dot(c, r - 2, 0, 5.2 * s, P.yellow, P.maroon, 0.8); dot(c, r - 1.4, 0, 3.5 * s, P.blue); dot(c, r - 0.8, 0, 1.6 * s, P.cream); });
      }
    ink(c, 'M-10 38 Q-17 18 -5 6 Q-3 -4 -5 -10 L5 -10 Q3 -4 5 6 Q17 18 10 38 Q0 45 -10 38Z', P.blue, P.cream, 1.6);
    for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) ink(c, `M${j * 6 - 3} ${18 + i * 7} q3 4 6 0`, null, P.sky, 1.5);
    dot(c, 0, -13, 6.8, P.blue, P.cream, 1.4); ink(c, 'M-2.4 -11 L2.4 -11 L0 -5Z', P.yellow, null); mirror(c, () => { ink(c, 'M1.2 -14.6 Q3 -16.6 5.2 -14 Q3 -13.4 1.2 -14.6Z', P.navy, null); });
    for (let i = -1; i < 2; i++) { ink(c, `M0 -19 L${i * 5} -27`, null, P.yellow, 1.1); dot(c, i * 5, -28, 1.9, P.yellow); }
    mirror(c, () => { leaf(c, 9, 42, 26, -0.18, P.leaf); flower(c, 39, 40, 7, [P.yellow, P.orange, P.cream], 7); });
  } },
};
const HEART = 'M0 34 C-50 2 -36 -34 -14 -30 C-5 -28 0 -21 0 -15 C0 -21 5 -28 14 -30 C36 -34 50 2 0 34Z';

const relief = (c: C, blur: number) => { const k = c.getTransform().a > 5 ? 2 : 1; c.shadowColor = 'rgba(20,4,10,.6)'; c.shadowBlur = blur * k; c.shadowOffsetY = blur * 0.35 * k; };
const varnish = (c: C, r: number) => {
  const g = c.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.45);
  g.addColorStop(0, 'rgba(255,240,200,.16)'); g.addColorStop(0.5, 'rgba(60,20,10,.06)'); g.addColorStop(1, 'rgba(25,6,14,.72)');
  c.fillStyle = g; c.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
};

/** Motif on its sunburst ground, clipped to a rounded panel. */
export function panel(c: C, name: string, x: number, y: number, w: number, h: number, radius = 18) {
  const m = MOTIFS[name];
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, radius); c.clip();
  c.translate(x + w / 2, y + h / 2);
  rays(c, Math.hypot(w, h) / 2, 28, m.bg[0], m.bg[1]);
  const s = Math.min(w, h) / 100;
  c.scale(s, s);
  relief(c, w / 60);
  m.draw(c);
  c.shadowColor = 'transparent';
  varnish(c, 50 * Math.max(1, w / h));
  c.restore();
  c.beginPath(); c.roundRect(x, y, w, h, radius); c.strokeStyle = P.cream; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.roundRect(x - 6, y - 6, w + 12, h + 12, radius + 5); c.strokeStyle = P.red; c.lineWidth = 5; c.stroke();
}

/* ---------- borders ---------- */

const CYCLE = [P.red, P.yellow, P.green, P.pink, P.sky, P.orange];

/** Row of half-flowers, the lace edge on every truck. */
export function scallops(c: C, x: number, y: number, len: number, step: number, rot: number, off = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const n = Math.round(len / step), s = len / n;
  for (let i = 0; i < n; i++) {
    const px = (i + 0.5) * s, k = CYCLE[(i + off) % 6];
    for (const [r, col] of [[0.5, P.cream], [0.42, k], [0.27, P.cream], [0.19, CYCLE[(i + off + 2) % 6]]] as const) {
      c.beginPath(); c.arc(px, 0, r * s, 0, Math.PI); c.fillStyle = col; c.fill();
    }
  }
  c.restore();
}
/** Chamak patti: reflective chevron tape. */
export function tape(c: C, x: number, y: number, w: number, h: number, cols = [P.red, P.cream, P.green, P.yellow]) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const horiz = w > h, t = horiz ? h : w, len = horiz ? w : h;
  c.translate(x, y); if (!horiz) { c.rotate(Math.PI / 2); c.translate(0, -w); }
  for (let i = -1; i * t * 0.6 < len + t; i++) {
    const p = i * t * 0.6; c.fillStyle = cols[(i + 4) % cols.length];
    c.beginPath(); c.moveTo(p, 0); c.lineTo(p + t * 0.5, t / 2); c.lineTo(p, t); c.lineTo(p + t * 0.62, t); c.lineTo(p + t * 1.12, t / 2); c.lineTo(p + t * 0.62, 0); c.fill();
  }
  c.restore();
}
const beads = (c: C, x: number, y: number, len: number, step: number, r: number, col = P.cream) => {
  const n = Math.round(len / step); for (let i = 0; i <= n; i++) dot(c, x + (i / n) * len, y, r, col);
};
const vine = (c: C, x: number, y: number, w: number, amp: number, n: number) => {
  c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(x + (i / 60) * w, y + Math.sin((i / 60) * n * Math.PI) * amp);
  c.strokeStyle = P.leaf; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < n; i++) {
    const px = x + ((i + 0.5) / n) * w, up = i % 2 ? -1 : 1;
    leaf(c, px - 14, y + up * amp * 0.7, 30, -up * 1.1, P.leaf); leaf(c, px + 14, y + up * amp * 0.7, 30, -up * 2, P.green);
    flower(c, px, y - up * amp * 0.1, amp * 0.95, i % 2 ? [P.pink, P.red, P.yellow] : [P.yellow, P.orange, P.red], 8);
  }
};

/* ---------- whole surfaces ---------- */

/** Panel slots on the tailgate, 1024 square. The shader reveals them by the same boxes. */
export const SLOTS: [number, number, number, number][] = [
  [48, 172, 216, 216], [760, 172, 216, 216],
  [48, 416, 216, 216], [760, 416, 216, 216],
  [48, 660, 216, 216], [760, 660, 216, 216],
  [304, 716, 416, 160],
];
export const CENTRE: [number, number, number, number] = [304, 172, 416, 508];

export type TailPart = 'base' | 'name' | 'panel' | 'centre' | 'verse';
let bird: HTMLCanvasElement | undefined; // the peacock is the slowest thing to paint and comes back at the end, so keep the first one

/** The tailgate as separate strokes of work, so one panel can change without repainting (and stalling on) all of it. */
export function tailSteps(c: C, motifs: string[], centre: string, plate: string, verse: string, base: string, only?: TailPart[]): (() => void)[] {
  const [x, y, w, h] = CENTRE, want = (p: TailPart) => !only || only.includes(p), steps: (() => void)[] = [];
  if (want('base')) steps.push(() => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 1024);
    tape(c, 0, 0, 1024, 22); tape(c, 0, 1002, 1024, 22); tape(c, 0, 0, 22, 1024); tape(c, 1002, 0, 22, 1024);
    scallops(c, 22, 22, 980, 49, 0); scallops(c, 1002, 1002, 980, 49, Math.PI, 3);
  });
  if (want('name')) steps.push(() => {
    c.beginPath(); c.roundRect(112, 58, 800, 84, 42); c.fillStyle = '#ffe08c'; c.fill(); c.strokeStyle = P.cream; c.lineWidth = 6; c.stroke(); // pale enough to stay enamel: true yellow turns to brass in the shader, and the name must read
    const ur = /[\u0600-\u06ff]/.test(plate); fit(c, plate, ur ? URDU : DISPLAY, 512, ur ? 96 : 103, 600, ur ? 104 : 70, P.maroon);
    for (const fx of [160, 864]) flower(c, fx, 100, 30, [P.red, P.pink, P.cream], 8);
  });
  if (want('panel')) motifs.forEach((m, i) => { if (!only || i === motifs.length - 1) steps.push(() => panel(c, m, ...SLOTS[i])); });
  if (motifs.length && want('centre')) steps.push(() => {
    const k = c.getTransform().a, box = [(x - 12) * k, (y - 12) * k, (w + 24) * k, (h + 24) * k] as const;
    if (centre === 'peacock' && bird) { c.drawImage(bird, x - 12, y - 12, w + 24, h + 24); return; }
    c.save(); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 150); c.quadraticCurveTo(x + 10, y + 60, x + 100, y + 52); c.quadraticCurveTo(x + 140, y + 8, x + w / 2, y);
    c.quadraticCurveTo(x + w - 140, y + 8, x + w - 100, y + 52); c.quadraticCurveTo(x + w - 10, y + 60, x + w, y + 150); c.lineTo(x + w, y + h); c.closePath();
    c.strokeStyle = P.red; c.lineWidth = 20; c.stroke(); c.strokeStyle = P.cream; c.lineWidth = 9; c.stroke(); c.clip();
    c.translate(x + w / 2, y + h / 2 + 24); rays(c, 380, 32, MOTIFS[centre].bg[0], MOTIFS[centre].bg[1]);
    for (let i = 0; i < 28; i++) dot(c, Math.cos(i * 0.2244) * 232, Math.sin(i * 0.2244) * 232, 6, P.cream);
    c.scale(4, 4); relief(c, 7); MOTIFS[centre].draw(c); c.shadowColor = 'transparent'; varnish(c, 62); c.restore();
    if (centre === 'peacock') { const [el, b] = canvas(box[2], box[3]); b.drawImage(c.canvas, ...box, 0, 0, box[2], box[3]); bird = el; }
  });
  if (motifs.length && want('verse')) steps.push(() => {
    c.beginPath(); c.roundRect(48, 902, 928, 74, 16); c.fillStyle = P.navy; c.fill(); c.strokeStyle = P.yellow; c.lineWidth = 5; c.stroke();
    fit(c, verse, URDU, 512, 939, 780, 58, P.cream);
  });
  return steps;
}

export function paintSide(c: C, base: string) {
  c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
  tape(c, 0, 0, 1024, 18); tape(c, 0, 494, 1024, 18); scallops(c, 0, 18, 1024, 40, 0); scallops(c, 1024, 494, 1024, 40, Math.PI, 2);
  c.fillStyle = P.maroon; c.fillRect(0, 48, 1024, 74); vine(c, 0, 85, 1024, 24, 11); beads(c, 0, 48, 1024, 16, 4, P.yellow); beads(c, 0, 122, 1024, 16, 4, P.yellow);
  const names = ['peacock', 'minar', 'parrots', 'moonroad'];
  names.forEach((n, i) => { panel(c, n, 34 + i * 246, 150, 218, 218, 26); });
  c.fillStyle = P.navy; c.fillRect(0, 392, 1024, 68); vine(c, 0, 426, 1024, 20, 13); beads(c, 0, 392, 1024, 16, 4); beads(c, 0, 460, 1024, 16, 4);
}

export function paintCrown(c: C) {
  c.save(); c.translate(512, 470); rays(c, 900, 44, P.red, P.orange); c.restore();
  c.save(); c.translate(512, 430);
  for (const [r, col] of [[330, P.cream], [320, P.green], [262, P.cream], [252, P.blue]] as const) dot(c, 0, 0, r, col);
  for (let i = 0; i < 19; i++) { const a = Math.PI + (i / 18) * Math.PI; flower(c, Math.cos(a) * 291, Math.sin(a) * 291, 27, i % 2 ? [P.pink, P.red, P.cream] : [P.yellow, P.orange, P.cream], 7); }
  c.restore();
  at(c, 512, 318, 0, 2.9, () => MOTIFS.peacock.draw(c));
  c.beginPath(); c.roundRect(322, 416, 380, 78, 20); c.fillStyle = P.maroon; c.fill(); c.strokeStyle = P.yellow; c.lineWidth = 5; c.stroke();
  fit(c, 'ماں کی دعا', URDU, 512, 454, 300, 62, P.cream);
  for (const s of [-1, 1]) { at(c, 512 + s * 392, 372, 0, 2, () => { c.scale(-s, 1); parrot(c, P.leaf, P.blue); }); flower(c, 512 + s * 392, 262, 34, [P.pink, P.red, P.yellow], 8); }
  scallops(c, 1024, 512, 1024, 46, Math.PI);
}

export function paintCrest(c: C) {
  c.save(); c.translate(256, 128); rays(c, 300, 40, P.green, P.leaf); c.restore();
  flower(c, 256, 78, 50, [P.red, P.pink, P.yellow, P.cream], 9);
  for (const s of [-1, 1]) { leaf(c, 256 + s * 50, 84, 70, s > 0 ? 0 : Math.PI, P.yellow); flower(c, 256 + s * 150, 92, 28, [P.yellow, P.orange, P.red], 8); }
  scallops(c, 512, 128, 512, 34, Math.PI);
}

/** Cab livery: side view on the left half, nose on the right. */
export function paintCab(c: C, base: string) {
  c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
  for (const x0 of [0, 512]) {
    c.fillStyle = P.maroon; c.fillRect(x0, 250, 512, 66); vine(c, x0, 283, 512, 21, 6); beads(c, x0, 250, 512, 15, 3.4, P.yellow); beads(c, x0, 316, 512, 15, 3.4, P.yellow);
    tape(c, x0, 484, 512, 16); scallops(c, x0 + 512, 484, 512, 32, Math.PI);
    for (const [x, y, r] of [[90, 385, 40], [256, 385, 52], [422, 385, 40]]) { for (const s of [-1, 1]) { leaf(c, x0 + x, y, r * 1.7, s > 0 ? 0.2 : Math.PI - 0.2, P.leaf); leaf(c, x0 + x, y, r * 1.5, s > 0 ? -0.5 : Math.PI + 0.5, P.green); } flower(c, x0 + x, y, r, [P.red, P.pink, P.yellow, P.cream], 9); }
  }
}

/** Pakistani motorway sign: white on green, Urdu over English. */
export function paintSign(c: C, urdu: string, en: string, dir: number) {
  c.fillStyle = '#c9cdc9'; c.fillRect(0, 0, 1024, 512);
  c.fillStyle = '#04562f'; c.beginPath(); c.roundRect(10, 10, 1004, 492, 34); c.fill();
  c.strokeStyle = '#eef2ee'; c.lineWidth = 9; c.beginPath(); c.roundRect(28, 28, 968, 456, 26); c.stroke();
  const L = dir < 0, cx = L ? 610 : 414;
  fit(c, urdu, URDU, cx, 180, 620, 220, '#f4f7f4');
  fit(c, en, '"Alegreya Sans", sans-serif', cx, 396, 640, 74, '#f4f7f4');
  c.save(); c.translate(L ? 158 : 866, 262); c.scale(dir * 1.5, 1.5);
  c.beginPath(); c.moveTo(-34, 92); c.lineTo(-34, 6); c.quadraticCurveTo(-32, -26, 2, -30); c.lineTo(10, -30); c.lineTo(10, -60); c.lineTo(62, -16); c.lineTo(10, 28); c.lineTo(10, -2); c.quadraticCurveTo(-6, -2, -6, 12); c.lineTo(-6, 92); c.closePath();
  c.fillStyle = '#f4f7f4'; c.fill(); c.restore();
}

/** Kilometre stone: your age where the distance would be. */
export function paintStone(c: C, age: number) {
  c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, 256, 384); c.fillStyle = '#d9a514'; c.fillRect(0, 0, 256, 130);
  const u = String(age).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
  fit(c, 'سفر', URDU, 128, 66, 130, 84, '#1d1a17'); fit(c, u, URDU, 128, 205, 150, 74, '#1d1a17'); fit(c, String(age), '"Alegreya Sans", sans-serif', 128, 312, 120, 70, '#1d1a17');
}
