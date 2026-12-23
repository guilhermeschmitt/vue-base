<script setup>
import { computed, ref } from 'vue';
import ERow from '../layout/ERow.vue';
import ECol from '../layout/ECol.vue';
import EInputText from './EInputText.vue';
import EInputMask from './EInputMask.vue';
import EToggleSwitch from './EToggleSwitch.vue';
import { useToast } from '../../composables/toast';

defineOptions({ inheritAttrs: false });

// Fallback pra preencher `state` (nome por extenso) a partir da `uf` — o
// ViaCEP já devolve o nome do estado direto (campo `estado`), então essa
// tabela só entra em ação se por algum motivo esse campo não vier.
const STATE_NAMES = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

/**
 * EAddress — bloco de campos de endereço (CEP, logradouro, número,
 * complemento, bairro, cidade, estado, UF, endereço principal). Ao sair do
 * campo de CEP (`blur`) com os 8 dígitos preenchidos, busca o endereço na
 * API pública do ViaCEP (https://viacep.com.br/) e preenche o resto dos
 * campos sozinho — enquanto espera a resposta, os campos preenchidos pela
 * busca mostram um spinner (`loading` do `EInputWrapper`, ver
 * `EInputWrapper.vue`) e ficam desabilitados.
 *
 * `v-model` é um objeto único com todos os campos — não tem um v-model por
 * campo — com as mesmas chaves do DTO de endereço da API:
 * `{ zipCode, street, number, complement, neighborhood, city, stateCode, state, mainAddress }`.
 * `number` não estava na lista de atributos passada, mas está no print de
 * referência (e um endereço sem número não é muito útil) — adicionado como
 * campo próprio; se o back-end não tiver essa coluna separada, avise que dá
 * pra tirar ou mesclar em `complement`.
 *
 * Por padrão (`lockAutoFilledFields: true`), `city`/`state`/`stateCode` só
 * podem vir do ViaCEP — ficam sempre desabilitados pra edição manual (evita
 * uma cidade/UF inconsistente com o CEP informado). Com
 * `lockAutoFilledFields: false`, viram campos de texto normais, editáveis.
 *
 * Erros de validação (ex.: vindos de `yup`/`useForm`) são passados via
 * `errors`, um objeto com a mesma chave de cada campo — igual ao padrão
 * `:error="errors?.campo"` do resto da lib, só que num objeto só pra tudo
 * de uma vez: `{ zipCode: '...', street: '...' }`.
 *
 * **Atenção**: se a validação de `address` for um `yup.object({...})`
 * aninhado dentro do schema principal (ex.: `address: yup.object({ zipCode:
 * yup.string().required() })`), o `errors` que o `useValidation`/`useForm`
 * devolve NÃO fica aninhado (`errors.address.zipCode`) — o yup relata isso
 * como uma chave só, com ponto (`errors['address.zipCode']`). `errors?.address`
 * sozinho não existe, vem `undefined`, e nenhum erro aparece no componente.
 * Use `scopeErrors(errors, 'address')` (exportado por `@guilherme/vue-base`,
 * `src/composables/validation.js`) pra recortar essas chaves com prefixo em
 * `{ zipCode: '...', street: '...' }` antes de passar pro `errors`.
 *
 * @example
 * <EAddress v-model="form.address" :errors="scopeErrors(errors, 'address')" />
 */
const props = defineProps({
  /** Prefixo usado pra gerar o `id` de cada campo interno (ex.: `"address"` vira `address-zip-code`). */
  id: {
    type: String,
    default: 'address',
  },

  /** Desabilita o grupo inteiro (além do que já fica travado por `lockAutoFilledFields`). */
  disabled: {
    type: Boolean,
    default: false,
  },

  /** Mensagens de erro por campo — mesmas chaves do `v-model` (ex.: `{ zipCode: 'CEP inválido' }`). */
  errors: {
    type: Object,
    default: () => ({}),
  },

  /** Enquanto `true` (padrão), `city`/`state`/`stateCode` só podem ser preenchidos pela busca do CEP — ficam sempre desabilitados pra digitação manual. */
  lockAutoFilledFields: {
    type: Boolean,
    default: true,
  },
});

const model = defineModel({
  type: Object,
  default: () => ({
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    stateCode: '',
    state: '',
    mainAddress: false,
  }),
});

