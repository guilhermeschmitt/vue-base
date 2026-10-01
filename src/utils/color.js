/** Cor no formato que o `EInputColor` grava: `#RRGGBB` (aceita minúsculas). */
export const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

/**
 * Normaliza uma cor digitada pra `#RRGGBB` maiúsculo — aceita sem `#`, com espaços nas pontas e o formato curto
 * (`1f6` → `#1166FF`). Devolve `null` quando não é uma cor hex válida.
 */
export function normalizeHexColor(value) {
  if (typeof value !== 'string') return null;
  let hex = value.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{3}$/.test(hex)) hex = hex.replace(/./g, (digit) => digit + digit);
  if (!/^[0-9A-Fa-f]{6}$/.test(hex)) return null;
  return `#${hex.toUpperCase()}`;
}

/**
 * Cor de texto legível sobre um fundo `#RRGGBB` (ex.: o código de uma fila no selo com a cor dela): preto ou
 * branco, pelo que der mais contraste (luminância relativa do WCAG). Fundo inválido → `null`.
 */
export function contrastTextColor(background) {
  const hex = normalizeHexColor(background);
  if (!hex) return null;
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Contraste com branco (1.05 / (L + 0.05)) x com preto ((L + 0.05) / 0.05): empatam em L ≈ 0.179.
  return luminance > 0.179 ? '#000000' : '#FFFFFF';
}
