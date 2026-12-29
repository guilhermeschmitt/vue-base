<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useAppInfo } from '../../composables/appInfo';
import { useTheme } from '../../composables/theme';
import { usePermission } from '../../composables/permission';
import EIcon from '../icon/EIcon.vue';
import ETooltip from '../overlay/ETooltip.vue';
import EAvatar from '../misc/EAvatar.vue';
import EContextSwitcher from './EContextSwitcher.vue';
import ENotificationBell from '../notification/ENotificationBell.vue';
import { useNotifications } from '../../composables/notifications';

/**
 * ESidebarMenu — menu lateral recolhível, altura da tela inteira, grudado na
 * borda esquerda (não é mais `position: fixed`/flutuante — é um item de flex
 * normal dentro do `ELayoutAuthenticated`, que é quem monta este componente
 * de verdade; ver JSDoc dele). Dados de menu/usuário/empresa vêm de
 * `Core.init(app, router, { menu, user, company })` (via `useAppInfo()`,
 * mesmo padrão "singleton" do `useTheme`/`useModal`) — não recebe nada disso
 * por prop, só `<ESidebarMenu />` já basta.
 *
 * `menu` é um array de itens `{ label, icon, to, permissions? }` (folha,
 * navega via `vue-router`) ou `{ label, icon, children: [...], permissions? }`
 * (grupo — expande/recolhe uma sub-lista de folhas; grupos não navegam
 * sozinhos e não suportam mais de um nível de aninhamento). `permissions`
 * (string ou array de strings, mesmo formato aceito em qualquer prop de
 * permissão da lib — ver `usePermission()`) é opcional; sem ela, o item
 * aparece pra qualquer usuário logado. Um item (folha ou filho de grupo)
 * some do menu quando a role atual não atende `permissions`; um grupo some
 * inteiro quando nenhum dos filhos sobra visível (mesmo que o grupo em si
 * não tenha `permissions` própria) — não faz sentido mostrar um grupo vazio.
 * O item ativo é derivado da rota atual (`route.name`), não de estado
 * próprio — inclusive o grupo que contém a rota ativa se auto-expande. Se
 * `to` referenciar uma rota ainda
 * não registrada no router, o item vira um elemento inerte (mesmo visual,
 * sem navegar) em vez de quebrar o menu inteiro — `RouterLink` lança
 * exceção pra nome de rota inexistente, então isso é checado antes. Com o
 * rail recolhido, um item **sem filhos** (folha, tema, settings, logout)
 * ganha um `ETooltip` com o nome completo; um **grupo** (com filhos) nunca
 * usa tooltip — abre o flyout ao lado com os filhos no hover/foco em vez
 * disso (`.nav-flyout`), já que o flyout mostra o nome do grupo por conta
 * própria (`.nav-flyout__title`).
 *
 * O avatar do usuário é um `EAvatar`: a imagem de `user.avatar` se houver (ver
 * `AuthService._syncAvatarFromApi`, `src/services/AuthService.js` —
 * sincronizada automaticamente depois do login), senão as iniciais do nome
 * numa cor estável (nunca fica vazio).
 *
 * Logo acima do botão de tema, sempre no fundo do rail, um item "Settings"
 * (ícone `settings`) navega pra `base.settings` (`settingsRoute`, ver
 * `src/router/settingsRoute.js`) — igual ao `Logout` abaixo, é estrutural
 * do próprio componente, não um item do array `menu` de `Core.init`; sem
 * `settingsRoute` espalhada nas rotas da app hospedeira, vira um elemento
 * inerte (mesmo tratamento de um item de `menu` apontando pra uma rota não
 * registrada).
 *
 * O botão de tema usa `useTheme()` de verdade (`resolvedTheme`/
 * `toggleTheme`) — não é mais um toggle switch, é um botão de ação só que
 * troca de rótulo/ícone conforme o tema **resolvido** no momento (mesmo em
 * modo "system"): mostra "Modo escuro" (lua) se a tela está clara, ou "Modo
 * claro" (sol) se está escura — sempre descrevendo o que vai acontecer ao
 * clicar, não o estado atual. Por baixo dos panos, `resolvedTheme` já reage
 * em tempo real a mudança de preferência do SO via um listener em
 * `matchMedia`. Por último, sempre no fundo do menu, um botão de "Logout"
 * (cor de destaque/perigo, pra se diferenciar do resto) — o componente não
 * sabe nada sobre autenticação de verdade (ainda não existe back-end pra
 * isso), só emite `logout` ao ser clicado; quem consome decide o que fazer
 * (limpar sessão, navegar pra rota de login, etc.).
 *
 * O estado de recolhido é local (não persiste entre recarregamentos) e
 * também disponível via `v-model:collapsed`, pra um layout por fora reagir
 * a ele (o `ELayoutAuthenticated` usa isso pra dimensionar a área de
 * conteúdo ao lado).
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
 * <ESidebarMenu @logout="onLogout" />
 */
