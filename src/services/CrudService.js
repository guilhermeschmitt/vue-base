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

    let url = this.formatUrlParams(page, sort, filters, size, {
      useSimpleSearch,
    });

    try {
      const headers = {};

      url = url ? `?${url}` : "";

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
    const response = await this.request.get(id);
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

      response = await this.request.put(id, attributes, { params });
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

  async deleteRecord(id) {
    try {
      const response = await this.request.delete(id);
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

    let url = this.formatUrlParams(page, sort, filters, size, {
      useSimpleSearch: true,
    });

    try {
      let response = {};
      url = url ? `?${url}` : "";
      response = await this.request.get(`report/${url}`, { ignoreErrors });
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
