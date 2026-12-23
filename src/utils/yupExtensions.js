// Registra métodos customizados no `yup` da lib — importado como efeito
// colateral por `src/index.js`, então basta importar qualquer coisa de
// `@guilherme/vue-base` pra esses métodos já estarem disponíveis em
// qualquer schema (`yup.object({ cpfCnpj: yup.string().document().required() })`).
//
// Não criamos um `.email()` customizado: o yup já tem um nativo
// (`yup.string().email()`), não tem por que reinventar.
//
// Também não existe um `.requiredIf()` nativo do yup — o equivalente nativo
// é `.when()` (mais verboso, mas mais poderoso: troca o schema inteiro, não
// só liga/desliga obrigatoriedade). Criamos `.requiredIf()` como açúcar pra
// caso mais comum (só precisa condicionar se o campo é obrigatório ou não).
import * as yup from 'yup';
import { isValidDocument } from './documentValidator';
import { isStrongPassword } from './passwordRules';
import { HEX_COLOR } from './color';

yup.addMethod(yup.string, 'document', function document(message = 'CPF ou CNPJ inválido.') {
  return this.test('document', message, (value) => {
    if (!value) return true; // deixa o .required() cuidar de campo vazio
    return isValidDocument(value);
  });
});

// Regras em `passwordRules.js`, compartilhadas com o indicador de força do `EInputPassword` (`strength`).
yup.addMethod(
  yup.string,
  'password',
  function password(
    message = 'A senha deve ter pelo menos 8 caracteres, incluindo uma letra maiúscula, uma minúscula, um número e um caractere especial.',
  ) {
    return this.test('password', message, (value) => {
      if (!value) return true; // deixa o .required() cuidar de campo vazio
      return isStrongPassword(value);
    });
  },
);

// Cor `#RRGGBB`, o formato que o `EInputColor` grava (`HEX_COLOR` em `color.js`).
yup.addMethod(yup.string, 'hexColor', function hexColor(message = 'Cor inválida — use o formato #RRGGBB.') {
  return this.test('hexColor', message, (value) => {
    if (!value) return true; // deixa o .required() cuidar de campo vazio
    return HEX_COLOR.test(value);
  });
});

// Registrado em `yup.Schema` (a base de verdade de todos os tipos), não em
// `yup.mixed` — no yup, `StringSchema`/`NumberSchema`/`BooleanSchema`/...
// são classes irmãs de `MixedSchema`, nenhuma estende a outra, então
// `addMethod(yup.mixed, ...)` só ficaria disponível em `yup.mixed()` mesmo,
// não em `yup.string()`/`yup.number()`/etc. `yup.Schema` é o único ponto em
// comum de todas elas, e é nele que precisa registrar pra funcionar em
// qualquer tipo de campo (o requisito aqui é só "tem valor ou não", igual o
// `.required()` nativo, que também funciona em qualquer tipo).
yup.addMethod(yup.Schema, 'requiredIf', function requiredIf(condition, message = 'Campo obrigatório.') {
  return this.test('requiredIf', message, function (value) {
    // `condition` pode ser um boolean fixo ou uma função `(campoPai, contexto) => boolean`:
    // - `campoPai` (`this.parent`) são os outros campos do mesmo objeto (ex.: pra exigir um
    //   campo só se outro campo do formulário tiver um certo valor);
    // - `contexto` (`this.options.context`) é o que foi passado em `validate(dados, { context })`
    //   — no `useForm`/`useValidation` da lib, isso é o `validationContext` (ver `form.js`),
    //   então dá pra condicionar por algo que não faz parte do `form` em si, tipo o `state`
    //   (INSERT/EDIT/VIEW) do `useForm`.
    const isRequired =
      typeof condition === 'function' ? condition(this.parent, this.options.context) : Boolean(condition);

    if (!isRequired) return true;

    if (value === undefined || value === null || value === '') return false;

    // Array (ex.: `yup.array().requiredIf(...)`) só conta como "preenchido" com pelo menos um item.
    if (Array.isArray(value)) return value.length > 0;

    return true;
  });
});

// `.unique({ service, field?, scope?, message?, delay? })` — o valor não pode existir em outro registro
// do recurso (`GET <resource>/unique` do java-base, via `service.checkUnique`):
// - `service`: o CrudService do recurso;
// - `field`: atributo verificado no backend (padrão: o nome do próprio campo no form);
// - `scope`: `(campoPai, contexto) => ({ ... })` com os outros atributos da chave (ex.: documento único
//   por tipo de serviço → `(form) => ({ typeService: form.typeService })`). Escopo incompleto (algum
//   valor vazio) não consulta — ainda não dá pra saber;
// - na edição, o `id` do form (`this.parent.id`) exclui o próprio registro.
// Depois da primeira tentativa de salvar, o `useValidation` revalida o form inteiro a cada alteração —
// então cada combinação valor+escopo é consultada uma vez só (cache de 30s) e uma sequência de teclas
// espera `delay` ms (só a última consulta vai pra API). Erro de rede não bloqueia: o save valida de novo.
const UNIQUE_CACHE_MS = 30000;

yup.addMethod(
  yup.Schema,
  'unique',
  function unique({ service, field, scope, message = 'Valor já cadastrado.', delay = 400 } = {}) {
    const cache = new Map();
    let latestCall = 0;

    return this.test('unique', message, async function (value) {
      if (value === undefined || value === null || value === '') return true;

      const scopeValues = typeof scope === 'function' ? scope(this.parent, this.options.context) : scope || {};
      if (Object.values(scopeValues).some((item) => item === undefined || item === null || item === '')) return true;

      const params = { field: field ?? this.path, value, scope: scopeValues, id: this.parent?.id ?? null };
      const key = JSON.stringify(params);
      const cached = cache.get(key);
      if (cached && Date.now() - cached.at < UNIQUE_CACHE_MS) return cached.unique;

      const call = ++latestCall;
      await new Promise((resolve) => setTimeout(resolve, delay));
      // Uma consulta mais nova já saiu: esta validação ficou velha, quem decide é a nova.
      if (call !== latestCall) return true;

      try {
        const isUnique = await service.checkUnique(params);
        cache.set(key, { unique: isUnique, at: Date.now() });
        return isUnique;
      } catch {
        return true;
      }
    });
  },
);
