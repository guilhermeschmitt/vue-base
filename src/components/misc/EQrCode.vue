<script setup>
import { computed } from 'vue';
import qrcode from 'qrcode-generator';

/**
 * EQrCode — QR code em SVG, gerado no navegador (o texto não sai pra serviço nenhum). Preto no branco nos dois
 * temas, com a margem clara em volta: é o que os leitores esperam. Ocupa a largura do pai até 14rem; para outro
 * tamanho, sobrescreva `max-width` na classe passada ao componente.
 *
 * @example
 * <EQrCode text="https://example.com/ticket/1" label="QR code to follow your ticket" />
 */
const props = defineProps({
  /** Conteúdo codificado (URL, `otpauth://`...). */
  text: { type: String, required: true },
  /** Nome acessível da imagem. */
  label: { type: String, default: 'QR code' },
});

const MARGIN = 4;

const code = computed(() => {
  const qr = qrcode(0, 'M');
  qr.addData(props.text);
  qr.make();
  const count = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row += 1)
    for (let column = 0; column < count; column += 1)
      if (qr.isDark(row, column)) path += `M${column + MARGIN} ${row + MARGIN}h1v1h-1z`;
  return { path, size: count + MARGIN * 2 };
});
</script>

<template>
  <svg
    class="qr-code"
    role="img"
    :aria-label="label"
    :viewBox="`0 0 ${code.size} ${code.size}`"
    shape-rendering="crispEdges"
  >
    <rect width="100%" height="100%" fill="#fff" />
    <path :d="code.path" fill="#000" />
  </svg>
</template>

<style scoped>
.qr-code {
  width: 100%;
  max-width: 14rem;
  aspect-ratio: 1;
}
</style>
