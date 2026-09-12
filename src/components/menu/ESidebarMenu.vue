<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useAppInfo } from '../../composables/appInfo';
import { useTheme } from '../../composables/theme';
import EIcon from '../icon/EIcon.vue';
import EToggleSwitch from '../form/EToggleSwitch.vue';

/**
 * ESidebarMenu — menu lateral fixo, recolhível, com os dados de menu/
 * usuário/empresa vindos de `Core.init(app, router, { menu, user, company })`
 * (via `useAppInfo()`, mesmo padrão "singleton" do `useTheme`/`useModal`) —
 * não recebe nada disso por prop, só chamar `<ESidebarMenu />` já basta.
 * Pensado pra morar dentro de um futuro `ELayoutAuthenticated`.
 *
 * `menu` é um array de itens `{ label, icon, to }` (folha, navega via
 * `vue-router`) ou `{ label, icon, children: [...] }` (grupo — expande/
 * recolhe uma sub-lista de folhas; grupos não navegam sozinhos e não
 * suportam mais de um nível de aninhamento). O item ativo é derivado da
 * rota atual (`route.name`), não de estado próprio — inclusive o grupo que
 * contém a rota ativa se auto-expande. Se `to` referenciar uma rota ainda
 * não registrada no router, o item vira um elemento inerte (mesmo visual,
 * sem navegar) em vez de quebrar o menu inteiro — `RouterLink` lança
 * exceção pra nome de rota inexistente, então isso é checado antes.
 *
 * O interruptor de tema usa `useTheme()` de verdade (`resolvedTheme`/
 * `toggleTheme`) — reflete e alterna entre claro/escuro mesmo quando o modo
 * selecionado é "system" (nesse caso, mostra o que está resolvido na tela
 * no momento, e alternar sai do "system" pra um valor explícito).
 *
 * O estado de recolhido é local (não persiste entre recarregamentos) e
 * também disponível via `v-model:collapsed`, pra um layout por fora reagir
 * a ele (ex.: ajustar a margem do conteúdo principal).
 *
 * @example
 * // Core.init(app, router, {
 * //   menu: [
 * //     { label: 'Dashboard', icon: 'dashboard', to: 'dashboard' },
 * //     { label: 'Cadastros', icon: 'folder', children: [
 * //       { label: 'Usuários', icon: 'group', to: 'usuarios.usuarios.list' },
 * //     ] },
 * //   ],
 * //   user: { name: 'Fulano', role: 'Administrador', avatar: '/avatar.png' },
 * //   company: { name: 'Shopping', logo: '/logo.svg' },
 * // });
 * <ESidebarMenu />
 */
const collapsed = defineModel('collapsed', {
  type: Boolean,
  default: false,
});

const { appInfo } = useAppInfo();
const { resolvedTheme, toggleTheme } = useTheme();
const route = useRoute();
const router = useRouter();

const expandedGroups = ref(new Set());

// Com o rail recolhido, um grupo (que tem filhos) não tem onde mostrar a
// sub-lista — os filhos ficariam inalcançáveis. Em vez disso, passar o
// mouse (ou focar via teclado) sobre o ícone do grupo abre um flyout ao
// lado com os filhos, só enquanto `collapsed` (ver `.nav-flyout` no CSS).
const hoveredGroupCollapsed = ref(null);

function handleGroupHover(item, isHovering) {
  if (!isGroup(item)) return;
  hoveredGroupCollapsed.value = isHovering ? item : null;
}

function isGroup(item) {
  return Array.isArray(item.children) && item.children.length > 0;
}

// Uma string em `to` é sempre um nome de rota (mesma convenção do resto da
// lib, ex. EViewButton/EEditButton) — não um path. `RouterLink` só resolve
// nome de rota a partir de um objeto (`{ name: '...' }`), então uma string
// crua precisa virar esse objeto antes de chegar no `:to`.
function toLocation(to) {
  return typeof to === 'string' ? { name: to } : to;
}

function routeNameOf(to) {
  return typeof to === 'string' ? to : to?.name;
}

// `RouterLink` resolve o `to` de forma síncrona (não só um warning — se o
// nome não estiver registrado no router, ele lança e derruba a renderização
// inteira). Como `menu` vem de fora (Core.init) e pode referenciar uma rota
// ainda não registrada (app em desenvolvimento, rota condicional, erro de
// digitação), cada item vira `RouterLink` só se a rota existir de verdade —
// caso contrário, um elemento inerte com o mesmo visual, sem quebrar o resto
// do menu.
function routeExists(to) {
  const name = routeNameOf(to);
  return name ? router.hasRoute(name) : true;
}

