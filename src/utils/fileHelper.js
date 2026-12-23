/**
 * Arquivos: tamanho legível e "baixar" um conteúdo já em memória. Ponto único pra isso na lib e nas apps —
 * não recriar um `formatBytes`/`downloadBlob` local numa tela.
 */

const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;

/**
 * Tamanho em bytes pra exibição: `"512 B"`, `"12 KB"`, `"1.5 MB"`, `"2 GB"` (uma casa só quando precisa).
 * Vazio/inválido = `""`.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (value < KB) return `${Math.round(value)} B`;
  if (value < MB) return `${Math.max(1, Math.round(value / KB))} KB`;
  const [unit, label] = value < GB ? [MB, 'MB'] : [GB, 'GB'];
  const amount = value / unit;
  const rounded = Math.round(amount * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} ${label}`;
}

/**
 * Salva um `Blob` (ex.: resposta `responseType: "blob"` de um endpoint autenticado — um `<a href>` direto não
 * mandaria o header `Authorization`) como download, com o nome dado. O object URL é revogado depois de 40s.
 * @param {Blob} blob
 * @param {string} fileName
 */
export function saveFile(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || 'download';
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revogar logo depois do click cancela o download (o navegador lê o blob de forma assíncrona) — mesma folga
  // da FileSaver.js.
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}
