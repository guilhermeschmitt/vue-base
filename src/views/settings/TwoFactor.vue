<script setup>
import { computed, onMounted, ref } from 'vue';
import Core from '../../Core';
import { useToast } from '../../composables/toast';
import { saveFile } from '../../utils/fileHelper';
import ECard from '../../components/panel/ECard.vue';
import ECallout from '../../components/panel/ECallout.vue';
import EEmptyState from '../../components/panel/EEmptyState.vue';
import EButton from '../../components/button/EButton.vue';
import EInputText from '../../components/form/EInputText.vue';
import EInputPassword from '../../components/form/EInputPassword.vue';
import EQrCode from '../../components/misc/EQrCode.vue';

/**
 * TwoFactor — aba "Security" da área da conta: ligar o segundo fator (QR code, chave em texto, a senha e um
 * código de confirmação), guardar os códigos de recuperação (mostrados uma vez só), gerar novos e desligar.
 */
const toast = useToast();

const status = ref(null);
const loading = ref(true);
const failed = ref(false);
const busy = ref(false);
const error = ref('');

// Só um por vez: o cadastro em andamento, os códigos recém-gerados ou a confirmação de uma ação (`action`).
const setup = ref(null);
const codes = ref(null);
const action = ref(null);
const password = ref('');
const code = ref('');

const left = computed(() => status.value?.recoveryCodesLeft ?? 0);

async function load() {
  failed.value = false;
  try {
    status.value = await Core.auth.getTwoFactor();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

function reset() {
  setup.value = null;
  codes.value = null;
  action.value = null;
  password.value = '';
  code.value = '';
  error.value = '';
}

// O código do app costuma ser mostrado como "123 456".
const typedCode = () => code.value.replace(/\s/g, '');

async function run(request, invalidMessage) {
  busy.value = true;
  error.value = '';
  try {
    await request();
  } catch (failure) {
    if (failure.response?.status === 429) error.value = 'Too many attempts. Wait a few minutes and try again.';
    else if (failure.response?.status === 400) error.value = invalidMessage;
    else error.value = 'Something went wrong. Try again.';
  } finally {
    busy.value = false;
  }
}

function start() {
  reset();
  run(async () => {
    setup.value = await Core.auth.setupTwoFactor();
  }, 'Could not start the setup. Reload the page.');
}

function enable() {
  if (!password.value || !typedCode()) return;
  run(async () => {
    const { recoveryCodes } = await Core.auth.enableTwoFactor(password.value, typedCode());
    reset();
    codes.value = recoveryCodes;
  }, 'Wrong password or code. Use the current code from your app.');
}

function ask(name) {
  reset();
  action.value = name;
}

function confirm() {
  if (!password.value || !typedCode()) return;
  const disabling = action.value === 'disable';
  run(async () => {
    if (disabling) {
      await Core.auth.disableTwoFactor(password.value, typedCode());
      reset();
      toast.success('Two-factor authentication turned off.');
      await load();
    } else {
      const { recoveryCodes } = await Core.auth.regenerateRecoveryCodes(password.value, typedCode());
      reset();
      codes.value = recoveryCodes;
    }
  }, 'Wrong password or code.');
}

function download() {
  saveFile(new Blob([`${codes.value.join('\n')}\n`], { type: 'text/plain' }), 'recovery-codes.txt');
}

async function done() {
  reset();
  loading.value = true;
  await load();
}

onMounted(load);
</script>

<template>
  <ECard :loading="loading">
    <EEmptyState
      v-if="failed"
      icon="cloud_off"
      title="Security settings are unavailable"
      description="Check your connection and try again."
    >
      <EButton label="Try again" type="secondary" @click="load" />
    </EEmptyState>

    <div v-else class="two-factor">
      <template v-if="codes">
        <ECallout type="warning" title="Save your recovery codes">
          They are shown only once. Each one signs you in a single time if you lose your authenticator app.
        </ECallout>
        <ul class="two-factor__codes">
          <li v-for="item in codes" :key="item">{{ item }}</li>
        </ul>
        <div class="two-factor__actions">
          <EButton label="Download" type="secondary" @click="download" />
          <EButton label="I saved my codes" @click="done" />
        </div>
      </template>

      <form v-else-if="setup" novalidate class="two-factor" @submit.prevent="enable">
        <p class="two-factor__text">
          Scan this code with your authenticator app, then type your password and the code it shows.
        </p>
        <EQrCode :text="setup.otpauthUri" label="QR code for your authenticator app" />
        <p class="two-factor__text">
          Can't scan it? Type this key in the app:
          <code class="two-factor__secret">{{ setup.secret }}</code>
        </p>
        <EInputPassword
          id="two-factor-password"
          v-model="password"
          label="Password"
          autocomplete="current-password"
          required
        />
        <EInputText
          id="two-factor-code"
          v-model="code"
          label="Authentication code"
          inputmode="numeric"
          autocomplete="one-time-code"
          required
          :error="error"
        />
        <div class="two-factor__actions">
          <EButton label="Cancel" type="secondary" ghost @click="reset" />
          <EButton native-type="submit" label="Turn on" :loading="busy" />
        </div>
      </form>

      <form v-else-if="action" novalidate class="two-factor" @submit.prevent="confirm">
        <p class="two-factor__text">
          {{
            action === 'disable'
              ? 'Confirm with your password and a code to turn two-factor authentication off.'
              : 'Confirm with your password and a code. The old recovery codes stop working.'
          }}
        </p>
        <EInputPassword
          id="two-factor-password"
          v-model="password"
          label="Password"
          autocomplete="current-password"
          required
        />
        <EInputText
          id="two-factor-code"
          v-model="code"
          label="Authentication or recovery code"
          autocomplete="one-time-code"
          required
          :error="error"
        />
        <div class="two-factor__actions">
          <EButton label="Cancel" type="secondary" ghost @click="reset" />
          <EButton
            native-type="submit"
            :label="action === 'disable' ? 'Turn off' : 'Generate codes'"
            :type="action === 'disable' ? 'danger' : 'primary'"
            :loading="busy"
          />
        </div>
      </form>

      <template v-else-if="status?.enabled">
        <p class="two-factor__text">
          Two-factor authentication <strong>is on</strong>. {{ left }} recovery
          {{ left === 1 ? 'code' : 'codes' }} left.
        </p>
        <div class="two-factor__actions">
          <EButton label="New recovery codes" type="secondary" @click="ask('codes')" />
          <EButton label="Turn off" type="danger" @click="ask('disable')" />
        </div>
      </template>

      <template v-else>
        <p class="two-factor__text">
          Two-factor authentication <strong>is off</strong>. Turn it on to ask for a code from your phone when you sign
          in.
        </p>
        <p v-if="error" class="two-factor__error" role="alert">{{ error }}</p>
        <div class="two-factor__actions">
          <EButton label="Set up" :loading="busy" @click="start" />
        </div>
      </template>
    </div>
  </ECard>
</template>

<style lang="scss" scoped>
.two-factor {
  display: flex;
  flex-direction: column;
  gap: var(--e-space-4);
  max-width: 28rem;
}

.two-factor__text {
  margin: 0;
  color: var(--e-color-text);
}

.two-factor__secret {
  display: block;
  margin-top: var(--e-space-2);
  font-size: var(--e-font-size-md);
  overflow-wrap: anywhere;
  user-select: all;
}

.two-factor__codes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: var(--e-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--e-color-text);
  font-family: monospace;
}

.two-factor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--e-space-3);
}

.two-factor__error {
  margin: 0;
  color: var(--e-color-danger);
}
</style>
