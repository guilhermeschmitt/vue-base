import { computed, ref } from "vue";

const STORAGE_KEY = "e-theme";
const THEMES = ["light", "dark", "system"];

function applyTheme(value) {
  if (typeof document === "undefined") return;

  if (value === "system") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", value);
  }
}

function getStoredTheme() {
  if (typeof window === "undefined") return "system";

  const stored = window.localStorage.getItem(STORAGE_KEY);
  return THEMES.includes(stored) ? stored : "system";
}

function getSystemTheme() {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const theme = ref(getStoredTheme());
applyTheme(theme.value);

// Reflete a preferência de SO em tempo real (não só na primeira leitura) —
// necessário pra qualquer UI que precise saber a aparência *resolvida*
// (claro/escuro de fato na tela) mesmo quando `theme.value` é "system".
const systemPrefersDark = ref(getSystemTheme() === "dark");

if (typeof window !== "undefined") {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (event) => {
      systemPrefersDark.value = event.matches;
    });
}

const resolvedTheme = computed(() => (theme.value === "system" ? (systemPrefersDark.value ? "dark" : "light") : theme.value));

function setTheme(value) {
  if (!THEMES.includes(value)) return;

  theme.value = value;
  applyTheme(value);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, value);
  }
}

function toggleTheme() {
  const active = theme.value === "system" ? getSystemTheme() : theme.value;
  setTheme(active === "dark" ? "light" : "dark");
}

export function useTheme() {
  return {
    theme,
    resolvedTheme,
    setTheme,
    toggleTheme,
  };
}
