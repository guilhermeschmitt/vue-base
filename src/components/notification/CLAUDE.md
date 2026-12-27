# Notificações (sino)

**Notificações — sino (src/components/notification/, src/composables/notifications.js, src/services/NotificationService.js):**
- **Ligar:** só existe com `Core.init(app, router, [], { notifications: { baseURL, route } })`. `baseURL` é a API da caixa (`/inbox` do java-notification); `route` é a rota da tela de todas as notificações, que fica na app.
- **Sino** (`ENotificationBell`): o `ESidebarMenu` o põe na ponta da linha do perfil; com o rail recolhido, vira um botão pequeno sobre o canto do avatar.
  - **Bolinha:** mostra as não lidas, com "99+" acima de 99 (`unreadBadge`), em vermelho escuro nos dois temas.
  - **Tempo real:** se atualiza pelo SSE da caixa (`useEventStream` no `/events`, evento `inbox` `{ unread, arrived }`).
  - **Painel:** ao lado do rail, na altura do sino; em tela estreita ocupa a largura toda no topo. Mostra as 5 mais recentes.
  - **Vista = lida:** as não lidas que aparecem ficam destacadas até fechar e já são marcadas como vistas (`POST /seen`).
  - **Ações do painel:** "Mark all as read"; "View all notifications" vai para `route` quando há mais de 5. Clicar numa notificação com ação navega e fecha; Esc devolve o foco ao sino.
  - **Acessibilidade:** a chegada de uma notificação é anunciada num `aria-live`.
- **Linha** (`ENotificationItem`), usada pelo painel e pela tela da app:
  - ícone e tom da categoria (`NOTIFICATION_CATEGORIES`), título, texto (até 2 linhas) e embaixo quando foi (`formatTimeAgo`), o sistema e o rótulo da ação;
  - com `actionPath`, a linha inteira é um `RouterLink`;
  - `fresh` = destaque de nova, decidido por quem lista.
- **Estado único** (`useNotifications()`): `state` só de leitura com `unread`, `total`, `latest`, `loaded` e `arrivals` (muda a cada chegada; a tela da app recarrega quando muda), mais `refresh`, `markSeen`, `markAllRead` e `service()`. O `service()` é o `NotificationService`, com `list(params)` e `getOptions()` para a tela de todas.
- **Preferências** (`views/settings/NotificationPreferences.vue`, `NotificationPreferenceService` → `/notification-preferences`): aba "Notifications" da área da conta (`base.settings?tab=notifications`), aberta também pelo "Preferences" do painel do sino. Canais (sino e e-mail) por categoria, só as dos produtos da pessoa (`utils/notificationPreferences.js`; `CAL` é de todos); grava só o que mudou; categoria com `requiresChannel` não fica sem canal. O `ADMIN` não vê (`canSetPreferences`).
- **Área da conta** (`views/settings/SettingsForm.vue`): uma aba por assunto, a atual em `?tab=`; assunto novo entra em `tabs`.