function isActive(item) {
  if (isGroup(item)) return item.children.some(isActive);
  return !!item.to && route.name === routeNameOf(item.to);
}

function isExpanded(item) {
  return expandedGroups.value.has(item);
}

function toggleGroup(item) {
  if (expandedGroups.value.has(item)) {
    expandedGroups.value.delete(item);
  } else {
    expandedGroups.value.add(item);
  }
}

watch(
  () => route.name,
  () => {
    appInfo.menu.forEach((item) => {
      if (isGroup(item) && isActive(item)) expandedGroups.value.add(item);
    });
  },
  { immediate: true },
);

function toggleCollapsed() {
  collapsed.value = !collapsed.value;
}

const isDarkModel = computed({
  get: () => resolvedTheme.value === 'dark',
  set: () => toggleTheme(),
});
</script>

<!-- TODO: https://www.instagram.com/p/DcHg0e0jHDS/?img_index=2 -->

<template>
  <aside class="e-sidebar" :class="{ collapsed }">
    <div class="e-sidebar__inner">
      <div class="brand">
        <span class="brand-mark">
          <img v-if="appInfo.company?.logo" :src="appInfo.company.logo" :alt="appInfo.company?.name" />
        </span>
        <span class="brand-name label">{{ appInfo.company?.name }}</span>
      </div>

      <button type="button" class="collapse-btn" aria-label="Recolher/expandir menu" @click="toggleCollapsed">
        <EIcon :icon="collapsed ? 'left_panel_open' : 'left_panel_close'" />
      </button>

      <hr class="divider" />

      <div class="profile">
        <span class="avatar">
          <img v-if="appInfo.user?.avatar" :src="appInfo.user.avatar" :alt="appInfo.user?.name" />
        </span>
        <span class="profile-text label">
          <span class="profile-name">{{ appInfo.user?.name }}</span>
          <span class="profile-role">{{ appInfo.user?.role }}</span>
        </span>
      </div>

      <ul class="nav">
        <li
          v-for="item in appInfo.menu"
          :key="item.label"
          class="nav-li"
          @mouseenter="handleGroupHover(item, true)"
          @mouseleave="handleGroupHover(item, false)"
          @focusin="handleGroupHover(item, true)"
          @focusout="handleGroupHover(item, false)"
        >
          <template v-if="isGroup(item)">
            <button
              type="button"
              class="nav-item"
              :class="{ active: isActive(item) }"
              :aria-expanded="isExpanded(item)"
              :aria-label="item.label"
              :title="collapsed ? item.label : undefined"
              @click="toggleGroup(item)"
            >
              <EIcon :icon="item.icon" />
              <span class="label">{{ item.label }}</span>
              <EIcon class="chevron" :icon="isExpanded(item) ? 'expand_less' : 'expand_more'" size="small" />
            </button>

            <ul v-show="isExpanded(item)" class="nav-group">
              <li v-for="child in item.children" :key="child.label">
                <RouterLink
                  v-if="routeExists(child.to)"
                  :to="toLocation(child.to)"
                  class="nav-item"
                  :class="{ active: isActive(child) }"
                  :aria-label="child.label"
                >
                  <EIcon :icon="child.icon" />
                  <span class="label">{{ child.label }}</span>
                </RouterLink>
                <span v-else class="nav-item nav-item--inert" :aria-label="child.label" title="Rota não configurada">
                  <EIcon :icon="child.icon" />
                  <span class="label">{{ child.label }}</span>
                </span>
              </li>
            </ul>

            <!-- Rail recolhido: os filhos do grupo (escondidos pelo CSS
                 `.collapsed .nav-group`) reaparecem aqui, num flyout ao
                 lado, só enquanto o mouse/foco estiver sobre o item. -->
            <div v-if="collapsed" class="nav-flyout" :class="{ 'nav-flyout--visible': hoveredGroupCollapsed === item }">
              <span class="nav-flyout__title">{{ item.label }}</span>
              <template v-for="child in item.children" :key="child.label">
                <RouterLink
                  v-if="routeExists(child.to)"
                  :to="toLocation(child.to)"
                  class="nav-item"
                  :class="{ active: isActive(child) }"
                >
                  <EIcon :icon="child.icon" />
                  <span class="label">{{ child.label }}</span>
                </RouterLink>
              </template>
            </div>
          </template>

          <RouterLink
            v-else-if="routeExists(item.to)"
            :to="toLocation(item.to)"
            class="nav-item"
            :class="{ active: isActive(item) }"
            :aria-label="item.label"
            :title="collapsed ? item.label : undefined"
          >
            <EIcon :icon="item.icon" />
            <span class="label">{{ item.label }}</span>
          </RouterLink>
          <span
            v-else
            class="nav-item nav-item--inert"
            :aria-label="item.label"
            :title="collapsed ? item.label : 'Rota não configurada'"
          >
            <EIcon :icon="item.icon" />
            <span class="label">{{ item.label }}</span>
          </span>
        </li>
      </ul>

      <div class="theme-toggle">
        <EIcon icon="dark_mode" />
        <span class="theme-label label">Modo escuro</span>
        <EToggleSwitch v-model="isDarkModel" />
      </div>
    </div>
  </aside>
