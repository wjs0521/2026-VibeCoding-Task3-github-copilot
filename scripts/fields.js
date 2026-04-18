export const TYPE_OPTIONS = ["收入", "支出"];

function uniqueValues(values) {
  return [...new Set(values.filter((value) => String(value || "").trim() !== ""))];
}

export function parseFieldOptions(fieldRows = []) {
  const categories = uniqueValues(fieldRows.map((row) => String(row.Category || "").trim()));
  const payments = uniqueValues(fieldRows.map((row) => String(row.Payment || "").trim()));

  return {
    types: TYPE_OPTIONS,
    categories,
    payments,
  };
}