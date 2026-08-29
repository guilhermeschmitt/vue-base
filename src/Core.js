import { ApiService } from "./services/ApiService";
import { AuthService } from "./services/AuthService";

import { registerComponents } from './plugins/components';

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
    this.router = router;

    this.configureApi(options);
    this.registerComponents(app);
    this.registerComposables();
  }

    //   init(app, router, options = {}) {

  //     this.api = new ApiService({
  //       baseURL: options.baseURL,
  //     });

  //     this.auth = new AuthService({
  //       api: this.api,
  //     });
  //     return this;
  //   }
}
