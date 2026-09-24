<script setup>
import { computed, nextTick, ref, useAttrs, watch } from "vue";
import { useRouter } from "vue-router";
import EForm from "./EForm.vue";
import EButton from "../button/EButton.vue";
import EIcon from "../icon/EIcon.vue";
import { isCoarsePointer } from "../../utils/isCoarsePointer";

/**
 * EStepper — usa o `EForm` por composição pra virar um formulário CRUD em
 * várias etapas: por fora, `EStepper` substitui o `EForm` direto (mesmas
 * props de `header`/`loading`/`state`/`formTitle`/... — ver a seção "ver
 * EForm.vue" nas props abaixo); por dentro, ele renderiza um `<EForm>` com
 * o indicador de passos + o conteúdo do passo atual no corpo, e injeta seus
 * próprios botões Voltar/Próximo/Concluir no slot `#footer` do `EForm`
 * (nunca passa `hide-fotter` — é justamente por *sempre* preencher o
 * `#footer` que o `EForm` troca sozinho seu rodapé padrão Cancelar/Salvar
 * pelo nosso, sem precisar da prop) — então ganha de graça o
 * `ECard`/`EHeader`/spinner de `loading`/desabilitar campos em
 * `state === "VIEW"` que o `EForm` já tem, sem duplicar nada disso aqui.
 *
 * `steps` é `{ key, label }[]` — cada passo usa `#${step.key}` como nome do
 * slot pro seu conteúdo (só o do passo atual é renderizado por vez). Enter
 * em qualquer campo de texto tem o mesmo efeito que clicar no botão
 * primário do passo atual (avança, ou emite `finish` no último).
 *
 * O conteúdo fica montado mesmo com `loading` (passa `keep-mounted` pro
 * `EForm`/`ECard`): se cada passo for um componente com estado próprio (que
 * carrega/salva os próprios dados e liga o `loading`), ele não é destruído
 * no meio do salvamento. Pra esse formato, `beforeLeave` permite confirmar
 * antes de sair de um passo com alterações (Voltar/indicador) — ver props.
 *
 * Validação por passo é responsabilidade de quem usa, via a prop
 * `beforeNext` — plugue o `validate(fields)` do `useValidation`/`useForm`
 * (aceita uma lista de campos pra validar só um pedaço do schema, ver
 * `src/composables/validation.js`).
 *
 * @example
 * const STEP_FIELDS = {
 *   'client-data': ['name', 'email', 'document', 'phone', 'active'],
 *   plans: ['plans'],
 *   address: ['address'],
 * };
 *
 * <EStepper
 *   :steps="[{ key: 'client-data', label: 'Client data' }, { key: 'plans', label: 'Plans' }, { key: 'address', label: 'Address' }]"
 *   v-model="currentStep"
 *   :state="state"
 *   :loading="loading"
 *   :header="{ title: 'New client', withBackLink: true }"
 *   :before-next="(step) => validate(STEP_FIELDS[step.key])"
 *   @finish="onSubmit"
 *   @cancel="onCancel"
 * >
 *   <template #client-data>
 *     <EInputText id="name" v-model="form.name" :error="errors?.name" label="Name" required />
 *   </template>
 *   <template #plans>...</template>
 *   <template #address>
 *     <EAddress v-model="form.address" :errors="scopeErrors(errors, 'address')" />
 *   </template>
 * </EStepper>
 */
const emit = defineEmits(["update:modelValue", "finish", "cancel"]);

