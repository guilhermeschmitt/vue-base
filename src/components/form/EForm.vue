<script setup>
import { computed, useAttrs } from "vue";
import { useRouter } from "vue-router";

const emit = defineEmits(["submit", "cancel"]);

const props = defineProps({
  transparent: Boolean,
  hideTitle: Boolean,
  formTitle: String,
  hideFotter: Boolean,
  saveButtonLabel: {
    type: String,
    default: "Salvar",
  },
  loading: Boolean,
  state: String,
  header: Object,
});

const VIEW_STATE = "VIEW";

const attrs = useAttrs();
const router = useRouter();
const crudStore = useCrudStore();

const isView = computed(() => props.state === VIEW_STATE);

const cancelButtonLabel = computed(() => (isView.value ? "Sair" : "Cancelar"));

const showConfirmButton = computed(() => !isView.value);

function handleCancel() {
  if (typeof attrs.onCancel === "Function") {
    emit("cancel");
    return;
  }

  router.back();
}
</script>

<template>
  <section class="form">
    <EHeader
      v-if="header"
      :title="header.title"
      :sub-title="header.subTitle"
      :create-route="header.createRoute"
      :button-label="header.buttonLabel"
      :with-back-link="header.withBackLink"
      :create-permission="header.createPermission"
      :section="header.section"
      :params="header.params"
      :go-back="header.goBack"
    />

    <ECard
      v-focusNextOnEnter
      v-focusFirstOnLoad
      :loading="loading"
      :transparent="transparent"
    >
      <ESubHeader v-if="!hideTitle" :title="formTitle" />

      <slot />

      <EDivider v-if="!hideFotter && !$slots['footer']" />

      <template v-if="!hideFotter" #footer>
        <div v-if="$slots['footer']">
          <slot name="footer" />
        </div>

        <div v-else class="form-footer">
          <EButton
            id="btn_form_cancel"
            :label="cancelButtonLabel"
            type="secondary"
            outlined
            @click="handleCancel"
          />
          <EButton 
            v-if="showConfirmButton"
            id="btn_form_confirm"
            :label="saveButtonLabel"
            :disabled="crudStore.getDisabledForm === true"
            @click="emit('submit')"
          />
        </div>
      </template>
    </ECard>
  </section>
</template>

<style lang="scss"></style>
