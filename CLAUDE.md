# CLAUDE.md

Este arquivo fornece orientações ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## O que é isso

`@guilherme/vue-base` é uma biblioteca de componentes Vue 3 (não uma aplicação independente). É construída com Vite em modo biblioteca e publicada a partir de `dist/` tanto como build ESM (`my-vue-core.js`) quanto UMD (`my-vue-core.umd.js`). `vue` e `vue-router` são peer dependencies (externalizadas no build, não incluídas no bundle).

## Comandos

- `npm run dev` — inicia o servidor de desenvolvimento do Vite usando `index.html` / `src/main.js` / `src/App.vue` como um playground local para desenvolver componentes. Esse playground não faz parte da biblioteca publicada.
- `npm run build` — constrói a biblioteca via modo lib do Vite (entrada: `src/index.js`) para dentro de `dist/`.
- `npm run preview` — serve localmente o resultado já construído em `dist/`.

Não há test runner, linter ou formatter configurado neste repositório.

## Arquitetura

**Ponto de entrada da biblioteca:** `src/index.js` exporta `Core` de `src/Core.js`. Essa é a única exportação pública — aplicações consumidoras importam `Core` do pacote.

**`Core` (src/Core.js)** é um bootstrapper singleton para aplicações consumidoras:
```js
Core.init(app, router, options)
```
Ele registra todos os componentes da biblioteca globalmente na instância `app` do Vue e configura os guards de rota. Deve ser chamado uma única vez a partir do `main.js` da aplicação hospedeira, passando as instâncias `app` e `vue-router` dessa aplicação.

**Registro de componentes (src/plugins/components.js):** cada categoria de componente em `src/components/<categoria>/` exporta, no seu próprio `index.js`, um objeto padrão mapeando nome do componente → componente (ex: `src/components/button/index.js` exporta `{ EButton }`). O `plugins/components.js` mescla os mapas de todas as categorias e registra cada componente globalmente via `app.component(name, component)`. Para adicionar um novo componente: crie o arquivo `.vue` na pasta de categoria apropriada (ou em uma nova), exporte-o no `index.js` dessa categoria, e importe/espalhe (`spread`) essa exportação em `plugins/components.js`.

**Categorias de componentes** (`src/components/`): `button`, `form`, `misc`, `overlay`, `panel`. Todos os componentes são nomeados com o prefixo `E` (`EButton`, `EForm`, `EHeader`, `ESubHeader`, `EModal`, `ECard`, `EDivider`).

**Guards de rota (src/router/guards.js):** `registerRouterGuards(router, options)` anexa um hook `beforeEach` ao router passado para `Core.init`. Atualmente é um stub — destinado a verificações de autenticação/permissão.

**Serviço de API (src/services/ApiService.js):** um wrapper fino sobre axios (`ApiService`) configurável com um `baseURL`, expondo `get`/`post`/`put`/`delete`. Ainda não está integrado ao `Core`.

**Playground de desenvolvimento (`index.html`, `src/main.js`, `src/App.vue`, `src/components/HelloWorld.vue`):** o scaffold padrão do Vite para Vue, usado apenas via `npm run dev` para testar componentes manualmente durante o desenvolvimento. Não faz parte do build da biblioteca (a entrada do `vite.config.js` é `src/index.js`, não `src/main.js`) e não deve ser tratado como código voltado ao consumidor final.
