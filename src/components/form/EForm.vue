<script setup>
import { computed, nextTick, onMounted, ref, useAttrs, watch } from 'vue';
import { useRouter } from 'vue-router';
import EHeader from '../misc/EHeader.vue';
import ECard from '../panel/ECard.vue';
import ESubHeader from '../misc/ESubHeader.vue';
import EDivider from '../panel/EDivider.vue';
import EButton from '../button/EButton.vue';
import { provideFormDisabled } from '../../composables/formDisabled';
import { isCoarsePointer } from '../../utils/isCoarsePointer';

/**
 * EForm — moldura visual padrão de um formulário CRUD: cabeçalho opcional
 * (EHeader), corpo em ECard (que já cuida do `loading` — enquanto `true`,
 * esconde o conteúdo e o rodapé, mostrando um spinner no lugar; então não
 * precisa desabilitar cada campo manualmente durante o submit) e um
 * rodapé com os botões de cancelar/confirmar, ou um slot `#footer`
 * customizado.
 *
 * Renderiza um `<form>` nativo: pressionar Enter num campo de texto já
 * submete o formulário (o botão de confirmar é `native-type="submit"`),
 * sem precisar de nenhum código a mais para isso. Ao montar (ou assim que
 * `loading` vira `false`), o foco vai automaticamente para o primeiro
 * campo (`input`/`select`/`textarea`) dentro do card.
 *
 * Combine com `useForm()` (src/composables/form.js): passe `:loading` e
 * escute `@submit`/`@cancel` do que o composable retorna.
 *
 * Qualquer input concreto da lib dentro do slot padrão desabilita sozinho
 * quando `state` é `"VIEW"` (ver `useFormDisabled()`, `src/composables/formDisabled.js`)
 * — não precisa de `:disabled="state === 'VIEW'"` em cada campo.
 *
 * @example
 * <EForm :loading="loading" :form-title="title" @submit="onSubmit" @cancel="onCancel">
 *   <EInputText id="nome" label="Nome" v-model="form.nome" :error="errors?.nome" />
 * </EForm>
 */
const emit = defineEmits(['submit', 'cancel']);

const props = defineProps({
  /** Remove o fundo/borda/sombra do ECard interno. */
  transparent: Boolean,

  /** Esconde o título do formulário (ESubHeader) mesmo que `formTitle` seja passado. */
  hideTitle: Boolean,

  /** Título exibido no topo do corpo do formulário (ESubHeader). */
  formTitle: String,

  /** Esconde o rodapé padrão (linha divisória + botões cancelar/confirmar). Ignorado se o slot `#footer` for usado. */
  hideFotter: Boolean,

  /** Texto do botão de confirmar. */
  saveButtonLabel: {
    type: String,
    default: 'Salvar',
  },

  /** Enquanto `true`, o ECard interno esconde o conteúdo/rodapé e mostra um spinner. */
  loading: Boolean,

  /** Repassada pro ECard interno: durante `loading`, mantém o conteúdo montado (só oculto) em vez de desmontá-lo. */
  keepMounted: Boolean,

  /** Estado do formulário — `"VIEW"` troca o botão de cancelar para "Sair" e esconde o de confirmar. */
  state: String,

  /** Props do EHeader (title, subTitle, section, withBackLink, goBack, createRoute, params, buttonLabel, createPermission). Se não for passado, o EHeader não é exibido. */
  header: Object,
});

const VIEW_STATE = 'VIEW';

const attrs = useAttrs();
const router = useRouter();
const rootRef = ref(null);

const isView = computed(() => props.state === VIEW_STATE);

// Qualquer input concreto dentro do slot (EInputText, ESelect, ECheckbox, ...)
// injeta isso (`useFormDisabled()`) e some combinado com a própria prop
// `disabled` — assim o campo desabilita sozinho em `state === "VIEW"`, sem
// precisar de `:disabled="state === 'VIEW'"` manual em cada campo.
provideFormDisabled(isView);

const cancelButtonLabel = computed(() => (isView.value ? 'Sair' : 'Cancelar'));

const showConfirmButton = computed(() => !isView.value);

function handleCancel() {
  if (typeof attrs.onCancel === 'function') {
    emit('cancel');
    return;
  }

  router.back();
}

// Só em ponteiro fino (mouse/trackpad) — em touch, focar sozinho abriria o
// teclado virtual sem o usuário ter tocado em nada.
function focusFirstField() {
  if (isCoarsePointer()) return;

  nextTick(() => {
    rootRef.value?.querySelector('input, select, textarea')?.focus();
  });
}

onMounted(() => {
  if (!props.loading) focusFirstField();
});

watch(() => props.loading, (loading, wasLoading) => {
  if (wasLoading && !loading) focusFirstField();
});
</script>

<template>
  <form ref="rootRef" class="e-form" novalidate @submit.prevent="emit('submit')">
    <EHeader
      v-if="header"
      :title="header.title"
      :sub-title="header.subTitle"
      :create-route="header.createRoute"
      :button-label="header.buttonLabel"
      :with-back-link="header.withBackLink"
      :create-permission="header.createPermission"
      :section="header.section"
      :params="header.params"
      :go-back="header.goBack"
    />

    <ECard :loading="loading" :transparent="transparent" :keep-mounted="keepMounted">
      <ESubHeader v-if="!hideTitle" :title="formTitle" />

      <slot />

      <template v-if="!hideFotter" #footer>
        <div v-if="$slots['footer']" class="e-form__custom-footer">
          <slot name="footer" />
        </div>

        <div v-else class="e-form__footer">
          <EButton
            id="btn_form_cancel"
            :label="cancelButtonLabel"
            type="secondary"
            outlined
            @click="handleCancel"
          />
          <EButton
            v-if="showConfirmButton"
            id="btn_form_confirm"
            native-type="submit"
            :label="saveButtonLabel"
          />
        </div>
      </template>
    </ECard>
  </form>
</template>

<style lang="scss" scoped>
.e-form {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
}

.e-form__custom-footer {
  width: 100%;
}

.e-form__footer {
  display: flex;
  width: 100%;
  justify-content: space-between;
  gap: var(--e-space-3);
}
</style>
