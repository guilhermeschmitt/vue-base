import { registerRouterGuards } from './router/guards';
import { registerComponents } from './plugins/components';
import { useTheme } from './composables/theme';

export class Core {
  static instance = null;

  static init(app, router, options = {}) {
    if (!Core.instance) {
      Core.instance = new Core();
    }

    Core.instance.initialize(app, router, options);

    return Core.instance;
  }

  initialize(app, router, options) {
    // this.router = router;

    // this.configureApi(options);
    registerComponents(app);
    registerRouterGuards(router);
    // this.registerComposables();

    if (options.theme) {
      useTheme().setTheme(options.theme);
    }
  }
}
