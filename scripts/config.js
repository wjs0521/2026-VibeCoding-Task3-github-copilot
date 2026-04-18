export const APP_CONFIG = {
  googleClientId: "710012198696-63og2j7po3jcug49bb3t8md8vlik9f0o.apps.googleusercontent.com",
  spreadsheetId: "18IYFst5NyvFtz6FSjY05UO_N3WU0vN9BZDCvL6iMo7k",
  spreadsheetUrl: "",
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  sheetNames: {
    transactions: "記帳紀錄",
    fields: "欄位表",
  },
  maxRecentTransactions: 12,
};

export function getSpreadsheetId(config = APP_CONFIG) {
  if (config.spreadsheetId && !config.spreadsheetId.startsWith("PASTE_")) {
    return config.spreadsheetId.trim();
  }

  if (!config.spreadsheetUrl) {
    return "";
  }

  const matched = config.spreadsheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return matched ? matched[1] : "";
}

export function validateConfig(config = APP_CONFIG) {
  const errors = [];

  if (!config.googleClientId || config.googleClientId.startsWith("PASTE_")) {
    errors.push("請先在 scripts/config.js 填入 googleClientId。");
  }

  if (!getSpreadsheetId(config)) {
    errors.push("請先在 scripts/config.js 填入 spreadsheetId 或 spreadsheetUrl。");
  }

  return errors;
}