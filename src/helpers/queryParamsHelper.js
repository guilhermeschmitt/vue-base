import {
  get,
  isBoolean,
  isDate,
  isEmpty,
  isNil,
  isNumber,
  isObject,
  mapKeys,
} from "lodash";
import Filter from "../utils/Filter";
import { formatDate } from "../utils/formatDate";

export const queryParamsHelper = {
  _params: [],

  clearParams() {
    this._params = [];
  },

  addParam(value) {
    if (value) {
      this._params.push(value);
    }
  },

  pageParam(page) {
    if (page > 0) {
      return `page=${page}`;
    }

    return "";
  },

  sortParam(sort) {
    if (sort) {
      if (typeof sort.field === "string") {
        let sortString = `sort=${sort.field[0]},${sort.type}`;

        for (let i = 1; i < sort.field.length; i++) {
          sortString += `&sort=${sort.field[i]},${sort.type}`;
        }

        return sortString;
      } else {
        return `sort=${sort.field},${sort.type}`;
      }
    }

    return "";
  },

  sizeParam(size) {
    if (size) {
      return `size=${size}`;
    }

    return "";
  },

  isValidValue(value) {
    if (isNil(value)) return false;
    return (
      !isEmpty(value) || isNumber(value) || isBoolean(value) || isDate(value)
    );
  },

  convertObjectToFilter(object) {
    var filterObj = new Filter();
    var useComplexSearch = false;

    mapKeys(object, (item, key) => {
      if (item && this.isValidValue(item.value)) {
        useComplexSearch = true;
        key = item.object || key;

        const field = item.field ? `${key}.${item.field}` : key;

        const value = item.prop ? get(item.value, item.prop) : item.value;

        filterObj = filterObj.where(field, item.condition, value);
      }
    });

    if (useComplexSearch) {
      let str = filterObj.get();

      if (!isEmpty(str)) {
        str = encodeURIComponent(str);
        return `search=${str}`;
      } else {
        return this.serializer(object);
      }
    }

    return null;
  },

  filterParam(filters, options) {
    if (!filters) {
      return null;
    }

    if (options.useSimpleSearch) {
      return this.serializer(filters);
    } else if (filters instanceof Filter) {
      return `search=${filters.get()}`;
    } else if (isObject(filters)) {
      return this.convertObjectToFilter(filters);
    } else {
      return `search=${encodeURIComponent(filters)}`;
    }
  },

  collectionURL(page, sort, filters, size, options = {}) {
    this.clearParams();
    this.addParam(this.pageParam(page));
    this.addParam(this.sortParam(sort));
    this.addParam(this.sizeParam(size));
    this.addParam(this.filterParam(filters, options));

    return this._params.length ? `?${this._params.join("&")}` : "";
  },

  convertDate(value) {
    if (isDate(value)) {
      value = formatDate(value, "YYYY-MM-DD");
    }

    return value;
  },

  serializer(params) {
    let parts = [];

    for (let key in params) {
      if (params.hasOwnProperty(key)) {
        let paramValue = params[key];

        if (isObject(paramValue) && this.isValidValue(paramValue)) {
          paramValue = paramValue.value;
        }

        if (isDate(paramValue)) {
          paramValue = formatDate(paramValue, "YYYY-MM-DD");
        }

        if (isBoolean(paramValue)) {
          paramValue = paramValue.toString();
        }

        if (paramValue) {
          parts.push(`${key}-${encodeURIComponent(paramValue)}`);
        }
      }
    }

    return parts.join("&");
  },
};
