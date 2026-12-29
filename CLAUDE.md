# CLAUDE.md

Este arquivo fornece orientações ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## O que é isso

`@guilherme/vue-base` é uma biblioteca de componentes Vue 3 (não uma aplicação independente). É construída com Vite em modo biblioteca e publicada a partir de `dist/` tanto como build ESM (`my-vue-core.js`) quanto UMD (`my-vue-core.umd.cjs`). `vue` e `vue-router` são peer dependencies (externalizadas no build, não incluídas no bundle).

## Comandos

- `npm run dev` — inicia o servidor de desenvolvimento do Vite usando `index.html` / `src/main.js` / `src/App.vue` como um playground local para desenvolver componentes. Esse playground não faz parte da biblioteca publicada.
- `npm run build` — constrói a biblioteca via modo lib do Vite (entrada: `src/index.js`) para dentro de `dist/`.
- `npm run preview` — serve localmente o resultado já construído em `dist/`.
- `npm run storybook` — inicia o Storybook (porta 6006) para navegar e testar cada componente isoladamente, com controles por propriedade. Ver seção "Storybook" abaixo.
- `npm run build-storybook` — gera o build estático do Storybook em `storybook-static/` (gitignored).

- `npm test` — roda os testes uma vez (Vitest + Vue Test Utils, ambiente `jsdom`); `npm run test:watch` fica reexecutando. Ver "Testes" em "Verificação".
- `npm run lint` — ESLint (`eslint.config.js`, flat config com `eslint-plugin-vue`) e conferência do Prettier.
- `npm run format` — aplica o Prettier (`.prettierrc.json`: aspas simples, 120 colunas). Rodar antes de commitar.

O CI (`.github/workflows/ci.yml`) roda `npm ci`, `lint`, `test` e `build` em cada `push` e `pull_request`.

## Arquitetura

