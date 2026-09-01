import HttpRequest from "./HttpRequest";
import { queryParamsHelper } from "../helpers/queryParamsHelper";

export default class ApiService {
  _config;
  _request;

  constructor() {
    this.setConfig();
  }

  config() {
    return {};
  }

  setConfig() {
    this._config = this.config();
    this._request = HttpRequest(this.resource, this.baseURL, this.params);
  }

  get request() {
    return this._request;
  }

  get baseURL() {
    return this._config.baseURL;
  }

  get resource() {
    return this._config.resource;
  }

  get pageSize() {
    return this._config.pageSize;
  }

  get pageSort() {
    return this._config.pageSort;
  }

  get silent() {
    return this._config.silent;
  }

  get useSimpleSearch() {
    return this._config.useSimpleSearch;
  }

  get params() {
    return this._config.params;
  }

  get withResponseBody() {
    return this._config.withResponseBody;
  }

  get withResponseId() {
    return this._config.withResponseId;
  }

  set pageSort(value) {
    return (this._config.pageSort = value);
  }

  formatUrlParams(page, sort, filters, size, options = {}) {
    return queryParamsHelper.collectionURL(page, sort, filters, size, options);
  }

  checkSortConfig(sort) {
    return sort || this.pageSort;
  }

  checkSizeConfig(size) {
    return size || this.pageSize;
  }

  beforeFilter(filters) {
    return filters;
  }

  beforeSave(attributes) {
    return attributes;
  }

  prepareCollectionOnLoad(collection) {
    return collection;
  }

  prepareRecordOnLoad(record) {
    return record;
  }

  afterSave(attributes, record) {
    return record;
  }
}
