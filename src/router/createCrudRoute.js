const DEFAULT_ACTIONS = {
  list: true,
  create: true,
  edit: true,
  view: true,
};

const crudRoute = ({
  module,
  path,
  componentList,
  componentForm,
  permissions = {},
  actions = DEFAULT_ACTIONS,
  extraRoutes = null,
}) => {
  let routes = [];

  if (actions.list) {
    routes.push(
      createRoute(
        path,
        module,
        "list",
        componentList,
        "LIST",
        permissions.VIEW,
      ),
    );
  }

  if (actions.create) {
    routes.push(
      createRoute(
        `${path}/adicionar`,
        module,
        "create",
        componentForm,
        "INSERT",
        permissions.INSERT,
      ),
    );
  }

  if (actions.edit) {
    routes.push(
      createRoute(
        `${path}/:id/editar`,
        module,
        "edit",
        componentForm,
        "EDIT",
        permissions.EDIT,
      ),
    );
  }

  if (actions.view) {
    routes.push(
      createRoute(
        `${path}/:id/visualizar`,
        module,
        "view",
        componentForm,
        "VIEW",
        permissions.VIEW,
      ),
    );
  }

  if (extraRoutes) {
    routes = routes.concat(extraRoutes);
  }

  return routes;
};

function createRoute(path, module, name, component, state, permission) {
  return {
    path: `/${path}`,
    name: `${module}.${path}.${name}`,
    component,
    meta: {
      state,
      permission,
    },
  };
}

export { crudRoute as default };