const props = defineProps({
  /** Passos do wizard — `{ key: string, label: string }[]`. Cada um vira um item no indicador e usa `#${step.key}` como nome do slot com o conteúdo daquele passo. */
  steps: {
    type: Array,
    required: true,
  },

  /** Se `true` (padrão), só deixa pular pro indicador de um passo já visitado (ou o atual) — avançar de verdade é só via "Próximo"/"Concluir" (ou Enter). `false` libera clicar em qualquer passo do indicador a qualquer momento. Ignorado (sempre livre) em `state === "VIEW"`. */
  linear: {
    type: Boolean,
    default: true,
  },

  /**
   * Chamada antes de avançar (clique em "Próximo"/"Concluir", ou Enter) —
   * recebe o passo atual (`{ key, label }`) e pode devolver (ou resolver,
   * se assíncrona) `false` pra impedir o avanço, ficando no passo atual.
   * Pensado pra plugar validação por passo (ver `@example` no topo).
   * Ignorada em `state === "VIEW"`.
   */
  beforeNext: {
    type: Function,
    default: null,
  },

  /**
   * Chamada antes de sair do passo atual *sem* avançar — botão "Voltar" ou
   * clique no indicador de outro passo (avançar já passa por `beforeNext`).
   * Recebe `(from, to)` (`{ key, label }` cada) e pode devolver (ou resolver)
   * `false` pra ficar no passo atual. Pensado pra quando cada passo é um
   * componente com estado próprio, que é desmontado ao sair dele: confirmar
   * antes de descartar alterações não salvas. Ignorada em `state === "VIEW"`.
   */
  beforeLeave: {
    type: Function,
    default: null,
  },

  /** Texto do botão de voltar. */
  backButtonLabel: {
    type: String,
    default: "Voltar",
  },

  /** Texto do botão de avançar, em qualquer passo que não seja o último. */
  nextButtonLabel: {
    type: String,
    default: "Próximo",
  },

  /** Texto do botão do último passo — clicar (ou Enter) emite `finish`. */
  finishButtonLabel: {
    type: String,
    default: "Concluir",
  },

  // ---- repassadas pro EForm interno (mesmo significado — ver EForm.vue) ----

  /** Remove o fundo/borda/sombra do ECard interno. */
  transparent: Boolean,

  /** Esconde o título (ESubHeader) mesmo que `formTitle` seja passado. */
  hideTitle: Boolean,

  /** Título exibido no topo do corpo do formulário. */
  formTitle: String,

  /** Enquanto `true`, o ECard interno esconde o conteúdo/rodapé (indicador, passo atual, botões) e mostra um spinner. */
  loading: Boolean,

  /** Estado do formulário — `"VIEW"` esconde o botão de "Concluir" do último passo (Voltar/Próximo continuam navegáveis, pra dar pra revisar os outros passos) e libera pular pra qualquer passo do indicador, independente de `linear`. */
  state: String,

  /** Props do EHeader (title, subTitle, section, withBackLink, goBack, createRoute, params, buttonLabel, createPermission). Se não for passado, o EHeader não é exibido. */
  header: Object,
});

const model = defineModel();

if (!model.value && props.steps.length > 0) {
  model.value = props.steps[0].key;
}

const attrs = useAttrs();
const router = useRouter();
const rootRef = ref(null);

const isView = computed(() => props.state === "VIEW");

const currentIndex = computed(() => {
  const index = props.steps.findIndex((step) => step.key === model.value);
  return index === -1 ? 0 : index;
});

const currentStep = computed(() => props.steps[currentIndex.value]);
const isLastStep = computed(
  () => currentIndex.value === props.steps.length - 1,
);

// Enquanto `state !== "VIEW"` e `linear`, só deixa pular pro indicador de um
// passo já visitado (crescente — nunca "esquece" um passo depois de sair
// dele) — o único jeito de visitar um passo novo é avançando de verdade.
const visitedSteps = ref(new Set([model.value]));

watch(model, (key) => {
  if (key) visitedSteps.value.add(key);
});

function canJumpTo(step) {
  if (isView.value || !props.linear) return true;
  return visitedSteps.value.has(step.key);
}

// Usada tanto pra avançar (Próximo/Concluir/Enter) quanto pra voltar — as
// duas sempre livres, nunca passam por `canJumpTo` (que só existe pra
// restringir *pular* direto por um passo ainda não visitado clicando no
// indicador). `goToStep`, abaixo, é a versão com esse gate, só pro clique
// no indicador.
function advanceTo(step) {
  model.value = step.key;
}

async function leaveTo(step) {
  if (!isView.value && typeof props.beforeLeave === "function") {
    const canLeave = await props.beforeLeave(currentStep.value, step);
    if (!canLeave) return;
  }
  advanceTo(step);
}

function goToStep(step) {
  if (!canJumpTo(step) || step.key === currentStep.value?.key) return;
  leaveTo(step);
}

function back() {
  if (currentIndex.value === 0) return;
  leaveTo(props.steps[currentIndex.value - 1]);
}

async function handlePrimaryAction() {
  if (props.loading) return;

  if (!isView.value && typeof props.beforeNext === "function") {
    const canAdvance = await props.beforeNext(currentStep.value);
    if (!canAdvance) return;
  }

  if (isLastStep.value) {
    if (!isView.value) emit("finish");
    return;
  }

  advanceTo(props.steps[currentIndex.value + 1]);
}