</template>

<style lang="scss" scoped>
.e-sidebar {
  // Alias locais pros valores usados no resto deste arquivo — só essa parte
  // muda pra encaixar nos tokens da lib; o restante do CSS abaixo é o mesmo
  // do prototipo original, só trocando os nomes de classe que dependiam de
  // elemento (`button`) por causa dos itens de menu agora serem
  // `<RouterLink>` (`<a>`) de verdade, não `<button>` decorativos.
  --accent: var(--e-color-primary);
  --page: var(--e-color-bg);
  --card: var(--e-color-surface);
  --card-raised: var(--e-color-surface-raised);
  --text: var(--e-color-text);
  --muted: var(--e-color-text-secondary);
  --band: var(--e-color-primary-subtle);
  --band-text: var(--e-color-primary);
  --divider: var(--e-color-border);
  --surface: var(--e-color-surface);
  --surface-hover: var(--e-color-surface-hover);
  --pad: var(--e-space-6);
  --icon: 22px;
  --avatar: 46px;
  --avatar-pad: var(--e-space-3);

  position: fixed;
  top: 50%;
  left: var(--e-sidebar-offset);
  translate: 0 -50%;
  width: var(--e-sidebar-width);
  max-height: calc(100vh - 48px);
  overflow: hidden;
  border-radius: 24px;
  background: var(--card);
  box-shadow: var(--e-shadow-xl);
  // O rail (largura) usa `--e-transition-slow` (320ms) — é o movimento
  // "âncora" da coreografia de recolher/expandir; o conteúdo (fade dos
  // labels, ver `.label` abaixo) usa `--e-transition-fast` (120ms), bem
  // mais rápido, pra terminar de sumir bem antes do rail acabar de encolher
  // (e só começar a aparecer depois que o rail já abriu espaço) — é essa
  // diferença de ritmo entre os dois que faz a transição parecer fluida em
  // vez de tudo saltando junto de uma vez. Os dois usam tokens públicos da
  // lib (não uma duração inventada só pra esse componente) de propósito:
  // `ELayoutAuthenticated`, que reage ao `v-model:collapsed` deste
  // componente pra ajustar a própria margem do conteúdo, usa esses mesmos
  // tokens na própria transição de padding, pra andar em sincronia com o
  // rail em vez de terminar antes/depois dele (largura/posição do próprio
  // rail também vêm de tokens públicos — `--e-sidebar-width`/
  // `--e-sidebar-width-collapsed`/`--e-sidebar-offset`, ver `tokens.scss` —
  // pelo mesmo motivo: os dois componentes são irmãos no DOM, não pai/filho,
  // então só uma CSS custom property em `:root` chega nos dois ao mesmo
  // tempo).
  transition:
    width var(--e-transition-slow),
    background var(--e-transition-slow);
}

.e-sidebar.collapsed {
  width: var(--e-sidebar-width-collapsed);
}

.e-sidebar__inner {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 48px);
  padding: 22px 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 0 var(--pad);
  margin-bottom: 14px;
  color: var(--accent);
  opacity: 1;
  transition: opacity var(--e-transition-fast);
}

.e-sidebar.collapsed .brand {
  opacity: 0;
  pointer-events: none;
}

.brand-mark {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
}

.brand-mark img {
  width: 34px;
  height: 34px;
}

.brand-name {
  flex: 1 1 auto;
  color: var(--text);
}

.collapse-btn {
  position: absolute;
  top: 22px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 13px;
  background: var(--surface);
  color: var(--muted);
  cursor: pointer;
  transition:
    right var(--e-transition-slow),
    background var(--e-transition-fast),
    color var(--e-transition-fast);
}

