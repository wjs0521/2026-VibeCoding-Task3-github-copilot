import { GoogleAuthService } from "./auth.js";
import { APP_CONFIG, validateConfig } from "./config.js";
import { parseFieldOptions } from "./fields.js";
import { buildCategoryBreakdown, buildMonthlySummaries, buildMonthSnapshot, getAvailableMonths } from "./reports.js";
import { GoogleSheetsService } from "./sheets.js";
import { buildTransactionRow, createTransactionPayload, normalizeTransactions } from "./transactions.js";
import { createDashboardUI } from "./ui.js";

const refs = {
  authHintText: document.querySelector("#authHintText"),
  authStatusText: document.querySelector("#authStatusText"),
  amountInput: document.querySelector("#amountInput"),
  balanceTotal: document.querySelector("#balanceTotal"),
  categoryInput: document.querySelector("#categoryInput"),
  categoryChartCanvas: document.querySelector("#categoryChart"),
  dateInput: document.querySelector("#dateInput"),
  descriptionInput: document.querySelector("#descriptionInput"),
  expenseTotal: document.querySelector("#expenseTotal"),
  formErrorBox: document.querySelector("#formErrorBox"),
  formSuccessBox: document.querySelector("#formSuccessBox"),
  incomeTotal: document.querySelector("#incomeTotal"),
  loginButton: document.querySelector("#loginButton"),
  logoutButton: document.querySelector("#logoutButton"),
  monthlyChartCanvas: document.querySelector("#monthlyChart"),
  monthlyTableBody: document.querySelector("#monthlyTableBody"),
  monthSelect: document.querySelector("#monthSelect"),
  paymentInput: document.querySelector("#paymentInput"),
  refreshButton: document.querySelector("#refreshButton"),
  submitButton: document.querySelector("#submitButton"),
  syncHintText: document.querySelector("#syncHintText"),
  syncStatusText: document.querySelector("#syncStatusText"),
  transactionForm: document.querySelector("#transactionForm"),
  transactionsTableBody: document.querySelector("#transactionsTableBody"),
  typeInput: document.querySelector("#typeInput"),
};

const ui = createDashboardUI(refs);
const authService = new GoogleAuthService(APP_CONFIG);
const sheetsService = new GoogleSheetsService(authService, APP_CONFIG);

const state = {
  fieldOptions: {
    types: ["收入", "支出"],
    categories: [],
    payments: [],
  },
  selectedMonth: "",
  transactions: [],
};

function setTodayDefault() {
  refs.dateInput.value = new Date().toISOString().slice(0, 10);
}

function resetDashboard() {
  state.transactions = [];
  state.selectedMonth = "";
  ui.renderTransactions([], APP_CONFIG.maxRecentTransactions);
  ui.renderMonthlyTable([]);
  ui.renderMonthOptions([], "");
  ui.renderSnapshot({ income: 0, expense: 0, balance: 0 });
  ui.renderEmptyCharts();
}

function populateFormOptions() {
  ui.populateSelectOptions(refs.typeInput, state.fieldOptions.types, "請選擇類型");
  ui.populateSelectOptions(refs.categoryInput, state.fieldOptions.categories, "請選擇分類");
  ui.populateSelectOptions(refs.paymentInput, state.fieldOptions.payments, "請選擇支付方式");
}

function canSubmitTransactions() {
  return authService.isSignedIn() && state.fieldOptions.categories.length > 0 && state.fieldOptions.payments.length > 0;
}

function renderReports() {
  const monthlySummaries = buildMonthlySummaries(state.transactions);
  const months = getAvailableMonths(state.transactions);

  if (!state.selectedMonth && months.length) {
    state.selectedMonth = months[0];
  }

  const snapshot = state.selectedMonth
    ? buildMonthSnapshot(state.transactions, state.selectedMonth)
    : { income: 0, expense: 0, balance: 0 };
  const categoryBreakdown = state.selectedMonth
    ? buildCategoryBreakdown(state.transactions, state.selectedMonth)
    : [];

  ui.renderMonthOptions(months, state.selectedMonth);
  ui.renderSnapshot(snapshot);
  ui.renderMonthlyTable(monthlySummaries);
  ui.renderCharts(monthlySummaries, categoryBreakdown);
}

