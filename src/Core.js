import { registerRouterGuards } from "./router/guards";
import { registerComponents } from "./plugins/components";
import { useTheme } from "./composables/theme";
import { useAppInfo } from "./composables/appInfo";
import { usePermission } from "./composables/permission";
import AuthService from "./services/AuthService";

class Core {
  _vue;
  _store;
  _router;
  _baseURL;
  _auth;
  _options;

  constructor() {
    if (!window.Core) window.Core = this;
    return window.Core;
  }

  async init(app, router, routes = [], options) {
    return new Promise((resolve) => {
      this._options = options;

      // this._store = StoreServiceProvider.init();
      // app.use(this._store);

      // RouteServiceProvider.add(routes);

      // this._router = RouteServiceProvider.init();

      // app.use(this.router)

      registerComponents(app);
      registerRouterGuards(router);

      if (options.theme) {
        useTheme().setTheme(options.theme);
      }

      if (options.menu || options.user || options.company) {
        useAppInfo().setAppInfo({
          menu: options.menu,
          user: options.user,
          company: options.company,
        });
      }

      this._baseURL = options.baseURL;
      this._router = router;

      this._auth = new AuthService();

      window.Core = this;
      resolve();
    });
  }

  get routes() {
    // return RouteServiceProvider
    return "";
  }

  get router() {
    return this._router;
  }

  get stores() {
    // return StoreServiceProvider;
    return "";
  }

  get store() {
    return this._store;
  }

  get vue() {
    return this._vue;
  }

  get config() {
    return this._config;
  }

  get baseURL() {
    return this._baseURL;
  }

  get auth() {
    return this._auth;
  }

  get options() {
    return this._options;
  }

  get serviceProviders() {
    // return this._store;
    return {
      // route: RouteServiceProvider
      // store: StoreServiceProvider
    };
  }

  async registerInstance(instance, config = null) {
    this._vue = instance;
    this._config = config;

    if (this.auth?.mustRefreshToken()) {
      await this.auth.refreshToken();
    }
  }
}

const instance = new Core();
export { instance as default };
