import { DISPLAY, PAL, URDU, canvas, fit, tape } from './art.ts';

/** The truck you painted, as a picture you can keep. */
export function makePoster(tail: HTMLCanvasElement, plate: string, past: string[], small: number) {
  const [el, c] = canvas(1200, 1680);
  c.fillStyle = '#120d0c'; c.fillRect(0, 0, 1200, 1680);
  tape(c, 0, 0, 1200, 26); tape(c, 0, 1654, 1200, 26); tape(c, 0, 0, 26, 1680); tape(c, 1174, 0, 26, 1680);
  fit(c, 'سفر', URDU, 1030, 118, 150, 96, PAL.yellow);
  c.textAlign = 'left'; c.fillStyle = PAL.cream; c.font = `64px ${DISPLAY}`; c.fillText(/[؀-ۿ]/.test(plate) ? 'A life' : `${plate}’s life`, 80, 136, 820);
  c.drawImage(tail, 80, 196, 1040, 1040);
  c.fillStyle = '#e8dcc4'; c.font = '500 38px "Alegreya Sans", sans-serif';
  const words = `${past.map((p, i) => (i ? p : p[0].toUpperCase() + p.slice(1))).slice(0, -1).join(', ')}, and ${past[past.length - 1]}. Stopped for ${small} small thing${small === 1 ? '' : 's'}.`.split(' '); let line = '', y = 1322;
  for (const w of words) { if (c.measureText(line + w).width > 1030) { c.fillText(line, 80, y); line = ''; y += 48; } line += w + ' '; } c.fillText(line, 80, y);
  c.fillStyle = '#a89a80'; c.font = 'italic 30px Alegreya, serif'; c.fillText('127 other yous are still out there.', 80, 1604);
  el.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-truck.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
}
