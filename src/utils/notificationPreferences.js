/** A agenda (`CAL`) é de todos; as demais categorias só de quem tem um dos produtos que publicam nelas. */
export function visiblePreferences(preferences, products) {
  const codes = new Set(['CAL', ...(products ?? []).map((product) => product.code)]);
  return preferences.filter((preference) => preference.products.some((code) => codes.has(code)));
}
