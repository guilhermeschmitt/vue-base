export function formatDate(date, format = "YYYY-MM-DD") {
  const value = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");

  const tokens = {
    YYYY: value.getFullYear(),
    MM: pad(value.getMonth() + 1),
    DD: pad(value.getDate()),
    HH: pad(value.getHours()),
    mm: pad(value.getMinutes()),
    ss: pad(value.getSeconds()),
  };

  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => tokens[token]);
}

export default formatDate;
