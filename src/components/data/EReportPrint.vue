<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import EButton from '../button/EButton.vue';
import EReportResult from './EReportResult.vue';
import { describeReportFilters, describeReportHaving, reportPeriodText, reportSubject } from '../../utils/report';

/**
 * EReportPrint — botão "Print / PDF" de um relatório executado. Monta uma folha própria (nome, período, filtros,
 * filtros pelo resultado e o resultado com todas as linhas) fora da tela, sempre no tema claro, e abre a impressão do
 * navegador; na impressão só a folha sai. O PDF é o "Salvar como PDF" do navegador, com o nome do relatório como nome sugerido do arquivo.
 *
 * Passe o que foi **executado** (definição e período), não o que está sendo editado.
 *
 * @example
 * <EReportPrint :result="result" :catalog="catalog" :definition="ran" :period="ranPeriod" title="Late services" />
 */
const props = defineProps({
  /** Resposta de `POST /run`; sem ela o botão fica desabilitado. */
  result: {
    type: Object,
    default: null,
  },

  /** Catálogo da API. */
  catalog: {
    type: Object,
    default: null,
  },

  /** Definição executada, com os valores perguntados na hora já preenchidos. */
  definition: {
    type: Object,
    default: null,
  },

  /** Período executado (`{ from, to }`, `YYYY-MM-DD`). */
  period: {
    type: Object,
    default: null,
  },

  /**
   * Como mostrar, se mudou depois de executar. Padrão: `definition.output`.
   * @values 'TABLE' | 'BAR' | 'LINE' | 'PIE' | 'NUMBER'
   */
  output: {
    type: String,
    default: null,
  },

  /** Nome do relatório. */
  title: {
    type: String,
    default: 'Report',
  },
});

const printing = ref(false);
let previousTitle = null;

const subject = computed(() => reportSubject(props.catalog, props.definition?.subject));
const periodText = computed(() => reportPeriodText(props.period, subject.value));
const filters = computed(() => describeReportFilters(props.definition, subject.value));
const having = computed(() => describeReportHaving(props.definition, subject.value));

function finish() {
  window.removeEventListener('afterprint', finish);
  if (previousTitle !== null) document.title = previousTitle;
  previousTitle = null;
  printing.value = false;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function print() {
  finish();
  printing.value = true;
  await nextTick();
  // O gráfico precisa ter sido desenhado antes de a impressão congelar a página.
  await nextFrame();
  await nextFrame();
  await document.fonts?.ready;
  if (!printing.value) return;
  previousTitle = document.title;
  document.title = props.title;
  // A folha só sai do DOM aqui: em alguns navegadores `print()` volta antes de a impressão terminar.
  window.addEventListener('afterprint', finish);
  window.print();
}

onBeforeUnmount(finish);
</script>

<template>
  <EButton
    label="Print / PDF"
    prepend-icon="print"
    type="secondary"
    outlined
    :disabled="!result || !definition"
    @click="print"
  />

  <Teleport to="body">
    <div v-if="printing" class="e-report-print e-theme-light" aria-hidden="true" inert>
      <header class="e-report-print__header">
        <h1>{{ title }}</h1>
        <p v-if="periodText">{{ periodText }}</p>
        <p v-if="!filters.length">No filters</p>
        <template v-else>
          <p>Filters:</p>
          <ul>
            <li v-for="(filter, index) in filters" :key="index">{{ filter }}</li>
          </ul>
        </template>
        <template v-if="having.length">
          <p>Result filters:</p>
          <ul>
            <li v-for="(item, index) in having" :key="index">{{ item }}</li>
          </ul>
        </template>
      </header>

      <EReportResult
        :result="result"
        :catalog="catalog"
        :subject="definition.subject"
        :output="output ?? definition.output"
        :title="title"
        print
      />
    </div>
  </Teleport>
</template>

<style lang="scss">
// Sem `scoped`: na impressão é preciso esconder o resto do `body`.

// Fora da tela, mas com tamanho (o gráfico precisa dele). A largura cabe numa folha A4 em pé.
.e-report-print {
  position: absolute;
  top: 0;
  left: -10000px;
  width: 680px;
  font-family: var(--e-font-family-base);
  color: var(--e-color-text);
  background: var(--e-color-surface);
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}

.e-report-print__header {
  margin-bottom: var(--e-space-4);
  font-size: var(--e-font-size-sm);
  overflow-wrap: anywhere;

  h1 {
    margin: 0 0 var(--e-space-2);
    font-size: 1.25rem;
  }

  p,
  ul {
    margin: 0 0 var(--e-space-1);
  }
}

@media print {
  // Só com a folha montada: um Ctrl+P em qualquer outra tela sai como sempre.
  body:has(> .e-report-print) > :not(.e-report-print) {
    display: none !important;
  }

  html:has(.e-report-print),
  body:has(> .e-report-print) {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    background: #fff !important;
    color-scheme: light;
  }

  body > .e-report-print {
    position: static;
  }
}
</style>
