// Usado pra decidir se um comportamento como autofocus é seguro — abrir o
// teclado virtual sozinho, sem o usuário ter tocado em nada, é uma surpresa
// ruim em touch. Checa `pointer: coarse` (o input primário é impreciso, ex.
// dedo) em vez de só a presença de touch, porque um notebook com tela touch
// mas mouse como entrada principal deve continuar se comportando como
// desktop.
export function isCoarsePointer() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false;
}
