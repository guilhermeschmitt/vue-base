import FormComponents from '../components/form';
import MiscComponents from '../components/misc';
import PanelComponents from '../components/panel';
import ButtonComponents from '../components/button';
import OverlayComponents from '../components/overlay';
import IconComponents from '../components/icon';
import LayoutComponents from '../components/layout';
import DataComponents from '../components/data';
import MenuComponents from '../components/menu';
import NotificationComponents from '../components/notification';

const components = {
  ...FormComponents,
  ...MiscComponents,
  ...PanelComponents,
  ...ButtonComponents,
  ...OverlayComponents,
  ...IconComponents,
  ...LayoutComponents,
  ...DataComponents,
  ...MenuComponents,
  ...NotificationComponents,
};

export function registerComponents(app) {
  Object.entries(components).forEach(([name, component]) => {
    app.component(name, component);
  });
}