**Ponto de entrada da biblioteca:** `src/index.js` exporta `Core`, `ApiService`/`CrudService`/`AuthService` (`src/services/`, ver seção própria abaixo), `crudRoute` (`src/router/createCrudRoute.js`), `checkPermissions` (`src/router/checkPermissions.js`), `publicRoutes`/`publicRoutesRedirected` (`src/router/publicRoutes.js` — ver seção "Autenticação" abaixo), `notFoundRoute` (`src/router/notFoundRoute.js` — ver seção "notFoundRoute" abaixo), `settingsRoute` (`src/router/settingsRoute.js` — ver seção "settingsRoute" abaixo), `reportRoutes`, `ReportService` e `DashboardService` (telas de relatórios e dashboards dos produtos, ver `router/CLAUDE.md`), `Filter`/`FILTER_TYPE`/`resetFilterForm` (`src/utils/Filter.js` — `resetFilterForm` explicada no parágrafo do `ETable`/`EFilter` abaixo), `currencyFormatter` (`src/utils/currencyFormatter.js` — formata número como moeda, locale `pt-BR` fixo, mesma lógica usada no totalizador do `ETable`), `documentFormatter` (`src/utils/documentFormatter.js` — recebe um CPF/CNPJ, com ou sem pontuação, e formata: 11 caracteres vira `000.000.000-00`, 14 vira `00.000.000/0000-00` — essa segunda máscara também serve pro novo CNPJ alfanumérico da Receita Federal, que só passou a aceitar letras nas primeiras 12 posições, a pontuação não mudou; qualquer outro tamanho devolve o valor original sem alterar), os formatadores de data/hora/duração de `src/utils/dateTimeFormatter.js` — **o lugar único pra isso; a app não recria `formatDate`/`parseDate`/`isoDate` por tela**. Todos aceitam o valor cru da API (`LocalDate` `"2026-09-26"`, `LocalDateTime`, `Instant`) ou um `Date` e devolvem `""` sem valor: `parseApiDate` (valor → `Date`; `LocalDate` vira meia-noite **local** — `new Date("2026-09-26")` seria o dia anterior no Brasil), `dateFormatter(value, "dd/mm/yyyy")` (tokens do `EInputDate`), `timeFormatter(value, fallback = "-")` (`HH:mm`, com `fallback` pra vazio/inválido, ex. `finishedAt` de sessão em andamento), `formatShortDate` (`"26 Sep"`, ano só fora do ano corrente — cards), `formatLongDate` (`"26 Sep 2026"`), `formatDateRange` (`"26–30 Sep"`, `"26 Sep – 2 Oct"`, um dia só = `"26 Sep"`; fim inclusivo, ano só fora do corrente), `formatDateTime` (`"26 Sep 2026, 13:17"`), `formatWeekdayDate` (`"Monday, September 29"`), `formatDateParts` (`{ weekday: "Wed", day: 14, month: "Oct", year: 2026 }` — bloco de calendário), `formatRelativeDay` (cabeçalho de dia: `"Today"`/`"Yesterday"`/`"Monday, September 28"`, com o ano fora do corrente), `toIsoDate`/`toIsoDateTime` (`"2026-09-26"`/`"2026-09-26T13:17"` na hora local — atributo `datetime` do `<time>` e `LocalDate` pra API), e durações: `formatMinutes` (`"2h 30m"`, `"45m"`, `"0m"`), `formatSeconds` (`"1h 12m"`, abaixo de 1h com segundos `"12m 5s"`, abaixo de 1 min só `"5s"`), `formatElapsed` (há quanto tempo, escala grossa: `"just now"`, `"12m"`, `"1h 12m"`, `"2d 4h"`), `formatClock` (mostrador `"1:12:05"`) e `toIsoDuration` (`"PT1H12M5S"`). Mês sempre `en-US` abreviado (`"Sep"`; o en-GB escreveria "Sept"). `dateDisplayFormat.js` (formato digitável do `EInputDate`) e `formatDate.js` (tokens maiúsculos, querystring da API) têm outro propósito e continuam separados, `formatFileSize`/`saveFile` (`src/utils/fileHelper.js` — tamanho legível `"512 B"`/`"12 KB"`/`"1.5 MB"`, usado também no `EFileInput`/`EUploadImage`, e salvar um `Blob` como download com nome, pra arquivos de endpoint autenticado que um `<a href>` não alcança; mesmo racional: não recriar `formatBytes`/download por tela), `isValidCPF`/`isValidCNPJ`/`isValidDocument` (`src/utils/documentValidator.js` — validação de verdade, com dígito verificador, não só tamanho como o `documentFormatter`; ver parágrafo do `yup.string().document()` abaixo pra detalhe do algoritmo), `yup` (re-exportado — consumidores montam o schema de validação do `useForm` sem precisar de `yup` como dependência própria) e todos os composables (`useForm`, `useValidation`, `useTheme`, `useModal`, `useToast`, `useTable`, `useAppInfo`, `usePermission`, `useEventStream`, `useNotifications`), `hasProduct`/`withProduct` (produto contratado, ver `composables/CLAUDE.md`). Também saem `apiErrorMessage` (`src/utils/apiErrorMessage.js` — mensagem de negócio de um erro 4xx da API, ou o texto padrão) e as funções dos relatórios (`src/utils/report.js`). Isso é o que uma app consumidora tem disponível pra importar do pacote.

**`Core` (src/Core.js)** é um bootstrapper singleton para aplicações consumidoras:
```js
Core.init(app, router, routes, options)
```
Ele registra todos os componentes da biblioteca globalmente na instância `app` do Vue e configura os guards de rota. Deve ser chamado uma única vez a partir do `main.js` da aplicação hospedeira, passando as instâncias `app` e `vue-router` dessa aplicação (o `router` é guardado em `Core.router` — usado, entre outras coisas, pelas telas de autenticação; ver seção "Autenticação" abaixo). `options` hoje aceita `theme` (repassado direto pra `useTheme().setTheme(...)`, ver seção de tema), `menu`/`user`/`company` (repassados pra `useAppInfo().setAppInfo(...)`, consumidos pelo `ESidebarMenu` — ver seção correspondente; `user.role`, se passado aqui, é sobrescrito assim que houver uma sessão válida — ver seção "usePermission" abaixo) e `baseURL` (a raiz, com o prefixo, da API que autentica — o `AuthService` chama `${baseURL}/auth/*`; a lib não fixa endereço nem porta, e os services da app que falam com outras APIs definem a própria `baseURL` em `config()`). `Core.init` também já instancia `AuthService` (`Core.auth`, ver seção "Autenticação" abaixo) — não precisa (nem deve) ser instanciado manualmente por quem consome a lib.

