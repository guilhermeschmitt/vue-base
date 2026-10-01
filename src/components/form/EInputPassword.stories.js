import { computed } from 'vue';
import EInputPassword from './EInputPassword.vue';
import EIcon from '../icon/EIcon.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EInputPassword> } */
export default {
  title: 'Components/Form/EInputPassword',
  component: EInputPassword,
  tags: ['autodocs'],
  argTypes: {
    id: { control: 'text' },
    label: { control: 'text' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    help: { control: 'text' },
    disabled: { control: 'boolean' },
    showToggle: { control: 'boolean' },
    strength: { control: 'boolean' },
    modelValue: { control: 'text' },
    show: { control: 'boolean' },
  },
  args: {
    id: 'password',
    label: 'Senha',
    required: false,
    error: '',
    help: '',
    disabled: false,
    showToggle: true,
    strength: false,
    modelValue: '',
    show: false,
  },
  render: (args) => ({
    components: { EInputPassword },
    setup: () => ({ args }),
    template: `
      <EInputPassword
        v-bind="args"
        style="max-width: 320px;"
        @update:modelValue="args.modelValue = $event"
        @update:show="args.show = $event"
      />
    `,
  }),
};

export const Playground = {};

/** Slot `#extra` com uma lista simples de requisitos (a lógica de força/validação é responsabilidade de quem usa, o componente só cede o espaço). */
export const WithRequirementsSlot = {
  render: (args) => ({
    components: { EInputPassword },
    setup: () => ({ args }),
    template: `
      <EInputPassword
        v-bind="args"
        style="max-width: 320px;"
        @update:modelValue="args.modelValue = $event"
        @update:show="args.show = $event"
      >
        <template #extra>
          <ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--e-color-text-secondary);">
            <li>✓ At least 12 characters</li>
            <li>✓ Contains uppercase letter</li>
            <li>✓ Contains lowercase letter</li>
            <li>✓ Contains number</li>
            <li>✓ Contains special character</li>
          </ul>
        </template>
      </EInputPassword>
    `,
  }),
};

/**
 * Slot `#popover` — conteúdo livre num popover flutuante que abre sozinho
 * ao focar o campo e fecha ao sair do componente inteiro (clique fora ou
 * Tab). Clique no campo abaixo pra ver — o "requisito" reage ao que for
 * digitado, mas isso é tudo montado aqui na story, o componente só cede o
 * popover (posição, abrir/fechar, seta), o conteúdo é inteiramente livre.
 */
export const WithPopoverSlot = {
  render: (args) => ({
    components: { EInputPassword, EIcon },
    setup: () => {
      const requirements = computed(() => {
        const value = args.modelValue || '';
        return [
          { label: 'At least 12 characters long', met: value.length >= 12 },
          { label: 'Contains uppercase letter', met: /[A-Z]/.test(value) },
          { label: 'Contains lowercase letter', met: /[a-z]/.test(value) },
          { label: 'Contains number', met: /[0-9]/.test(value) },
          { label: 'Contains special character (!@#$...)', met: /[^A-Za-z0-9]/.test(value) },
        ];
      });
      const metCount = computed(() => requirements.value.filter((req) => req.met).length);
      const strengthLabel = computed(() => {
        if (metCount.value <= 1) return 'Too Weak';
        if (metCount.value <= 3) return 'Weak';
        if (metCount.value === 4) return 'Good';
        return 'Strong';
      });
      const strengthColor = computed(() => (metCount.value >= 4 ? 'var(--e-color-success)' : 'var(--e-color-danger)'));

      return { args, requirements, metCount, strengthLabel, strengthColor };
    },
    template: `
      <EInputPassword
        v-bind="args"
        style="max-width: 340px;"
        @update:modelValue="args.modelValue = $event"
        @update:show="args.show = $event"
      >
        <template #popover>
          <div style="display: flex; flex-direction: column; gap: 12px; min-width: 260px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; font-weight: var(--e-font-weight-semibold);">
                <EIcon icon="shield" size="small" />
                Password Strength
              </div>
              <span
                style="font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px;"
                :style="{ background: strengthColor + '22', color: strengthColor }"
              >{{ strengthLabel }}</span>
            </div>

            <div style="height: 4px; border-radius: 999px; background: var(--e-color-surface-hover); overflow: hidden;">
              <div :style="{ width: (metCount / requirements.length * 100) + '%', height: '100%', background: strengthColor }" />
            </div>

            <ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px;">
              <li
                v-for="req in requirements"
                :key="req.label"
                :style="{ display: 'flex', alignItems: 'center', gap: '8px', color: req.met ? 'var(--e-color-text)' : 'var(--e-color-text-secondary)' }"
              >
                <EIcon :icon="req.met ? 'check' : 'close'" size="small" :style="{ color: req.met ? 'var(--e-color-success)' : 'var(--e-color-danger)' }" />
                {{ req.label }}
              </li>
            </ul>
          </div>
        </template>
      </EInputPassword>
    `,
  }),
  args: { modelValue: 'ab12' },
};

/**
 * `strength` — o card de força pronto da lib no popover (abre ao focar): as mesmas regras do
 * `yup.string().password()` (`utils/passwordRules.js`), então o que aparece é o que a validação exige.
 */
export const WithStrength = {
  args: { strength: true, label: 'Password', modelValue: 'abc12' },
};

export const WithoutToggle = {
  args: { showToggle: false },
};

export const WithError = {
  args: { error: 'A senha precisa ter pelo menos 12 caracteres.' },
};

export const Disabled = {
  args: { disabled: true },
};
