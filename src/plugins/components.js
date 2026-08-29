import EButton from "../components/button/EButton.vue";
import EModal from "../components/modal/EModal.vue";

const components = {
  EButton,
  EModal,
};

export function registerComponents(app) {
  Object.entries(components).forEach(([name, component]) => {
    app.component(name, component);
  });
}
