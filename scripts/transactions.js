export const RECORD_HEADERS = [
  "ID",
  "Date",
  "Type",
  "Category",
  "Amount",
  "Description",
  "Payment",
];

function normalizeAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : NaN;
}

export function createTransactionPayload(rawData, fieldOptions) {
  const cleaned = {
    date: String(rawData.date || "").trim(),
    type: String(rawData.type || "").trim(),
    category: String(rawData.category || "").trim(),
    payment: String(rawData.payment || "").trim(),
    description: String(rawData.description || "").trim(),
    amount: normalizeAmount(rawData.amount),
  };

  const errors = [];

  if (!cleaned.date) {
    errors.push("請輸入日期。");
  }

  if (!fieldOptions.types.includes(cleaned.type)) {
    errors.push("Type 只能是收入或支出。");
  }

  if (!fieldOptions.categories.includes(cleaned.category)) {
    errors.push("請從欄位表提供的分類中選擇 Category。");
  }

  if (!fieldOptions.payments.includes(cleaned.payment)) {
    errors.push("請從欄位表提供的支付方式中選擇 Payment。");
  }

  if (!Number.isFinite(cleaned.amount) || cleaned.amount <= 0) {
    errors.push("Amount 必須是大於 0 的數值。");
  }

  if (!cleaned.description) {
    errors.push("請輸入 Description。");
  }

  if (errors.length) {
    throw new Error(errors.join("\n"));
  }

  return cleaned;
}

export function buildTransactionRow(payload) {
  return [
    String(Date.now()),
    payload.date,
    payload.type,
    payload.category,
    String(payload.amount),
    payload.description,
    payload.payment,
  ];
}

export function normalizeTransactions(rows = []) {
  return rows
    .map((row) => ({
      id: String(row.ID || ""),
      date: String(row.Date || ""),
      type: String(row.Type || ""),
      category: String(row.Category || ""),
      amount: Number(row.Amount || 0),
      description: String(row.Description || ""),
      payment: String(row.Payment || ""),
    }))
    .filter((row) => row.date && row.type && Number.isFinite(row.amount))
    .sort((left, right) => {
      const dateDiff = new Date(right.date).getTime() - new Date(left.date).getTime();

      if (dateDiff !== 0) {
        return dateDiff;
      }

      return Number(right.id || 0) - Number(left.id || 0);
    });
}