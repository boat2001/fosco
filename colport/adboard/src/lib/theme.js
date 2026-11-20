// The app's brand palette follows the signed-in college's primary colour.
//
// Stylesheets use --brand-25 … --brand-800 instead of fixed blues. This module
// builds that scale from one colour and applies it, so each college sees its
// own colours: Foso College of Education sees its green, others see theirs.

const STORAGE_KEY = "colport_brand_color";
const HEX = /^#?([0-9a-f]{6})$/i;

const toHsl = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
};

const hsl = (h, s, l) => `hsl(${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%)`;

/** Tints above the primary, the primary itself at 500, and three shades below. */
export const brandScale = (color) => {
  const { h, s, l } = toHsl(color);
  const tintS = Math.min(s, 0.75);
  return {
    25: hsl(h, tintS, 0.985),
    50: hsl(h, tintS, 0.96),
    100: hsl(h, tintS, 0.92),
    200: hsl(h, tintS, 0.84),
    300: hsl(h, s, l + (0.84 - l) * 0.45),
    500: color,
    600: hsl(h, s, Math.min(l - 0.07, 0.45)),
    700: hsl(h, s, Math.min(l - 0.13, 0.36)),
    800: hsl(h, s, Math.min(l - 0.19, 0.28)),
  };
};

export const applyBrand = (color) => {
  const match = HEX.exec(String(color || "").trim());
  if (!match) return false;
  const hex = `#${match[1].toLowerCase()}`;
  const root = document.documentElement.style;
  Object.entries(brandScale(hex)).forEach(([step, value]) => root.setProperty(`--brand-${step}`, value));
  try {
    // Remembered so the sign-in screen opens in the college's colours next time.
    localStorage.setItem(STORAGE_KEY, hex);
  } catch {
    // ignore storage errors
  }
  return true;
};

/** On start-up: the last college's colour, else this deployment's, else the design-system default. */
export const applyStoredBrand = (deploymentColor) => {
  let stored = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return applyBrand(stored) || applyBrand(deploymentColor);
};

export const collegeColor = (user) =>
  user?.college?.primaryColor || user?.collegeInfo?.primaryColor || "";
