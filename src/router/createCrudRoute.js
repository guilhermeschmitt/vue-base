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
        path,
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
        path,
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
        path,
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
        path,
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

// `urlPath` é o path real da URL (pode ter `/adicionar`, `/:id/editar`, etc.);
// `basePath` é sempre o path "raiz" do módulo (sem esses sufixos), usado só
// pra montar o nome da rota — sem separar os dois, o nome da rota ficava com
// o sufixo embutido (ex.: `modulo.caminho/:id/editar.edit`), o que quebra
// qualquer convenção de nome de rota baseada em sufixo (ex.: EViewButton/
// EEditButton, que derivam a rota de destino a partir do nome da rota atual).
function createRoute(urlPath, module, basePath, name, component, state, permission) {
  return {
    path: `/${urlPath}`,
    name: `${module}.${basePath}.${name}`,
    component,
    meta: {
      state,
      permission,
    },
  };
}

export { crudRoute as default };