.collapse-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.e-sidebar.collapsed .collapse-btn {
  right: 11px;
}

.profile {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 var(--avatar-pad);
  margin-bottom: 22px;
}

.avatar {
  flex: 0 0 auto;
  width: var(--avatar);
  height: var(--avatar);
  border-radius: 50%;
  border: 3px solid var(--card);
  overflow: hidden;
  background: var(--card);
  box-shadow: var(--e-shadow-sm);
  transition:
    border-color var(--e-transition-slow),
    background var(--e-transition-slow);
}

.avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-text {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  white-space: nowrap;
}

.profile-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.profile-role {
  font-size: 12px;
  color: var(--muted);
}

.divider {
  height: 1px;
  border: 0;
  margin: 20px 16px;
  background: var(--divider);
  transition: background var(--e-transition-slow);
}

.nav {
  flex: 0 1 auto;
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  scrollbar-width: none;
}

.nav-li {
  position: relative;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  height: 54px;
  padding: 0 var(--pad);
  border: 0;
  background: transparent;
  color: var(--muted);
  text-decoration: none;
  cursor: pointer;
  transition:
    background var(--e-transition-fast),
    color var(--e-transition-fast);
}

.nav-item .label {
  flex: 1 1 auto;
  text-align: left;
}

.nav-item:hover {
  color: var(--text);
}

.nav-item.active {
  background: var(--band);
  color: var(--band-text);
  font-weight: 600;
}

.nav-item.active::after {
  content: '';
  position: absolute;
  top: 50%;
  right: 0;
  translate: 0 -50%;
  width: 6px;
  height: 34px;
  border-radius: 8px 0 8px 0;
  background: var(--accent);
}

.nav-item--inert {
  cursor: not-allowed;
  opacity: 0.5;
}

// Regra compartilhada de todo texto que precisa sumir quando o rail
// recolhe (nome da marca, texto do perfil, label de cada item de menu,
// label do toggle de tema) — desaparece com um fade, não um corte seco
// (`display:none`/`visibility:hidden`), e o `overflow`/`white-space` evita
// que o texto quebre linha ou vaze por cima de outro elemento no meio da
// animação de largura do rail.
.label {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  opacity: 1;
  transition: opacity var(--e-transition-fast);
}

.e-sidebar.collapsed .label {
  opacity: 0;
}

// Labels de dentro do flyout (ver `.nav-flyout` abaixo) não seguem a regra
// acima — ali sempre representam o rail "aberto" visualmente, então o texto
// fica sempre visível, não importa se o rail em si está recolhido.
.nav-flyout .label {
  opacity: 1;
}

.nav-group {
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav-group .nav-item {
  padding-left: calc(var(--pad) + 22px + 16px);
  height: 44px;
}

.e-sidebar.collapsed .nav-group,
.e-sidebar.collapsed .chevron {
  display: none;
}

// Flyout dos filhos de um grupo, só existe (no DOM) enquanto o rail está
// recolhido — ver `handleGroupHover`/`hoveredGroupCollapsed` no script.
// Fica coladinho na borda direita do rail (sem gap) de propósito: o mouse
// precisa conseguir ir do ícone do grupo até o flyout sem sair da área de
// hover do `<li>` (que envolve os dois), senão ele fecharia sozinho no meio
// do caminho.
.nav-flyout {
  position: absolute;
  top: 0;
  left: 100%;
  z-index: var(--e-z-dropdown);
  min-width: 200px;
  padding: var(--e-space-2);
  margin-left: var(--e-space-2);
  border-radius: var(--e-radius-md);
  background: var(--card-raised);
  box-shadow: var(--e-shadow-lg);
  opacity: 0;
  transform: translateX(-6px);
  pointer-events: none;
  transition:
    opacity var(--e-transition-fast),
    transform var(--e-transition-fast);
}

.nav-flyout--visible {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}

.nav-flyout__title {
  display: block;
  padding: var(--e-space-2) var(--e-space-3);
  font-size: var(--e-font-size-xs);
  font-weight: var(--e-font-weight-semibold);
  color: var(--muted);
}

.nav-flyout .nav-item {
  height: 40px;
  padding: 0 var(--e-space-3);
  border-radius: var(--e-radius-sm);
}

.theme-toggle {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  height: 54px;
  padding: 0 var(--pad);
  margin-top: 12px;
  color: var(--muted);
}

.theme-label {
  flex: 1 1 auto;
}

.e-sidebar.collapsed .theme-toggle {
  justify-content: center;
  padding-inline: 0;
}
</style>
