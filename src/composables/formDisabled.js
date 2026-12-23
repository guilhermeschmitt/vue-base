import { inject, provide, ref } from 'vue';

// Chave de injeção privada do módulo (Symbol, não string) — evita colisão
// acidental com outro `provide`/`inject` que por engano use a mesma chave
// literal em algum lugar da app hospedeira.
const FORM_DISABLED_KEY = Symbol('formDisabled');

/**
 * Usado internamente pelo `EForm` — disponibiliza pra qualquer descendente
 * (via `useFormDisabled()`) se o formulário mais próximo está em modo
 * somente-leitura (`state === "VIEW"`). `source` é um `ref`/`computed`
 * booleano, repassado como está (a reatividade é do chamador).
 */
export function provideFormDisabled(source) {
  provide(FORM_DISABLED_KEY, source);
}

/**
 * useFormDisabled — lê o `formDisabled` provido pelo `EForm` ancestral mais
 * próximo (`state === "VIEW"`). Fora de um `EForm` (ou se `state` não for
 * `"VIEW"`), sempre `false` — é seguro chamar de qualquer componente, com
 * ou sem `EForm` por perto.
 *
 * Cada input concreto (`EInputText`, `ESelect`, `ECheckbox`, ...) combina
 * isso com sua própria prop `disabled`: `props.disabled || useFormDisabled().value`
 * — assim o campo desabilita sozinho em modo de visualização, sem precisar
 * de `:disabled="state === 'VIEW'"` manual em cada campo de cada view, e
 * sem perder a possibilidade de desabilitar um campo específico por regra
 * de negócio (a prop `disabled` de cada campo continua funcionando igual).
 *
 * Não é um estado global (ao contrário de `useTheme`/`useModal`/`useToast`):
 * é escopado à árvore de componentes abaixo do `EForm` que fez o
 * `provide`, via `provide`/`inject` do Vue — dois `EForm`s na tela ao
 * mesmo tempo (ex.: um modal com formulário próprio dentro de uma página
 * que já tem outro formulário) não interferem um no outro.
 *
 * @example
 * const isDisabled = computed(() => props.disabled || useFormDisabled().value);
 */
export function useFormDisabled() {
  return inject(FORM_DISABLED_KEY, ref(false));
}
