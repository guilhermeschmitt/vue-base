import axios from "axios";

export class ApiService {
  constructor(options = {}) {
    this.client = axios.create({
      baseURL: options.baseURL,
    });
  }

  get(url, config) {
    return this.client.get(url, config);
  }

  post(url, data, config) {
    return this.client.post(url, data, config);
  }

  put(url, data, config) {
    return this.client.put(url, data, config);
  }

  delete(url, config) {
    return this.client.delete(url, config);
  }
}
