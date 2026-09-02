# CLAUDE.md

Este arquivo fornece orientações ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## O que é isso

`@guilherme/vue-base` é uma biblioteca de componentes Vue 3 (não uma aplicação independente). É construída com Vite em modo biblioteca e publicada a partir de `dist/` tanto como build ESM (`my-vue-core.js`) quanto UMD (`my-vue-core.umd.js`). `vue` e `vue-router` são peer dependencies (externalizadas no build, não incluídas no bundle).

## Comandos

- `npm run dev` — inicia o servidor de desenvolvimento do Vite usando `index.html` / `src/main.js` / `src/App.vue` como um playground local para desenvolver componentes. Esse playground não faz parte da biblioteca publicada.
- `npm run build` — constrói a biblioteca via modo lib do Vite (entrada: `src/index.js`) para dentro de `dist/`.
- `npm run preview` — serve localmente o resultado já construído em `dist/`.
- `npm run storybook` — inicia o Storybook (porta 6006) para navegar e testar cada componente isoladamente, com controles por propriedade. Ver seção "Storybook" abaixo.
- `npm run build-storybook` — gera o build estático do Storybook em `storybook-static/` (gitignored).

Não há test runner, linter ou formatter configurado neste repositório.

## Arquitetura

**Ponto de entrada da biblioteca:** `src/index.js` exporta `Core` de `src/Core.js`. Essa é a única exportação pública — aplicações consumidoras importam `Core` do pacote.

**`Core` (src/Core.js)** é um bootstrapper singleton para aplicações consumidoras:
```js
Core.init(app, router, options)
```
Ele registra todos os componentes da biblioteca globalmente na instância `app` do Vue e configura os guards de rota. Deve ser chamado uma única vez a partir do `main.js` da aplicação hospedeira, passando as instâncias `app` e `vue-router` dessa aplicação.

**Registro de componentes (src/plugins/components.js):** cada categoria de componente em `src/components/<categoria>/` exporta, no seu próprio `index.js`, um objeto padrão mapeando nome do componente → componente (ex: `src/components/button/index.js` exporta `{ EButton }`). O `plugins/components.js` mescla os mapas de todas as categorias e registra cada componente globalmente via `app.component(name, component)`. Para adicionar um novo componente: crie o arquivo `.vue` na pasta de categoria apropriada (ou em uma nova), exporte-o no `index.js` dessa categoria, e importe/espalhe (`spread`) essa exportação em `plugins/components.js`.

**Categorias de componentes** (`src/components/`): `button`, `form`, `icon`, `misc`, `overlay`, `panel`. Todos os componentes são nomeados com o prefixo `E` (`EButton`, `EIcon`, `EForm`, `EHeader`, `ESubHeader`, `EModal`, `ECard`, `EDivider`).

**Documentação de props e Storybook:** cada prop em `defineProps` (e o `defineEmits`) leva um comentário JSDoc explicando seu propósito — isso vira tooltip no IDE de quem consome a lib e também alimenta a extração automática de `argTypes`/descrições do Storybook (`vue-docgen-api`, usado pelo framework `@storybook/vue3-vite`), então documentar bem a prop ali é o único lugar que precisa ser mantido. `EButton.vue` é a referência desse padrão — inclusive com um bloco de JSDoc no topo do `<script setup>` com `@example`s de uso. Todo componente novo deve ganhar um arquivo `<Nome>.stories.js` ao lado do `.vue` (ver `EButton.stories.js` e `EIcon.stories.js`), com pelo menos uma story `Playground` (todas as props controláveis) — é isso que aparece em `npm run storybook` como página de verificação do componente.

**Guards de rota (src/router/guards.js):** `registerRouterGuards(router, options)` anexa um hook `beforeEach` ao router passado para `Core.init`. Atualmente é um stub — destinado a verificações de autenticação/permissão. `src/router/checkPermissions.js` já implementa a lógica de checagem de permissão/UF que esse guard deve usar; `src/router/createCrudRoute.js` gera o conjunto padrão de rotas (list/create/edit/view) para um módulo CRUD; `src/router/publicRoutes.js` define as rotas públicas de autenticação (login, recuperação de senha etc.), apontando para os componentes stub em `src/views/auth/`.

**Camada de serviços (src/services/):** `ApiService` (classe base abstrata) encapsula um recurso REST: subclasses sobrescrevem `config()` retornando `{ baseURL, resource, pageSize, pageSort, ... }`, e podem sobrescrever os hooks `beforeFilter`/`beforeSave`/`afterSave`/`prepareCollectionOnLoad`/`prepareRecordOnLoad` para customizar o comportamento. `HttpRequest.js` cria a instância axios usada internamente (com `queryParamsHelper.serializer` como `paramsSerializer`). `CrudService` estende `ApiService` e implementa as operações CRUD completas (`loadCollection`, `loadRecord`, `insertRecord`, `updateRecord`, `deleteRecord`, `loadReport`) — é a classe que uma app consumidora normalmente estende para cada recurso da API. `src/helpers/queryParamsHelper.js` monta a query string de listagem (paginação, ordenação, filtros) e `src/utils/Filter.js` é o query-builder usado para filtros complexos (`filter.where(...)`, `.orWhere(...)`, etc., gerando sintaxe RSQL-like).

