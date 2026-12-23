# @guilherme/vue-base

Biblioteca de componentes Vue 3 compartilhada entre os projetos: componentes de UI (botões, formulários, tabelas, gráficos, calendário, kanban, menu lateral, notificações...), composables, serviços HTTP/autenticação, roteamento e utilitários.

`vue` e `vue-router` são *peer dependencies* e não vão dentro do bundle.

## Instalação

Direto do GitHub (o `dist/` é gerado automaticamente na instalação pelo script `prepare`):

```bash
npm install github:SEU_USUARIO/vue-base#v0.0.1
```

Requer `vue ^3.5` e `vue-router ^4` no projeto consumidor.

## Uso

```js
// main.js
import { createApp } from 'vue';
import { Core } from '@guilherme/vue-base';
import '@guilherme/vue-base/style.css';   // tokens + estilos dos componentes
import '@guilherme/vue-base/icons.css';   // @font-face do Material Symbols (arquivo grande, separado de propósito)

const app = createApp(App);
await Core.init(app, router, routes, {
  baseURL: import.meta.env.VITE_MANAGEMENT_API_URL, // API que autentica, com o prefixo: o login chama ${baseURL}/auth
  // notifications: { baseURL, route } — liga o sino (API de notificações)
  // theme, menu, user, company...
});
app.mount('#app');
```

`Core.init` registra todos os componentes globalmente e configura os guards de rota. Chame-o uma única vez.

## Desenvolvimento

```bash
npm install
npm run dev               # playground local (src/main.js + src/App.vue)
npm run storybook         # catálogo de componentes em http://localhost:6006
npm run build             # gera dist/ (modo biblioteca do Vite)
```

## Versionamento

Publique versões com tags (`git tag v0.0.2 && git push origin v0.0.2`) e referencie a tag na instalação.