const showPrimaryButton = computed(() => !isView.value || !isLastStep.value);

const cancelButtonLabel = computed(() => (isView.value ? "Sair" : "Cancelar"));

function handleCancel() {
  if (typeof attrs.onCancel === "function") {
    emit("cancel");
    return;
  }

  router.back();
}

// Mesma ideia do foco automático do EForm (primeiro campo do card), só que
// disparado a cada troca de passo, não só no mount/fim do loading. Usa um
// `<div ref="rootRef">` nativo por fora do EForm (em vez de tentar um
// template ref direto no componente EForm) — um `<script setup>` sem
// `defineExpose` não garante acesso a `$el` de fora.
watch(currentIndex, () => {
  if (isCoarsePointer()) return;

  nextTick(() => {
    rootRef.value?.querySelector("input, select, textarea")?.focus();
  });
});
</script>

<template>
  <div ref="rootRef">
    <EForm
      :state="state"
      :loading="loading"
      keep-mounted
      :header="header"
      :form-title="formTitle"
      :hide-title="hideTitle"
      :transparent="transparent"
      @submit="handlePrimaryAction"
    >
      <div class="e-stepper__indicator" role="tablist">
        <template v-for="(step, index) in steps" :key="step.key">
          <button
            type="button"
            class="e-stepper__step"
            :class="{
              'e-stepper__step--active': index === currentIndex,
              'e-stepper__step--done': index < currentIndex,
            }"
            :disabled="!canJumpTo(step)"
            :aria-current="index === currentIndex ? 'step' : undefined"
            @click="goToStep(step)"
          >
            <span class="e-stepper__step-circle">
              <EIcon v-if="index < currentIndex" icon="check" size="small" />
              <template v-else>{{ index + 1 }}</template>
            </span>
            <span class="e-stepper__step-label">{{ step.label }}</span>
          </button>

          <span
            v-if="index < steps.length - 1"
            class="e-stepper__connector"
            :class="{ 'e-stepper__connector--done': index < currentIndex }"
          />
        </template>
      </div>

      <slot v-if="currentStep" :name="currentStep.key" />

      <template #footer>
        <div class="e-stepper__footer">
          <EButton
            v-if="currentIndex === 0 || state === 'VIEW'"
            id="btn_stepper_cancel"
            :label="cancelButtonLabel"
            type="secondary"
            outlined
            @click="handleCancel"
          />
          <EButton
            v-else
            id="btn_stepper_back"
            :label="backButtonLabel"
            type="secondary"
            outlined
            @click="back"
          />

          <EButton
            v-if="showPrimaryButton"
            id="btn_stepper_next"
            native-type="submit"
            :label="isLastStep ? finishButtonLabel : nextButtonLabel"
          />
        </div>
      </template>
    </EForm>
  </div>
</template>

<style lang="scss" scoped>
.e-stepper__indicator {
  display: flex;
  align-items: center;
  margin-bottom: var(--e-space-6);
}

.e-stepper__step {
  display: flex;
  align-items: center;
  gap: var(--e-space-2);
  flex: 0 0 auto;
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
    border-radius: var(--e-radius-sm);
  }
}

.e-stepper__step-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  border-radius: var(--e-radius-full);
  border: 1px solid var(--e-color-border);
  background: var(--e-color-surface);
  color: var(--e-color-text-secondary);
  font-size: var(--e-font-size-sm);
  font-weight: var(--e-font-weight-semibold);
  transition:
    border-color var(--e-transition-fast),
    background var(--e-transition-fast),
    color var(--e-transition-fast);
}

.e-stepper__step-label {
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
  white-space: nowrap;
}

.e-stepper__step--active {
  .e-stepper__step-circle {
    border-color: var(--e-color-primary);
    color: var(--e-color-primary);
  }

  .e-stepper__step-label {
    color: var(--e-color-text);
    font-weight: var(--e-font-weight-medium);
  }
}

.e-stepper__step--done {
  .e-stepper__step-circle {
    border-color: var(--e-color-primary);
    background: var(--e-color-primary);
    color: var(--e-color-primary-contrast);
  }

  .e-stepper__step-label {
    color: var(--e-color-text);
  }
}

.e-stepper__connector {
  flex: 1 1 auto;
  height: 1px;
  min-width: var(--e-space-4);
  margin: 0 var(--e-space-3);
  background: var(--e-color-border);

  &--done {
    background: var(--e-color-primary);
  }
}

.e-stepper__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-3);
  width: 100%;
}
</style>
