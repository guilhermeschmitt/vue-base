import axios from "axios";

const HttpRequest = (resource = "", baseURL = "", params = null) => {
  let URL = `${baseURL}/${resource}`;

  const headers = {
    "Content-Type": "application/json",
  };

  const axiosInstance = axios.create({
    baseURL: URL,
    headers,
  });

  if (params) {
    axiosInstance.interceptors.request.use((config) => {
      config.params = {
        ...params,
        ...config.params,
      };

      config.paramsSerializer = queryParamsHelper.serializer;

      return config;
    });
  }

  // TODO: MIDDLEWARES Auth, Error, Form
};

export default HttpRequest;
