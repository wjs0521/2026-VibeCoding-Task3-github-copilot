import { getSpreadsheetId } from "./config.js";

const BASE_URL = "https://sheets.googleapis.com/v4/spreadsheets";

function buildErrorMessage(status, bodyText) {
  if (status === 401) {
    return "授權已失效，請重新登入。";
  }

  if (status === 403) {
    return "目前帳號沒有存取此試算表的權限，請確認分享設定。";
  }

  if (status === 404) {
    return "找不到指定的試算表或工作表名稱。";
  }

  return bodyText || "Google Sheets API 呼叫失敗。";
}

function mapRowsToObjects(values = []) {
  if (!values.length) {
    return [];
  }

  const [headers, ...rows] = values;

  return rows
    .filter((row) => row.some((cell) => String(cell || "").trim() !== ""))
    .map((row) =>
      headers.reduce((record, header, index) => {
        record[String(header).trim()] = row[index] ?? "";
        return record;
      }, {})
    );
}

export class GoogleSheetsService {
  constructor(authService, config) {
    this.authService = authService;
    this.config = config;
    this.spreadsheetId = getSpreadsheetId(config);
  }

  assertReady() {
    if (!this.spreadsheetId) {
      throw new Error("尚未設定 Spreadsheet ID。");
    }
  }

  async request(endpoint, options = {}) {
    this.assertReady();

    const token = await this.authService.ensureAccessToken(true);
    const response = await fetch(`${BASE_URL}/${this.spreadsheetId}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const bodyText = await response.text();
      throw new Error(buildErrorMessage(response.status, bodyText));
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  async getSheetValues(sheetName, range = "A:Z") {
    const encodedRange = encodeURIComponent(`${sheetName}!${range}`);
    const data = await this.request(`/values/${encodedRange}`);
    return data?.values || [];
  }

  async getFieldRows() {
    const values = await this.getSheetValues(this.config.sheetNames.fields, "A:C");
    return mapRowsToObjects(values);
  }

  async getTransactionRows() {
    const values = await this.getSheetValues(this.config.sheetNames.transactions, "A:G");
    return mapRowsToObjects(values);
  }

  async appendTransactionRow(rowValues) {
    const encodedRange = encodeURIComponent(`${this.config.sheetNames.transactions}!A:G`);
    await this.request(
      `/values/${encodedRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: "POST",
        body: JSON.stringify({ values: [rowValues] }),
      }
    );
  }
}