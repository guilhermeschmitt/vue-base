<script setup>
import { useRouter } from 'vue-router';
import EButton from '../button/EButton.vue';
import EIcon from '../icon/EIcon.vue';
// import { usePermission } from '../../composables/permission';

/**
 * EHeader — cabeçalho de página: título/sub-título, link opcional de
 * voltar, e um botão opcional de "criar novo" que navega para uma rota
 * nomeada.
 *
 * `createPermission` aceita um booleano já resolvido (passa direto) ou uma
 * permissão por chave — string ou array de strings, checada via
 * `usePermission().hasPermission(...)` contra o que foi passado em
 * `Core.init(app, router, { permissions, clientUf })` (ver
 * `src/composables/permission.js`).
 *
 * TEMPORARIAMENTE DESLIGADO: ainda não existe back-end de autenticação/
 * permissões, então a checagem via `usePermission()` está comentada — o
 * botão de "criar novo" aparece sempre que `createRoute` for passado,
 * independente de `createPermission`. Reative removendo os comentários
 * abaixo quando o back-end de permissões existir.
 *
 * @example
 * <EHeader title="Usuários" with-back-link create-route="users.list.create" button-label="Novo usuário" create-permission="CREATE_USER" />
 */
const props = defineProps({
  /** Título principal. */
  title: {
    type: String,
    default: '',
  },

  /** Texto secundário, abaixo do título. */
  subTitle: {
    type: String,
    default: '',
  },

  /** Rótulo pequeno acima do título (ex.: nome da seção/módulo). */
  section: {
    type: String,
    default: '',
  },

  /** Exibe um link/ícone de voltar antes do título. */
  withBackLink: {
    type: Boolean,
    default: false,
  },

  /** Função customizada chamada ao clicar em voltar. Se não for passada, usa `router.back()`. */
  goBack: {
    type: Function,
    default: undefined,
  },

  /** Nome da rota para o botão de "criar novo". Se não for passado, o botão não aparece. */
  createRoute: {
    type: String,
    default: undefined,
  },

  /** Parâmetros de rota usados ao navegar para `createRoute`. */
  params: {
    type: Object,
    default: undefined,
  },

  /** Texto do botão de "criar novo". */
  buttonLabel: {
    type: String,
    default: 'Adicionar',
  },

  /** Permissão para exibir o botão de "criar novo" — booleano já resolvido, ou uma chave (string/array) checada via `usePermission()`. */
  createPermission: {
    type: [Boolean, String, Array],
    default: true,
  },
});

const router = useRouter();
// const { hasPermission } = usePermission();
// const resolvedCreatePermission = computed(() => hasPermission(props.createPermission));

function handleBack() {
  if (props.goBack) {
    props.goBack();
    return;
  }

  router.back();
}

function handleCreate() {
  if (!props.createRoute) return;
  router.push({ name: props.createRoute, params: props.params });
}
</script>

<template>
  <div class="e-header">
    <div class="e-header__main">
      <button
        v-if="withBackLink"
        type="button"
        class="e-header__back"
        aria-label="Voltar"
        @click="handleBack"
      >
        <EIcon icon="arrow_back" size="small" />
      </button>

      <div class="e-header__titles">
        <p v-if="section" class="e-header__section">{{ section }}</p>
        <h1 v-if="title" class="e-header__title">{{ title }}</h1>
        <p v-if="subTitle" class="e-header__subtitle">{{ subTitle }}</p>
      </div>
    </div>

    <!-- Checagem de permissão comentada (ver JSDoc acima) — mostra sempre que createRoute existir. -->
    <EButton v-if="createRoute" :label="buttonLabel" prepend-icon="add" @click="handleCreate" />
  </div>
</template>

<style lang="scss" scoped>
.e-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--e-space-4);
}

.e-header__main {
  display: flex;
  align-items: center;
  gap: var(--e-space-3);
  min-width: 0;
}

.e-header__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  border: 1px solid var(--e-color-border);
  border-radius: var(--e-radius-full);
  background: var(--e-color-surface);
  color: var(--e-color-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--e-color-surface-hover);
    color: var(--e-color-text);
  }

  &:focus-visible {
    outline: 2px solid var(--e-color-primary-border);
    outline-offset: 2px;
  }
}

.e-header__titles {
  min-width: 0;
}

.e-header__section {
  margin: 0 0 var(--e-space-1);
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.e-header__title {
  margin: 0;
  font-family: var(--e-font-family-heading);
  font-size: var(--e-font-size-2xl);
  font-weight: var(--e-font-weight-semibold);
  color: var(--e-color-text);
}

.e-header__subtitle {
  margin: var(--e-space-1) 0 0;
  font-size: var(--e-font-size-sm);
  color: var(--e-color-text-secondary);
}
</style>
