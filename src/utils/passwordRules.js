// Regras de senha forte da lib — a mesma lista alimenta o `yup.string().password()` (yupExtensions.js) e o
// indicador de força do `EInputPassword` (`strength`), então o que a tela mostra é exatamente o que a validação
// exige.
export const PASSWORD_REQUIREMENTS = [
  { key: "length", label: "At least 8 characters long", test: (value) => value.length >= 8 },
  { key: "uppercase", label: "Contains uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { key: "lowercase", label: "Contains lowercase letter", test: (value) => /[a-z]/.test(value) },
  { key: "number", label: "Contains number", test: (value) => /[0-9]/.test(value) },
  { key: "special", label: "Contains special character (!@#$...)", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

/** Atende todas as regras. */
export function isStrongPassword(value) {
  return PASSWORD_REQUIREMENTS.every((requirement) => requirement.test(value || ""));
}

/**
 * Força da senha: cada regra com `met`, quantas foram atendidas, o rótulo ("Too weak" até 1, "Weak" até 3,
 * "Good" com 4, "Strong" com todas) e o tom (`danger` abaixo de 4, `success` a partir dele).
 */
export function passwordStrength(value) {
  const text = value || "";
  const requirements = PASSWORD_REQUIREMENTS.map(({ key, label, test }) => ({ key, label, met: test(text) }));
  const met = requirements.filter((requirement) => requirement.met).length;
  let label = "Strong";
  if (met <= 1) label = "Too weak";
  else if (met <= 3) label = "Weak";
  else if (met < requirements.length) label = "Good";
  return { requirements, met, total: requirements.length, label, tone: met >= 4 ? "success" : "danger" };
}