**Registro de componentes (src/plugins/components.js):** cada categoria de componente em `src/components/<categoria>/` exporta, no seu próprio `index.js`, um objeto padrão mapeando nome do componente → componente (ex: `src/components/button/index.js` exporta `{ EButton }`). O `plugins/components.js` mescla os mapas de todas as categorias e registra cada componente globalmente via `app.component(name, component)`. Para adicionar um novo componente: crie o arquivo `.vue` na pasta de categoria apropriada (ou em uma nova), exporte-o no `index.js` dessa categoria, e importe/espalhe (`spread`) essa exportação em `plugins/components.js`.

**Categorias de componentes** (`src/components/`): `button`, `form`, `icon`, `misc`, `overlay`, `panel`, `layout`, `data`, `menu`, `notification`. Todos os componentes são nomeados com o prefixo `E` (`EButton`, `EViewButton`, `EEditButton`, `EDeleteButton`, `EIcon`, `EForm`, `EHeader`, `ESubHeader`, `EModal`, `EModalContainer`, `EToast`, `ECard`, `EDivider`, `ELayout`, `ERow`, `ECol`, `ETable`, `EFilter`, `ELegenda`, `ETableEmpty`, `EStatus`, `ESidebarMenu`, `EContextSwitcher`, `EInputDocument`, `EAddress`, `EStatusBadge`, `EBooleanSelect`, `EStepper`, `ESkeleton`, `ELayoutAuthenticated`, `ELayoutPublic`, `ELayoutBlank`, `ETooltip`, `EActionMenu`, `EFileInput`, `EUploadImage`, `EProgress`, `EAccordion`, `EAccordionItem`, `EKanban`, `EFloating`, `EDescriptionList`, `ETabs`, `EChart`, `EHeatmap`, `EStatStrip`, `ECalendar`, `EInputTime`, `EAvatar`, `EQrCode`, `EReportBuilder`, `EReportResult`, `EReportPrint`, `EReportFilterValue`, `EReportCondition`, `EDashboardGrid`).

**Documentação de props e Storybook:** cada prop em `defineProps` (e o `defineEmits`) leva um comentário JSDoc explicando seu propósito — isso vira tooltip no IDE de quem consome a lib e também alimenta a extração automática de `argTypes`/descrições do Storybook (`vue-docgen-api`, usado pelo framework `@storybook/vue3-vite`), então documentar bem a prop ali é o único lugar que precisa ser mantido. `EButton.vue` é a referência desse padrão — inclusive com um bloco de JSDoc no topo do `<script setup>` com `@example`s de uso. Todo componente novo deve ganhar um arquivo `<Nome>.stories.js` ao lado do `.vue` (ver `EButton.stories.js` e `EIcon.stories.js`), com pelo menos uma story `Playground` (todas as props controláveis) — é isso que aparece em `npm run storybook` como página de verificação do componente.

## Onde está cada detalhe

A documentação de cada parte fica num `CLAUDE.md` na própria pasta. **Antes de usar ou mudar um componente, leia o arquivo da pasta dele** (também vale para quem consome a lib) e mantenha-o atualizado. Referências a "ver seção X" podem apontar para um desses arquivos.

| Arquivo (em `src/`) | Cobre |
|---|---|
| `components/form/CLAUDE.md` | inputs, `EForm`/`useForm`, `useFormDisabled`, `validate(fields)`, `EStepper`, `EFileInput`, `EUploadImage`, `EAddress` |
| `components/data/CLAUDE.md` | `ETable`/`useTable` e filtros, `EStatus`/`EStatusBadge`, `EKanban`, `EDescriptionList`, `EAttachments`, `ETimeline`, `EChart`, `EHeatmap`, `ECalendar`, `EReportBuilder`/`EReportResult`/`EReportPrint`/`EReportCondition`/`EReportFilterValue`, `EDashboardGrid` |
| `components/overlay/CLAUDE.md` | `EModal`, `EToast`, `ETooltip`, `EActionMenu`, `EFloating` |
| `components/panel/CLAUDE.md` | `EHeader`, `ECard`, `ETabs`, `EStatCard`, `EStatStrip`, `ECallout`, `ESkeleton`, `EProgress`, `EAccordion`, `EAvatar` |
| `components/layout/CLAUDE.md` | `ELayout` e variantes, `ERow`/`ECol`, breakpoints |
| `components/menu/CLAUDE.md` | `ESidebarMenu`, `EContextSwitcher` |
| `components/button/CLAUDE.md` | `EButton` como link, botões de linha |
| `components/notification/CLAUDE.md` | sino, `useNotifications` |
| `services/CLAUDE.md` | `ApiService`/`CrudService`, `AuthService`, interceptor, telas de auth |
| `router/CLAUDE.md` | guards, `createCrudRoute`, rotas fixas, `reportRoutes` e as telas de relatórios |
| `composables/CLAUDE.md` | `useForm` (visão geral), `useAppInfo`, `useEventStream`, `usePermission` |
| `utils/CLAUDE.md` | extensões do yup (`document`, `requiredIf`, `password`, `unique`) |
| `styles/CLAUDE.md` | design tokens, tema, ícones |

