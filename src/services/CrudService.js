import ApiService from "./ApiService";

export default class CrudService extends ApiService {
  constructor() {
    super();
  }

  async loadCollection({
    page = null,
    filters = null,
    sort = null,
    size = null,
    params = null,
    ignoreErrors = false,
    useSimpleSearch = this.useSimpleSearch,
  } = {}) {
    page = page ? page : 0;

    sort = this.checkSortConfig(sort);
    size = this.checkSizeConfig(size);

    filters = await this.beforeFilter(filters);

    // `formatUrlParams` (queryParamsHelper.collectionURL) já devolve a
    // string com o "?" incluído (ou "" se não há parâmetros) — não
    // prependar outro aqui, senão vira "??" (bug real, gerava 500 na API).
    const queryString = this.formatUrlParams(page, sort, filters, size, {
      useSimpleSearch,
    });

    // Monta a URL absoluta em vez de deixar o axios combinar `baseURL` com
    // um `url` relativo: `combineURLs` do axios sempre insere uma "/" entre
    // os dois (mesmo quando o "url" é só uma query string começando com
    // "?"), o que gerava `.../products/?size=10` (com barra antes da
    // query) — alguns backends (ex. Spring Boot 3, que não trata mais
    // `/x` e `/x/` como a mesma rota por padrão) recusam essa barra a mais.
    // Uma URL absoluta é usada como está, sem passar pelo combine.
    const url = `${this.baseURL}/${this.resource}${queryString}`;

    try {
      const headers = {};

      const response = await this.request.get(url, {
        headers,
        params,
        ignoreErrors,
      });
      const collection = await this.prepareCollectionOnLoad(response.data);
      return Promise.resolve(collection);
    } catch (error) {
      if (ignoreErrors) {
        return Promise.reject(error);
      }

      return [];
    }
  }

  async loadRecord(id) {
    // `id` precisa ser string pro axios montar a URL — se vier como number
    // (ex.: `route.params.id` já convertido, ou `record.id` vindo direto de
    // um JSON de API), o axios tenta rodar `.replace()` numa regex sobre
    // isso internamente e quebra (`t.replace is not a function`).
    const response = await this.request.get(String(id));
    const record = await this.prepareRecordOnLoad(response.data);
    return Promise.resolve(record);
  }

  async insertRecord(attributes, additionalParams) {
    let response = null;
    const originalAttributes = { ...attributes };

    try {
      attributes = await this.beforeSave(attributes);

      let params = { ...additionalParams };

      if (this.withResponseBody) {
        params.response = true;
      }
      if (this.withResponseId) {
        params.responseID = true;
      }

      response = await this.request.post("", attributes, { params });
      await this.afterSave(originalAttributes, response.data);

      return Promise.resolve(response);
    } catch (error) {
      const customError = error.response ? error.response.data : error;

      if (response) {
        customError.attributes = response.data;
      }

      return Promise.reject(customError);
    }
  }

  async updateRecord(id, attributes) {
    let response = null;
    const originalAttributes = { ...attributes };

    try {
      attributes = await this.beforeSave(attributes);

      let params = {};

      if (this.withResponseBody) {
        params.response = true;
      }
      if (this.withResponseId) {
        params.responseID = true;
      }

      // ver comentário do loadRecord — `id` precisa ser string pro axios.
      response = await this.request.put(String(id), attributes, { params });
      await this.afterSave(originalAttributes, response.data);

      return Promise.resolve(response);
    } catch (error) {
      const customError = error.response ? error.response.data : error;

      if (response) {
        customError.attributes = response.data;
      }

      return Promise.reject(customError);
    }
  }

  /**
   * `GET <resource>/unique` (java-base): nenhum outro registro tem `value` em `field` dentro do escopo?
   * `scope` = outros atributos que compõem a chave (ex.: `{ typeService: 3 }`); `id` exclui o próprio
   * registro (edição). O backend só aceita os campos da lista branca do controller. Usado pelo
   * `.unique()` do yup (ver `utils/yupExtensions.js`).
   */
  async checkUnique({ field, value, scope = {}, id = null }) {
    const params = { field, value, ...scope };
    if (id !== null && id !== undefined) params.id = id;
    const response = await this.request.get("unique", { params });
    return response.data?.unique !== false;
  }

  async deleteRecord(id) {
    try {
      // ver comentário do loadRecord — `id` precisa ser string pro axios.
      const response = await this.request.delete(String(id));
      return Promise.resolve(response);
    } catch (error) {
      return Promise.reject(error.response ? error.response.data : error);
    }
  }

  async loadReport({
    page = 0,
    filters = null,
    sort = null,
    size = null,
    ignoreErrors = false,
  } = {}) {
    filters = await this.beforeFilter(filters);

    // Mesma observação do loadCollection acima: `formatUrlParams` já vem
    // com o "?" incluído, e a URL é montada absoluta pelo mesmo motivo
    // (evitar a barra que o combine do axios insere antes da query).
    const queryString = this.formatUrlParams(page, sort, filters, size, {
      useSimpleSearch: true,
    });

    const url = `${this.baseURL}/${this.resource}/report${queryString}`;

    try {
      let response = {};
      response = await this.request.get(url, { ignoreErrors });
      const collection = await this.prepareCollectionOnLoad(response.data);
      return Promise.resolve(collection);
    } catch (error) {
      if (ignoreErrors) {
        return Promise.reject(error);
      }

      return [];
    }
  }
}
