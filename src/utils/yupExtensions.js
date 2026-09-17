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
import * as yup from "yup";
import { isValidDocument } from "./documentValidator";

yup.addMethod(yup.string, "document", function document(message = "CPF ou CNPJ inválido.") {
  return this.test("document", message, (value) => {
    if (!value) return true; // deixa o .required() cuidar de campo vazio
    return isValidDocument(value);
  });
});

const PASSWORD_RULES = {
  minLength: 8,
  lowercase: /[a-z]/,
  uppercase: /[A-Z]/,
  number: /[0-9]/,
  special: /[^A-Za-z0-9]/,
};

yup.addMethod(
  yup.string,
  "password",
  function password(
    message = "A senha deve ter pelo menos 8 caracteres, incluindo uma letra maiúscula, uma minúscula, um número e um caractere especial."
  ) {
    return this.test("password", message, (value) => {
      if (!value) return true; // deixa o .required() cuidar de campo vazio
      return (
        value.length >= PASSWORD_RULES.minLength &&
        PASSWORD_RULES.uppercase.test(value) &&
        PASSWORD_RULES.lowercase.test(value) &&
        PASSWORD_RULES.number.test(value) &&
        PASSWORD_RULES.special.test(value)
      );
    });
  }
);

// Registrado em `yup.Schema` (a base de verdade de todos os tipos), não em
// `yup.mixed` — no yup, `StringSchema`/`NumberSchema`/`BooleanSchema`/...
// são classes irmãs de `MixedSchema`, nenhuma estende a outra, então
// `addMethod(yup.mixed, ...)` só ficaria disponível em `yup.mixed()` mesmo,
// não em `yup.string()`/`yup.number()`/etc. `yup.Schema` é o único ponto em
// comum de todas elas, e é nele que precisa registrar pra funcionar em
// qualquer tipo de campo (o requisito aqui é só "tem valor ou não", igual o
// `.required()` nativo, que também funciona em qualquer tipo).
yup.addMethod(yup.Schema, "requiredIf", function requiredIf(condition, message = "Campo obrigatório.") {
  return this.test("requiredIf", message, function (value) {
    // `condition` pode ser um boolean fixo ou uma função `(campoPai, contexto) => boolean`:
    // - `campoPai` (`this.parent`) são os outros campos do mesmo objeto (ex.: pra exigir um
    //   campo só se outro campo do formulário tiver um certo valor);
    // - `contexto` (`this.options.context`) é o que foi passado em `validate(dados, { context })`
    //   — no `useForm`/`useValidation` da lib, isso é o `validationContext` (ver `form.js`),
    //   então dá pra condicionar por algo que não faz parte do `form` em si, tipo o `state`
    //   (INSERT/EDIT/VIEW) do `useForm`.
    const isRequired = typeof condition === "function" ? condition(this.parent, this.options.context) : Boolean(condition);

    if (!isRequired) return true;

    if (value === undefined || value === null || value === "") return false;

    // Array (ex.: `yup.array().requiredIf(...)`) só conta como "preenchido" com pelo menos um item.
    if (Array.isArray(value)) return value.length > 0;

    return true;
  });
});