const collapsed = defineModel('collapsed', {
  type: Boolean,
  default: false,
});

const props = defineProps({
  /**
   * Com o rail recolhido, tocar num grupo abre o menu inteiro nele, em vez do flyout ao lado (que numa tela de
   * toque estreita não cabe nem rola). O `ELayoutAuthenticated` liga abaixo do breakpoint `md`.
   */
  expandOnGroup: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['logout']);

const { appInfo } = useAppInfo();
const { resolvedTheme, toggleTheme } = useTheme();
const { hasPermission } = usePermission();
const route = useRoute();
const router = useRouter();
// Sino da caixa de notificações: só com `Core.init(..., { notifications: { baseURL, route } })`.
const notificationsEnabled = useNotifications().isEnabled();

const expandedGroups = ref(new Set());

// Filtra `appInfo.menu` pela `permissions` de cada item (ver JSDoc acima) —
// mantém as MESMAS referências de objeto de `appInfo.menu` (só filtra o
// array, nunca clona/remapeia um item), porque `expandedGroups` é um `Set`
// de referências de item: um item filtrado (clonado) não bateria mais com
// o que já está no Set, quebrando o auto-expandir/lembrar do grupo aberto.
function isMenuItemVisible(item) {
  return hasPermission(item.permissions);
}

// Filhos são sempre folha (só um nível de aninhamento, ver JSDoc acima) —
// não precisam preservar identidade de objeto (nada os guarda num Set),
// então filtrar por valor a cada chamada é seguro.
function visibleChildren(item) {
  return (item.children || []).filter(isMenuItemVisible);
}

// "Settings" é item fixo do rail: some quando a app restringe a rota (`meta.permission`) e a pessoa não atende.
const canOpenSettings = computed(
  () => !router.hasRoute('base.settings') || hasPermission(router.resolve({ name: 'base.settings' }).meta.permission),
);

const visibleMenu = computed(() =>
  appInfo.menu.filter((item) => {
    if (!isMenuItemVisible(item)) return false;
    return !isGroup(item) || visibleChildren(item).length > 0;
  }),
);

// Com o rail recolhido, um grupo (que tem filhos) não tem onde mostrar a
// sub-lista — os filhos ficariam inalcançáveis. Em vez disso, passar o
// mouse (ou focar via teclado) sobre o ícone do grupo abre um flyout ao
// lado com os filhos, só enquanto `collapsed` (ver `.nav-flyout` no CSS).
//
// O flyout é teleportado pro `<body>` (mesma técnica do `ETooltip`, ver
// JSDoc dele) em vez de `position: absolute` ancorado no próprio `<li>`:
// `.e-sidebar` é `position: sticky`, que sempre cria um novo stacking
// context (mesmo com `z-index: auto`), e a área de conteúdo do
// `ELayoutAuthenticated` (irmã flex declarada depois no DOM) pintava por
// cima do flyout inteiro, mesmo com `overflow`/`z-index` corretos — o
// `z-index` nunca chegava a ser comparado contra o conteúdo, porque estava
// preso um nível acima. Só existe UM flyout por vez (`hoveredGroupCollapsed`
// guarda o item, não um Set), então um único elemento teleportado (fora do
// `v-for`) já basta.
const FLYOUT_GAP = 8; // px, mesmo valor de `--e-space-2` (ver ETooltip)
const hoveredGroupCollapsed = ref(null);
const flyoutPosition = ref({ top: 0, left: 0 });
let closeFlyoutTimer = null;

// Como o flyout deixou de ser descendente do `<li>` no DOM (teleportado),
// mover o mouse do ícone até ele pode passar por um instante sem estar
// sobre nenhum dos dois elementos — sem essa folga, `mouseleave` do `<li>`
// fecharia o flyout antes do cursor chegar. Por isso fechar é agendado com
// um pequeno atraso, cancelado se o mouse (ou foco) entrar no `<li>` ou no
// próprio flyout antes do tempo passar.
function cancelFlyoutClose() {
  clearTimeout(closeFlyoutTimer);
}

function scheduleFlyoutClose() {
  clearTimeout(closeFlyoutTimer);
  closeFlyoutTimer = setTimeout(() => {
    hoveredGroupCollapsed.value = null;
  }, 150);
}

function updateFlyoutPosition(anchorEl) {
  const rect = anchorEl?.getBoundingClientRect();
  if (!rect) return;
  flyoutPosition.value = { top: rect.top, left: rect.right + FLYOUT_GAP };
}

function handleGroupHover(item, isHovering, event) {
  if (!isGroup(item) || props.expandOnGroup) return;
  if (isHovering) {
    cancelFlyoutClose();
    updateFlyoutPosition(event?.currentTarget);
    hoveredGroupCollapsed.value = item;
  } else {
    scheduleFlyoutClose();
  }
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
  if (props.expandOnGroup && collapsed.value) {
    collapsed.value = false;
    expandedGroups.value.add(item);
    return;
  }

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

// O botão sempre descreve a AÇÃO (pro que vai mudar ao clicar), não o
// estado atual — por isso o rótulo/ícone de "modo escuro" aparece quando a
// tela está clara, e vice-versa.
const themeButtonLabel = computed(() => (resolvedTheme.value === 'dark' ? 'Modo claro' : 'Modo escuro'));
const themeButtonIcon = computed(() => (resolvedTheme.value === 'dark' ? 'light_mode' : 'dark_mode'));
</script>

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
          <EAvatar :name="appInfo.user?.name || ''" :src="appInfo.user?.avatar || null" size="large" />
        </span>
        <span class="profile-text label">
          <span class="profile-name">{{ appInfo.user?.name }}</span>
          <span class="profile-role">{{ appInfo.user?.role }}</span>
        </span>
        <ENotificationBell v-if="notificationsEnabled" class="profile-bell" :compact="collapsed" />
      </div>

      <EContextSwitcher class="context" :compact="collapsed" />

      <ul class="nav">
        <li
          v-for="item in visibleMenu"
          :key="item.label"
          class="nav-li"
          @mouseenter="handleGroupHover(item, true, $event)"
          @mouseleave="handleGroupHover(item, false)"
          @focusin="handleGroupHover(item, true, $event)"
          @focusout="handleGroupHover(item, false)"
        >
          <!-- Tooltip só é usado em item SEM filhos (a `ETooltip` do topo do
               menu até o rodapé) — um grupo (com filhos) abre o flyout ao
               lado no lugar (já mostra o nome dele, ver `.nav-flyout__title`
               abaixo), nunca os dois ao mesmo tempo. -->
          <template v-if="isGroup(item)">
            <!-- O cabeçalho do grupo NUNCA usa `isActive(item)` pro próprio
                 estilo — `isActive` num grupo considera os filhos (pra saber
                 quando auto-expandir, ver watch abaixo), mas visualmente o
                 destaque de "rota atual" pertence só ao filho de fato ativo
                 (dentro de `.nav-group`/`.nav-flyout`), não ao grupo em si;
                 senão o cabeçalho ficava com o mesmo negrito/barra colorida
                 de um item ativo mesmo sem ser ele a rota atual. -->
            <button
              type="button"
              class="nav-item"
              :class="{ active: isActive(item) }"
              :aria-expanded="isExpanded(item)"
              :aria-label="item.label"
              @click="toggleGroup(item)"
            >
              <EIcon :icon="item.icon" />
              <span class="label">{{ item.label }}</span>
              <EIcon class="chevron" :icon="isExpanded(item) ? 'expand_less' : 'expand_more'" size="small" />
            </button>

            <ul v-show="isExpanded(item)" class="nav-group">
              <li v-for="child in visibleChildren(item)" :key="child.label">
                <RouterLink
                  v-if="routeExists(child.to)"
                  :to="toLocation(child.to)"
                  class="nav-item"
                  :aria-label="child.label"
                >
                  <EIcon :icon="child.icon" />
                  <span class="label">{{ child.label }}</span>
                </RouterLink>
                <ETooltip v-else text="Rota não configurada">
                  <template #default="{ describedBy }">
                    <span class="nav-item nav-item--inert" :aria-label="child.label" :aria-describedby="describedBy">
                      <EIcon :icon="child.icon" />
                      <span class="label">{{ child.label }}</span>
                    </span>
                  </template>
                </ETooltip>
              </li>
            </ul>
          </template>

          <ETooltip v-else-if="routeExists(item.to)" :text="item.label" :disabled="!collapsed" placement="right">
            <template #default="{ describedBy }">
              <RouterLink
                :to="toLocation(item.to)"
                class="nav-item"
                :class="{ active: isActive(item) }"
                :aria-label="item.label"
                :aria-describedby="describedBy"
              >
                <EIcon :icon="item.icon" />
                <span class="label">{{ item.label }}</span>
              </RouterLink>
            </template>
          </ETooltip>
          <ETooltip v-else :text="collapsed ? item.label : 'Rota não configurada'" placement="right">
            <template #default="{ describedBy }">
              <span class="nav-item nav-item--inert" :aria-label="item.label" :aria-describedby="describedBy">
                <EIcon :icon="item.icon" />
                <span class="label">{{ item.label }}</span>
              </span>
            </template>
          </ETooltip>
        </li>
      </ul>

      <!-- Rail recolhido: os filhos do grupo em hover/foco (escondidos pelo
           CSS `.collapsed .nav-group`) reaparecem aqui, num flyout ao lado.
           Teleportado pro `<body>` (ver comentário de `hoveredGroupCollapsed`
           no script) — por isso as cores abaixo usam os tokens `--e-color-*`
           completos em vez dos aliases locais de `.e-sidebar` (`--muted`,
           `--band`, `--accent`, ...), que não seriam herdados fora da
           subárvore do componente. -->
      <Teleport to="body">
        <!-- `v-if="collapsed"` mantém o elemento montado o tempo todo (não
             só enquanto um grupo está em hover) de propósito — é isso que
             permite a transição de opacidade/`transform` de entrada/saída
             (`.nav-flyout--visible`, ver CSS); montar/desmontar a cada
             hover perderia o fade, aparecendo/sumindo de forma seca. -->
        <div
          v-if="collapsed"
          class="nav-flyout"
          :class="{ 'nav-flyout--visible': !!hoveredGroupCollapsed }"
          :style="{ top: `${flyoutPosition.top}px`, left: `${flyoutPosition.left}px` }"
          @mouseenter="cancelFlyoutClose"
          @mouseleave="scheduleFlyoutClose"
          @focusin="cancelFlyoutClose"
          @focusout="scheduleFlyoutClose"
        >
          <template v-if="hoveredGroupCollapsed">
            <span class="nav-flyout__title">{{ hoveredGroupCollapsed.label }}</span>
            <template v-for="child in visibleChildren(hoveredGroupCollapsed)" :key="child.label">
              <RouterLink v-if="routeExists(child.to)" :to="toLocation(child.to)" class="nav-item">
                <EIcon :icon="child.icon" />
                <span class="label">{{ child.label }}</span>
              </RouterLink>
              <ETooltip v-else text="Rota não configurada">
                <template #default="{ describedBy }">
                  <span class="nav-item nav-item--inert" :aria-label="child.label" :aria-describedby="describedBy">
                    <EIcon :icon="child.icon" />
                    <span class="label">{{ child.label }}</span>
                  </span>
                </template>
              </ETooltip>
            </template>
          </template>
        </div>
      </Teleport>

      <div class="bottom-actions">
        <ETooltip v-if="canOpenSettings" text="Settings" :disabled="!collapsed" placement="right">
          <template #default="{ describedBy }">
            <RouterLink
              v-if="router.hasRoute('base.settings')"
              :to="{ name: 'base.settings' }"
              class="nav-item"
              :class="{ active: route.name === 'base.settings' }"
              :aria-describedby="describedBy"
            >
              <EIcon icon="settings" />
              <span class="label">Settings</span>
            </RouterLink>
            <span v-else class="nav-item nav-item--inert" aria-label="Settings" :aria-describedby="describedBy">
              <EIcon icon="settings" />
              <span class="label">Settings</span>
            </span>
          </template>
        </ETooltip>

        <ETooltip :text="themeButtonLabel" :disabled="!collapsed" placement="right">
          <template #default="{ describedBy }">
            <button type="button" class="nav-item theme-btn" :aria-describedby="describedBy" @click="toggleTheme">
              <EIcon :icon="themeButtonIcon" />
              <span class="label">{{ themeButtonLabel }}</span>
            </button>
          </template>
        </ETooltip>

        <hr class="divider" />

        <ETooltip text="Logout" :disabled="!collapsed" placement="right">
          <template #default="{ describedBy }">
            <button type="button" class="nav-item logout-btn" :aria-describedby="describedBy" @click="emit('logout')">
              <EIcon icon="logout" />
              <span class="label">Logout</span>
            </button>
          </template>
        </ETooltip>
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
  --avatar: 46px;
  --avatar-pad: var(--e-space-3);

  // `sticky` (não `fixed`/`absolute`) de propósito: precisa continuar
  // ocupando espaço de verdade no layout flex do `ELayoutAuthenticated`
  // (senão a área de conteúdo não teria como saber quanto encolher/esticar
  // quando o rail recolhe/expande — é o próprio flex que resolve isso,
  // sozinho, sem nenhum cálculo de padding manual), mas sem rolar junto com
  // o conteúdo caso ele seja mais alto que a tela.
  position: sticky;
  top: 0;
  align-self: flex-start;
  flex: 0 0 auto;
  width: var(--e-sidebar-width);
  height: 100vh;
  border-right: 1px solid var(--divider);
  background: var(--card);
  // O rail (largura) usa `--e-transition-slow` (320ms) — é o movimento
  // "âncora" da coreografia de recolher/expandir; o conteúdo (fade dos
  // labels, ver `.label` abaixo) usa `--e-transition-fast` (120ms), bem
  // mais rápido, pra terminar de sumir bem antes do rail acabar de encolher
  // (e só começar a aparecer depois que o rail já abriu espaço) — é essa
  // diferença de ritmo entre os dois que faz a transição parecer fluida em
  // vez de tudo saltando junto de uma vez. `--e-sidebar-width`/
  // `--e-sidebar-width-collapsed` (ver `tokens.scss`) são tokens públicos em
  // vez de valores locais porque, mesmo com a largura resolvida aqui, uma
  // app hospedeira branded pode querer um rail mais largo/estreito — mudar
  // só o token, sem precisar sobrescrever a regra CSS inteira.
  transition:
    width var(--e-transition-slow),
    background var(--e-transition-slow);
}

.e-sidebar.collapsed {
  width: var(--e-sidebar-width-collapsed);
}

// No celular, a barra do navegador encolhe a área visível: com `vh` o rodapé (Logout) ficaria atrás dela.
@media (max-width: 767.98px) {
  .e-sidebar {
    height: 100dvh;
  }
}

.e-sidebar__inner {
  display: flex;
  flex-direction: column;
  height: 100%;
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
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 var(--avatar-pad);
  margin-bottom: 22px;
}

// Sino (ENotificationBell, com `Core.init({ notifications })`): na ponta direita da linha do perfil; com o rail
// recolhido, um botão pequeno sobre o canto de baixo do avatar (a bolinha continua à vista).
.e-sidebar.collapsed .profile-bell {
  position: absolute;
  top: calc(var(--avatar) - 1.25rem);
  left: calc(var(--avatar-pad) + var(--avatar) - 1.25rem);
}

.context {
  padding: 0 var(--avatar-pad);
  margin: -10px 0 16px;
}

.avatar {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: var(--avatar);
  height: var(--avatar);
  border-radius: 50%;
  border: 3px solid var(--card);
  overflow: hidden;
  background: var(--surface-hover);
  color: var(--muted);
  box-shadow: var(--e-shadow-sm);
  transition:
    border-color var(--e-transition-slow),
    background var(--e-transition-slow);
}

// O EAvatar ocupa a moldura inteira (foto ou iniciais); a borda/sombra são da moldura.
.avatar :deep(.e-avatar) {
  width: 100%;
  height: 100%;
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
  // `flex: 1` (não `0 1 auto`) de propósito — é isso que faz o menu ocupar
  // todo o espaço que sobra entre o bloco de usuário e o rodapé (tema +
  // logout), empurrando o rodapé pro fim da tela, em vez de os dois
  // ficarem colados logo abaixo do último item de menu.
  flex: 1 1 auto;
  list-style: none;
  margin: 0;
  padding: 0;
  // `overflow-x: visible` explícito é necessário aqui: por spec, quando um
  // eixo tem overflow diferente de `visible` (aqui, `overflow-y: auto`) e o
  // outro fica em `visible`, o eixo `visible` é computado como `auto`
  // também — sem essa linha, `.nav` viraria um contexto de clipping nos
  // dois eixos, cortando qualquer coisa que extrapole a largura dele (o
  // `ETooltip` com `placement="right"` de um item folha, ou o `.nav-flyout`
  // de um grupo, ver abaixo).
  overflow-y: auto;
  overflow-x: visible;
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

// Flyout dos filhos de um grupo, mostrado com o rail recolhido — ver
// `handleGroupHover`/`hoveredGroupCollapsed`/`updateFlyoutPosition` no
// script. Teleportado pro `<body>` (mesma técnica do `ETooltip`): um
// ancestral `position: sticky`/`fixed` (aqui, `.e-sidebar`) sempre cria um
// novo stacking context, então um `.nav-flyout` só `position: absolute`
// ficava preso dentro dele e a área de conteúdo (irmã flex declarada depois
// no DOM, dentro do `ELayoutAuthenticated`) pintava por cima mesmo com
// z-index maior. `position: fixed` + `top`/`left` calculados em JS
// (`getBoundingClientRect()` do `<li>`, recalculado a cada hover) substitui
// o antigo `top: 0; left: 100%` relativo ao próprio item.
//
// Por estar fora da subárvore de `.e-sidebar`, não herda os aliases locais
// definidos lá (`--muted`, `--band`, `--accent`, `--card-raised`, ...) — por
// isso usa os tokens `--e-color-*` completos direto, tanto aqui quanto nas
// regras `.nav-flyout .nav-item*`/`.nav-flyout__title` abaixo.
.nav-flyout {
  position: fixed;
  z-index: var(--e-z-dropdown);
  min-width: 200px;
  padding: var(--e-space-2);
  border-radius: var(--e-radius-md);
  background: var(--e-color-surface-raised);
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
  color: var(--e-color-text-secondary);
}

.nav-flyout .nav-item {
  height: 40px;
  padding: 0 var(--e-space-3);
  border-radius: var(--e-radius-sm);
  color: var(--e-color-text-secondary);
}

.nav-flyout .nav-item:hover {
  color: var(--e-color-text);
}

.nav-flyout .nav-item.active {
  background: var(--e-color-primary-subtle);
  color: var(--e-color-primary);
}

.nav-flyout .nav-item.active::after {
  background: var(--e-color-primary);
}

// Botões de tema/logout reaproveitam a classe `.nav-item` (mesmo tamanho,
// padding e comportamento de hover/label dos itens de menu) — o padding
// horizontal (`--pad`) já bate exatamente com a largura do rail recolhido
// (`--pad` + ícone + `--pad`), então o ícone fica centralizado sozinho
// nesse estado, sem precisar de nenhuma regra extra de centralização.
.bottom-actions {
  flex: 0 0 auto;
  margin-top: 12px;
}

// Precisa vir DEPOIS de `.nav-item:hover` (declarado bem acima neste
// arquivo) — mesma especificidade (classe + pseudo-classe), então quem
// decide é a ordem de declaração, não qual regra é logicamente "mais
// específica pro caso". Já existiu um bug real nesse arquivo por causa
// dessa pegadinha (ver nota em `.label` mais acima) — cuidado ao reordenar.
.logout-btn {
  color: var(--e-color-danger);
}

.logout-btn:hover {
  background: var(--e-color-danger-subtle);
  color: var(--e-color-danger);
}
</style>
