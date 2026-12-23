import { ref } from 'vue';
import EFilter from './EFilter.vue';
import ERow from '../layout/ERow.vue';
import ECol from '../layout/ECol.vue';
import EInputText from '../form/EInputText.vue';
import ESelect from '../form/ESelect.vue';

/** @type { import('@storybook/vue3-vite').Meta<typeof EFilter> } */
export default {
  title: 'Components/Data/EFilter',
  component: EFilter,
  tags: ['autodocs'],
};

/** Moldura de filtro do `ETable`, com campos de exemplo passados pelo slot padrão. */
export const Playground = {
  render: () => ({
    components: { EFilter, ERow, ECol, EInputText, ESelect },
    setup() {
      const nome = ref('');
      const cartorio = ref(null);

      return {
        nome,
        cartorio,
        cartorios: [
          { label: 'Cartório Teste', value: 1 },
          { label: 'Cartório Fake', value: 2 },
        ],
      };
    },
    template: `
      <EFilter @search="() => {}" @clear="() => { nome = ''; cartorio = null; }">
        <ERow gap="4">
          <ECol :cols="{ base: 16, md: 8 }"><EInputText v-model="nome" label="Nome do usuário" /></ECol>
          <ECol :cols="{ base: 16, md: 8 }"><ESelect v-model="cartorio" label="Cartório" :options="cartorios" /></ECol>
        </ERow>
      </EFilter>
    `,
  }),
};
