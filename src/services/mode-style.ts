/**
 * How each mode looks on the journey line: a colour and a line pattern.
 *
 * Colour is never the only difference (WCAG 1.4.1): every mode has its own
 * pattern and icon. The colours are still chosen to stay apart for people
 * with protanopia, deuteranopia or tritanopia, and to stand out from the
 * purple card in light and dark themes; mode-style.test.ts checks both, with
 * simulated vision (Machado, Oliveira and Fernandes, 2009). Walking is the
 * exception for colour: it is never a service you ride, and its dotted line
 * and walking figure mark it.
 */

export interface ModeStyle {
  colour: string;
  /** Line width, px. */
  width: number;
  /** Repeating [on, off, on, off, …] lengths down the line, px; [] is solid. */
  dashes: number[];
  /** Two thin lines side by side. */
  double?: boolean;
}

export const MODE_STYLE: Record<string, ModeStyle> = {
  TRAIN: { colour: '#ffffff', width: 5, dashes: [] },
  METRO: { colour: '#7cc8ff', width: 7, dashes: [], double: true },
  TRAM: { colour: '#6fe0b0', width: 3, dashes: [] },
  COACH: { colour: '#ffd23f', width: 5, dashes: [12, 5] },
  BUS: { colour: '#ffa66b', width: 5, dashes: [5, 4] },
  FERRY: { colour: '#ff9fd8', width: 5, dashes: [10, 3, 3, 3] },
  WALK: { colour: '#e8e3ef', width: 4, dashes: [3, 5] },
};

/** Modes that look like another. */
const ALIASES: Record<string, string> = {
  LIGHT_RAIL: 'TRAM',
  CABLE_CAR: 'TRAM',
  FUNICULAR: 'TRAIN',
  MONORAIL: 'METRO',
};

export function styleOf(mode: string): ModeStyle {
  return MODE_STYLE[ALIASES[mode] ?? mode] ?? MODE_STYLE.TRAIN;
}

/** The board's card, light and dark themes (--line in global.css). */
export const CARDS = ['#5e2470', '#6c2c80'];

/** CSS background-image for a dashed rail (`none` when solid). */
export function railImage(s: ModeStyle): string {
  if (!s.dashes.length) return 'none';
  const stops: string[] = [];
  let at = 0;
  s.dashes.forEach((len, i) => {
    const c = i % 2 === 0 ? 'var(--seg-colour)' : 'transparent';
    stops.push(`${c} ${at}px ${at + len}px`);
    at += len;
  });
  return `repeating-linear-gradient(to bottom, ${stops.join(', ')})`;
}

// Colour arithmetic, for the tests (and anyone checking a new colour).

const toLinear = (c: number) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const toSrgb = (c: number) => {
  const v = Math.min(1, Math.max(0, c));
  return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
};
const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

type Vision = 'normal' | 'protan' | 'deutan' | 'tritan';
// Machado et al. 2009, full severity, in linear RGB.
const SIMULATE: Record<Vision, number[][]> = {
  normal: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

/** The colour as someone with that vision sees it, in CIELAB. */
export function seenAs(hex: string, vision: Vision): number[] {
  const lin = channels(hex).map(toLinear);
  const rgb = SIMULATE[vision].map((row) =>
    toLinear(toSrgb(row.reduce((sum, m, j) => sum + m * lin[j], 0)))
  );
  const [r, g, b] = rgb;
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIE76 colour difference (ΔE). */
export function difference(a: number[], b: number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