## Regras que valem pra qualquer componente

- Não depender de UI de terceiros. Exceções já aceitas: Chart.js (`EChart`), FullCalendar (`ECalendar`), `vue-draggable-plus` (`EKanban`) e `vue-advanced-cropper` (`EUploadImage`). `qrcode-generator` (sem UI nem dependências) só calcula o QR code do segundo fator, desenhado pela lib.
- Cores só pelos tokens `--e-color-*` (nunca `--e-primitive-*`), conferidas nos temas claro e escuro.
- Input novo desabilita junto com o form (`useFormDisabled()`).
- O que precisa sair da própria caixa usa Teleport pro `<body>`: `position: sticky`/`fixed` cria stacking context, e `overflow` diferente de `visible` num eixo recorta nos dois.

## Verificação

**Testes (`tests/*.test.js`, configuração em `test` no `vite.config.js`):** cobrem permissão e produtos, guarda de rota, renovação do token (inclusive duas abas) e falha na exclusão. Não há teste de ponta a ponta no navegador.

- Importe `../src/Core` antes de outros módulos de `src/`: há um ciclo de imports entre o `Core` e os services, e a ordem do `src/index.js` é a que funciona.
- A rede é substituída pelo `tests/support/fakeBackend.js` (adapter do axios, então os interceptors de verdade rodam); chame `createFakeBackend()` antes de criar os services.
- Uma "aba" é uma instância própria de `AuthService` sobre o mesmo `localStorage`; `navigator.locks` e `location` são trocados com `vi.stubGlobal`.
- Defeito conhecido fica como `it.skip`, com o motivo num comentário, até ser corrigido.

**Storybook (`.storybook/`, `<Componente>.stories.js` ao lado de cada `.vue`):** usado como página de verificação visual dos componentes — mostra cada prop com controles interativos (`argTypes`), gerados a partir do `defineProps`/JSDoc de cada componente. `.storybook/preview.js` importa os design tokens (`src/styles/tokens.scss`) e a fonte de ícones completa (`material-symbols/outlined.css`, sem a restrição de tamanho do build da lib, já que aqui não afeta o pacote publicado) para as stories renderizarem com a aparência real da biblioteca, e expõe um seletor de tema (claro/escuro/sistema) na toolbar que chama `useTheme().setTheme(...)` de verdade. Também instala um `vue-router` mínimo (`createMemoryHistory`, sem rotas reais) via `setup((app) => app.use(router))` do `@storybook/vue3-vite` — necessário porque `EForm` e `EHeader` chamam `useRouter()` e quebrariam sem um router instalado no app. Ao criar um componente novo, crie o `.stories.js` correspondente no mesmo padrão de `EButton.stories.js`.

**Playground de desenvolvimento (`index.html`, `src/main.js`, `src/App.vue`, `src/components/HelloWorld.vue`):** o scaffold padrão do Vite para Vue, usado apenas via `npm run dev` para testar componentes manualmente durante o desenvolvimento. Não faz parte do build da biblioteca (a entrada do `vite.config.js` é `src/index.js`, não `src/main.js`) e não deve ser tratado como código voltado ao consumidor final. Ele não chama `Core.init` nem importa os design tokens — para testar um componente visualmente hoje é preciso importar `src/styles/index.scss` manualmente no playground.