const toast = useToast();
const loadingAddress = ref(false);

function fieldId(name) {
  return `${props.id}-${name}`;
}

function fieldModel(field) {
  return computed({
    get: () => model.value[field],
    set: (value) => {
      model.value = { ...model.value, [field]: value };
    },
  });
}

const zipCode = fieldModel('zipCode');
const street = fieldModel('street');
const number = fieldModel('number');
const complement = fieldModel('complement');
const neighborhood = fieldModel('neighborhood');
const city = fieldModel('city');
const stateCode = fieldModel('stateCode');
const state = fieldModel('state');
const mainAddress = fieldModel('mainAddress');

async function handleZipCodeBlur() {
  const digits = (zipCode.value || '').replace(/\D/g, '');
  if (digits.length !== 8) return;

  loadingAddress.value = true;

  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    const data = await response.json();

    if (!response.ok || data.erro) {
      toast.error('CEP não encontrado.');
      return;
    }

    model.value = {
      ...model.value,
      street: data.logradouro || '',
      complement: data.complemento || '',
      neighborhood: data.bairro || '',
      city: data.localidade || '',
      stateCode: data.uf || '',
      state: data.estado || STATE_NAMES[data.uf] || '',
    };
  } catch (error) {
    toast.error('Não foi possível buscar o CEP. Tente novamente.');
  } finally {
    loadingAddress.value = false;
  }
}
</script>

<template>
  <div class="e-address" v-bind="$attrs">
    <ERow gap="4">
      <ECol :cols="{ base: 16, md: 4 }">
        <EInputMask
          :id="fieldId('zip-code')"
          v-model="zipCode"
          mask="99999-999"
          label="Zip code"
          placeholder="99999-999"
          inputmode="numeric"
          required
          :error="errors?.zipCode"
          :disabled="disabled || loadingAddress"
          @blur="handleZipCodeBlur"
        />
      </ECol>
      <ECol :cols="{ base: 16, md: 12 }">
        <EInputText
          :id="fieldId('street')"
          v-model="street"
          label="Street"
          maxlength="255"
          required
          :error="errors?.street"
          :disabled="disabled"
          :loading="loadingAddress"
        />
      </ECol>

      <ECol :cols="{ base: 16, md: 3 }">
        <EInputText
          :id="fieldId('number')"
          v-model="number"
          label="Number"
          maxlength="20"
          required
          :error="errors?.number"
          :disabled="disabled"
        />
      </ECol>
      <ECol :cols="{ base: 16, md: 5 }">
        <EInputText
          :id="fieldId('complement')"
          v-model="complement"
          label="Complement"
          maxlength="255"
          :error="errors?.complement"
          :disabled="disabled"
          :loading="loadingAddress"
        />
      </ECol>
      <ECol :cols="{ base: 16, md: 4 }">
        <EInputText
          :id="fieldId('neighborhood')"
          v-model="neighborhood"
          label="Neighborhood"
          maxlength="255"
          required
          :error="errors?.neighborhood"
          :disabled="disabled"
          :loading="loadingAddress"
        />
      </ECol>
      <ECol :cols="{ base: 16, md: 4 }">
        <EInputText
          :id="fieldId('city')"
          v-model="city"
          label="City"
          maxlength="255"
          required
          :error="errors?.city"
          :disabled="disabled || lockAutoFilledFields"
          :loading="loadingAddress"
        />
      </ECol>

      <ECol :cols="{ base: 16, md: 12 }">
        <EInputText
          :id="fieldId('state')"
          v-model="state"
          label="State"
          maxlength="255"
          required
          :error="errors?.state"
          :disabled="disabled || lockAutoFilledFields"
          :loading="loadingAddress"
        />
      </ECol>
      <ECol :cols="{ base: 16, md: 4 }">
        <EInputText
          :id="fieldId('state-code')"
          v-model="stateCode"
          label="State code"
          maxlength="2"
          required
          :error="errors?.stateCode"
          :disabled="disabled || lockAutoFilledFields"
          :loading="loadingAddress"
        />
      </ECol>

      <ECol>
        <EToggleSwitch :id="fieldId('main-address')" v-model="mainAddress" label="Main address" :disabled="disabled" />
      </ECol>
    </ERow>
  </div>
</template>