async function loadDashboardData() {
  ui.setSyncStatus("同步中", "正在讀取欄位表與記帳紀錄...");
  ui.clearFormMessages();

  const [fieldRows, transactionRows] = await Promise.all([
    sheetsService.getFieldRows(),
    sheetsService.getTransactionRows(),
  ]);

  state.fieldOptions = parseFieldOptions(fieldRows);
  state.transactions = normalizeTransactions(transactionRows);

  if (!state.fieldOptions.categories.length || !state.fieldOptions.payments.length) {
    throw new Error("欄位表缺少 Category 或 Payment 選項，請先補齊試算表內容。");
  }

  populateFormOptions();
  ui.toggleSignedInUi(true);
  refs.submitButton.disabled = !canSubmitTransactions();
  renderReports();
  ui.renderTransactions(state.transactions, APP_CONFIG.maxRecentTransactions);
  ui.setSyncStatus("同步完成", `已載入 ${state.transactions.length} 筆記帳資料。`);
}

async function handleLogin() {
  const configErrors = validateConfig(APP_CONFIG);
  if (configErrors.length) {
    ui.setAuthStatus("設定未完成", configErrors.join(" "));
    return;
  }

  try {
    ui.setAuthStatus("登入中", "請在 Google 視窗中完成授權。");
    await authService.signIn();
    ui.toggleSignedInUi(true);
    ui.setAuthStatus("已登入", "已取得 Google Sheets 存取權限。");
    await loadDashboardData();
  } catch (error) {
    if (authService.isSignedIn()) {
      ui.toggleSignedInUi(true);
      refs.submitButton.disabled = true;
      ui.setSyncStatus("同步失敗", error.message || "已登入，但讀取資料時發生錯誤。");
      return;
    }

    ui.toggleSignedInUi(false);
    ui.setAuthStatus("登入失敗", error.message || "無法完成 Google 授權。");
  }
}

function handleLogout() {
  authService.signOut();
  ui.toggleSignedInUi(false);
  ui.setAuthStatus("尚未登入", "請重新連線 Google 試算表。");
  ui.setSyncStatus("尚未同步", "請登入後再讀取資料。");
  resetDashboard();
}

async function handleRefresh() {
  try {
    await loadDashboardData();
  } catch (error) {
    ui.setSyncStatus("同步失敗", error.message || "讀取資料時發生錯誤。");
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  ui.clearFormMessages();

  try {
    ui.setLoadingState(true, canSubmitTransactions());

    const payload = createTransactionPayload(
      {
        date: refs.dateInput.value,
        type: refs.typeInput.value,
        category: refs.categoryInput.value,
        payment: refs.paymentInput.value,
        amount: refs.amountInput.value,
        description: refs.descriptionInput.value,
      },
      state.fieldOptions
    );

    await sheetsService.appendTransactionRow(buildTransactionRow(payload));
    refs.transactionForm.reset();
    setTodayDefault();
    refs.typeInput.value = "";
    refs.categoryInput.value = "";
    refs.paymentInput.value = "";
    ui.showFormSuccess("記帳成功，資料已寫入 Google 試算表。");
    await loadDashboardData();
  } catch (error) {
    ui.showFormError(error.message || "儲存記帳資料時發生錯誤。");
  } finally {
    ui.setLoadingState(false, canSubmitTransactions());
  }
}

function bindEvents() {
  refs.loginButton.addEventListener("click", handleLogin);
  refs.logoutButton.addEventListener("click", handleLogout);
  refs.refreshButton.addEventListener("click", handleRefresh);
  refs.transactionForm.addEventListener("submit", handleFormSubmit);
  refs.monthSelect.addEventListener("change", (event) => {
    state.selectedMonth = event.target.value;
    renderReports();
  });
}

function initialize() {
  const configErrors = validateConfig(APP_CONFIG);

  setTodayDefault();
  populateFormOptions();
  bindEvents();
  ui.toggleSignedInUi(false);
  refs.submitButton.disabled = true;

  if (configErrors.length) {
    ui.setAuthStatus("設定未完成", configErrors.join(" "));
    ui.setSyncStatus("尚未同步", "請先完成設定再登入。");
    resetDashboard();
    return;
  }

  ui.setAuthStatus("尚未登入", "請按下按鈕以授權 Google Sheets 存取。 ");
  ui.setSyncStatus("尚未同步", "登入後即可讀取欄位表與記帳資料。");
  resetDashboard();
}

initialize();