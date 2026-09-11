import { isArray, clone, isDate, isNil, isEmpty, isNumber, mapKeys } from "lodash";
import { formatDate } from "./formatDate";

const DATE_FORMAT = "YYYY-MM-DD";

const FILTER_TYPE = {
  EQUAL: "equal",
  NOT_EQUAL: "notEqual",
  GREATER_THAN_OR_EQUAL: "greaterThanOrEqual",
  GREATER_THAN: "greaterThan",
  LESS_THAN_OR_EQUAL: "lessThanOrEqual",
  LESS_THAN: "lessThan",
  LIKE: "like",
  CONTAINS: "contains",
  IN: "in",
  NOT_IN: "notIn",
  BETWEEN: "between",
  STARTS_WITH: "startsWith",
  END_WITH: "endWith",
};

const Filter = class {
  _searchs = [];
  _groupedItems = [];
  _grouped = false;
  _operator = "and";

  constructor(grouped) {
    this._grouped = grouped;
  }

  clear() {
    this._groupedItems = [];
  }

  add(criteria) {
    this._groupedItems.push({
      operator: this._operator,
      value: criteria,
    });
  }

  equal(field, value) {
    this.add(`${field}=="${value}"`);
  }

  notEqual(field, value) {
    this.add(`${field}!="${value}"`);
  }

  greaterThanOrEqual(field, value) {
    this.add(`${field}>="${value}"`);
  }

  greaterThan(field, value) {
    this.add(`${field}>"${value}"`);
  }

  lessThanOrEqual(field, value) {
    this.add(`${field}<="${value}"`);
  }

  lessThan(field, value) {
    this.add(`${field}<"${value}"`);
  }

  like(field, value) {
    this.add(`${field}=lk="${value}"`);
  }

  contains(field, value) {
    this.add(`${field}=ctn="${value}"`);
  }

  in(field, value) {
    this.add(`${field}=in=(${value})`);
  }

  notIn(field, value) {
    this.add(`${field}=nin=(${value})`);
  }

  between(field, value) {
    if (isArray(value)) {
      value = value.map((dt) => {
        if (!dt) return null;
        if (typeof dt === "string") {
          const [day] = dt.split("T");
          return day;
        }

        return formatDate(dt, DATE_FORMAT);
      });
    }

    this.add(`${field}=bt=(${value})`);
  }

  startsWith(field, value) {
    this.add(`${field}=sw="${value}"`);
  }

  endWith(field, value) {
    this.add(`${field}=ew="${value}"`);
  }

  checkCompatibilityType(type) {
    switch (type) {
      case "=":
        return FILTER_TYPE.EQUAL;
      case "!=":
        return FILTER_TYPE.NOT_EQUAL;
      case ">=":
        return FILTER_TYPE.GREATER_THAN_OR_EQUAL;
      case ">":
        return FILTER_TYPE.GREATER_THAN;
      case "<=":
        return FILTER_TYPE.LESS_THAN_OR_EQUAL;
      case "<":
        return FILTER_TYPE.LESS_THAN;
      case "like":
        return FILTER_TYPE.LIKE;
      default:
        return type;
    }
  }

  checkAndConvertValue(value) {
    let result = clone(value);

    if (Array.isArray(result)) {
      for (let index = 0; index < result.length; index++) {
        if (isDate(result[index])) {
          result[index] = formatDate(result[index], DATE_FORMAT);
          if (index === 0) {
            result[index] += "T00:00:00";
          } else {
            result[index] += "T23:59:59";
          }
        }
      }
    } else if (isDate(result)) {
      result = formatDate(result, DATE_FORMAT);
    }

    return result;
  }

  where(field, type, value, operator = "and") {
    this._operator = operator;

    if (typeof field === "function") {
      return this.whereFunction(field);
    }

    if (!this._grouped) {
      this.clear();
    }

    if (arguments.length === 2) {
      value = type;
      type = FILTER_TYPE.EQUAL;
    }

    type = this.checkCompatibilityType(type);
    value = this.checkAndConvertValue(value);

    this[type](field, value);

    this._searchs.push({
      operator: this._operator,
      value: this.getSubQuery(),
    });

    return this;
  }

  orWhere(field, type, value) {
    if (arguments.length === 2) {
      value = type;
      type = FILTER_TYPE.EQUAL;
    }

    return this.where(field, type, value, "or");
  }

  whereFunction(callback) {
    const query = callback(new Filter(true)).getSubQuery();

    this._searchs.push({
      operator: this._operator,
      value: query,
    });

    return this;
  }

  whereContains(field, value) {
    return this.where(field, FILTER_TYPE.CONTAINS, value);
  }

  orWhereContains(field, value) {
    return this.where(field, FILTER_TYPE.CONTAINS, value, "or");
  }

  whereIn(field, value) {
    if (value && value.length > 0) {
      return this.where(field, FILTER_TYPE.IN, value);
    }

    return this;
  }

  orWhereIn(field, value) {
    if (value && value.length > 0) {
      return this.where(field, FILTER_TYPE.IN, value, "or");
    }

    return this;
  }

  whereActive(ids) {
    let filter = this.where("active", true);

    if (!ids || (Array.isArray(ids) && ids.length === 0)) return filter;
    else if (!Array.isArray(ids)) ids = [ids];

    filter = filter.orWhere((query) => query.whereIn("id", ids));

    return filter;
  }

  getSubQuery() {
    var query = "";

    for (let index = 0; index < this._groupedItems.length; index++) {
      const element = this._groupedItems[index];

      if (index > 0) query += ` ${element.operator} `;

      query += element.value;
    }

    if (this._groupedItems.length > 1) query = `(${query})`;

    return query;
  }

  get() {
    var result = "";

    for (let index = 0; index < this._searchs.length; index++) {
      const element = this._searchs[index];

      if (index > 0) result += ` ${element.operator} `;

      result += element.value;
    }

    return result;
  }

  fromObject(filters) {
    mapKeys(filters, (item, key) => {
      if (
        !isNil(item.value) &&
        (!isEmpty(item.value) || isNumber(item.value) || isDate(item.value))
      ) {
        key = item.object || key;

        const field = item.field ? `${key}.${item.field}` : key;
        this.where(field, item.condition, item.value);
      }
    });

    return this;
  }
};

// Reseta o `form` de um componente de filtro (o objeto exposto via
// `defineExpose({ form })` pro ETable, cada chave `{ value, condition, ... }`)
// de volta pro estado vazio — usado no `clear()` que o ETable chama ao
// clicar em "Limpar" (ver JSDoc de `filterComponent` em `ETable.vue`). O
// tipo "vazio" certo (`''`/`null`/`[]`) é inferido do valor ATUAL de cada
// campo (que, nesse ponto, ainda está preenchido) — string vira `''`,
// array (range) vira `[]`, qualquer outra coisa (boolean/number/Date) vira
// `null`.
function resetFilterForm(form) {
  Object.values(form || {}).forEach((filter) => {
    if (!filter || !("value" in filter)) return;

    if (Array.isArray(filter.value)) filter.value = [];
    else if (typeof filter.value === "string") filter.value = "";
    else filter.value = null;
  });
}

export { FILTER_TYPE, resetFilterForm };
export default Filter;