**Composables (src/composables/):** `useForm` (`form.js`) é o composable de formulário CRUD — integra `useValidation`, o `route`/`router` do vue-router e uma instância de `service` (tipicamente um `CrudService`) para orquestrar carregar/validar/enviar um registro (`state` INSERT/EDIT/VIEW é inferido do nome da rota). `useValidation` (`validation.js`) valida um `ref` de dados contra um schema do `yup`, expondo `errors` como `{ campo: mensagem }`, `isValid` e `clearErrors`. `useTheme` (`theme.js`) controla o tema claro/escuro/sistema (ver seção de Design tokens abaixo).

**Design tokens e tema (src/styles/):** `src/styles/tokens.scss` define todos os tokens visuais da biblioteca como **CSS custom properties em tempo de execução** (prefixo `--e-`), em duas camadas: primitivos (`--e-primitive-*`, a paleta bruta) e semânticos (`--e-color-*`, `--e-font-*`, `--e-space-*`, `--e-radius-*`, `--e-shadow-*`, `--e-transition-*`, `--e-z-*`), que são o que os componentes de fato consomem. Por ser white-label, qualquer app hospedeira pode sobrescrever qualquer token redefinindo-o em `:root`. O tema escuro é aplicado em duas camadas simultâneas — automática via `@media (prefers-color-scheme: dark)` e manual via `:root[data-theme="dark"]` (que sempre vence a preferência do sistema) — usando o mixin `e-dark-theme-tokens` para não duplicar os valores. `src/styles/index.scss` é o ponto de entrada importado por `src/index.js`; o Vite extrai isso em `dist/my-vue-core.css`, exposto no `package.json` como subpath export `@guilherme/vue-base/style.css` (precisa ser importado manualmente pela app consumidora, como em qualquer lib de componentes Vue). `useTheme()` (`src/composables/theme.js`) alterna entre `"light"`/`"dark"`/`"system"`, persiste a escolha em `localStorage` e aplica/remove o atributo `data-theme` no `<html>`; `Core.init(app, router, { theme })` já chama `useTheme().setTheme(theme)` no bootstrap se a opção for passada. Componentes devem estilizar-se com `<style lang="scss" scoped>` consumindo `var(--e-*)` (nunca seletores de elemento globais como `button { }` sem `scoped`, pois isso vazaria para toda a app hospedeira) — `EButton.vue` é a referência desse padrão.

**Ícones (src/components/icon/EIcon.vue):** usa a fonte Material Symbols (Google) via a classe `.material-symbols-outlined`, que recebe o nome do ícone como texto (`<EIcon icon="search" />`, mesma nomenclatura de https://fonts.google.com/icons). A fonte é auto-hospedada pelo pacote (`material-symbols`, devDependency usada só em build) em vez de depender do CDN do Google Fonts — mas, como o `.woff2` completo tem ~3.9MB e o Vite em modo lib embutiria qualquer asset referenciado via `url()` como base64 direto no CSS (não tem como saber o path público final da app hospedeira para emitir um arquivo separado), o `@font-face` é copiado como estático por um plugin próprio em `vite.config.js` (`copyIconFont`, via `generateBundle`, sem passar pelo pipeline de assets do Vite) para `dist/icons/`, fora do `my-vue-core.css` principal. Por isso quem for usar `EIcon` precisa importar dois CSS, não um:
```js
import '@guilherme/vue-base/style.css';   // tokens + estilos dos componentes
import '@guilherme/vue-base/icons.css';   // @font-face do Material Symbols (~3.9MB, separado de propósito)
```
`src/styles/icons.scss` (parte do `style.css` principal) só tem a classe utilitária `.material-symbols-outlined` (sem `@font-face`, sem `url()`) — ver comentário no topo do arquivo para o raciocínio completo.

**Storybook (`.storybook/`, `<Componente>.stories.js` ao lado de cada `.vue`):** usado como página de verificação visual dos componentes — mostra cada prop com controles interativos (`argTypes`), gerados a partir do `defineProps`/JSDoc de cada componente. `.storybook/preview.js` importa os design tokens (`src/styles/tokens.scss`) e a fonte de ícones completa (`material-symbols/outlined.css`, sem a restrição de tamanho do build da lib, já que aqui não afeta o pacote publicado) para as stories renderizarem com a aparência real da biblioteca, e expõe um seletor de tema (claro/escuro/sistema) na toolbar que chama `useTheme().setTheme(...)` de verdade. Ao criar um componente novo, crie o `.stories.js` correspondente no mesmo padrão de `EButton.stories.js`.

**Playground de desenvolvimento (`index.html`, `src/main.js`, `src/App.vue`, `src/components/HelloWorld.vue`):** o scaffold padrão do Vite para Vue, usado apenas via `npm run dev` para testar componentes manualmente durante o desenvolvimento. Não faz parte do build da biblioteca (a entrada do `vite.config.js` é `src/index.js`, não `src/main.js`) e não deve ser tratado como código voltado ao consumidor final. Ele não chama `Core.init` nem importa os design tokens — para testar um componente visualmente hoje é preciso importar `src/styles/index.scss` manualmente no playground.
