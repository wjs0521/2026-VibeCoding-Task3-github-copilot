const currencyFormatter = new Intl.NumberFormat("zh-TW", {
  style: "currency",
  currency: "TWD",
  maximumFractionDigits: 0,
});

function formatCurrency(value) {
  return currencyFormatter.format(value || 0);
}

function setRowsEmpty(container, colspan, message) {
  container.innerHTML = `<tr><td colspan="${colspan}" class="table-empty">${message}</td></tr>`;
}

export function createDashboardUI(refs) {
  const charts = {
    monthly: null,
    category: null,
  };

  function setAuthStatus(title, hint) {
    refs.authStatusText.textContent = title;
    refs.authHintText.textContent = hint;
  }

  function setSyncStatus(title, hint) {
    refs.syncStatusText.textContent = title;
    refs.syncHintText.textContent = hint;
  }

  function toggleSignedInUi(isSignedIn) {
    refs.logoutButton.disabled = !isSignedIn;
    refs.refreshButton.disabled = !isSignedIn;
    refs.submitButton.disabled = !isSignedIn;
  }

  function populateSelectOptions(selectElement, options, placeholder) {
    const optionMarkup = [`<option value="">${placeholder}</option>`]
      .concat(options.map((item) => `<option value="${item}">${item}</option>`))
      .join("");

    selectElement.innerHTML = optionMarkup;
  }

  function showFormError(message) {
    refs.formErrorBox.hidden = false;
    refs.formSuccessBox.hidden = true;
    refs.formErrorBox.textContent = message;
  }

  function showFormSuccess(message) {
    refs.formSuccessBox.hidden = false;
    refs.formErrorBox.hidden = true;
    refs.formSuccessBox.textContent = message;
  }

  function clearFormMessages() {
    refs.formErrorBox.hidden = true;
    refs.formSuccessBox.hidden = true;
    refs.formErrorBox.textContent = "";
    refs.formSuccessBox.textContent = "";
  }

  function setLoadingState(isLoading, canSubmit = true, buttonText = "儲存到 Google 試算表") {
    refs.submitButton.disabled = isLoading || !canSubmit;
    refs.submitButton.textContent = isLoading ? "儲存中..." : buttonText;
  }

  function renderTransactions(transactions, maxItems) {
    if (!transactions.length) {
      setRowsEmpty(refs.transactionsTableBody, 6, "目前尚無記帳資料。");
      return;
    }

    refs.transactionsTableBody.innerHTML = transactions
      .slice(0, maxItems)
      .map(
        (item) => `
          <tr>
            <td>${item.date}</td>
            <td><span class="badge ${item.type === "收入" ? "badge--income" : "badge--expense"}">${item.type}</span></td>
            <td>${item.category}</td>
            <td class="${item.type === "收入" ? "amount--income" : "amount--expense"}">${formatCurrency(item.amount)}</td>
            <td>${item.payment}</td>
            <td>${item.description}</td>
          </tr>
        `
      )
      .join("");
  }

  function renderMonthOptions(months, selectedMonth) {
    if (!months.length) {
      refs.monthSelect.innerHTML = '<option value="">尚無可選月份</option>';
      return;
    }

    refs.monthSelect.innerHTML = months
      .map((month) => `<option value="${month}" ${month === selectedMonth ? "selected" : ""}>${month}</option>`)
      .join("");
  }

  function renderSnapshot(snapshot) {
    refs.incomeTotal.textContent = formatCurrency(snapshot.income);
    refs.expenseTotal.textContent = formatCurrency(snapshot.expense);
    refs.balanceTotal.textContent = formatCurrency(snapshot.balance);
  }

  function renderMonthlyTable(summaries) {
    if (!summaries.length) {
      setRowsEmpty(refs.monthlyTableBody, 5, "目前尚無可顯示的每月資料。");
      return;
    }

    refs.monthlyTableBody.innerHTML = summaries
      .map(
        (item) => `
          <tr>
            <td>${item.month}</td>
            <td class="amount--income">${formatCurrency(item.income)}</td>
            <td class="amount--expense">${formatCurrency(item.expense)}</td>
            <td>${formatCurrency(item.balance)}</td>
            <td>${item.count}</td>
          </tr>
        `
      )
      .join("");
  }

  function renderCharts(monthlySummaries, categoryBreakdown) {
    const monthlyLabels = monthlySummaries.map((item) => item.month).reverse();
    const incomeValues = monthlySummaries.map((item) => item.income).reverse();
    const expenseValues = monthlySummaries.map((item) => item.expense).reverse();

    if (charts.monthly) {
      charts.monthly.destroy();
    }

    charts.monthly = new Chart(refs.monthlyChartCanvas, {
      type: "bar",
      data: {
        labels: monthlyLabels,
        datasets: [
          {
            label: "收入",
            data: incomeValues,
            backgroundColor: "rgba(38, 115, 77, 0.75)",
            borderRadius: 8,
          },
          {
            label: "支出",
            data: expenseValues,
            backgroundColor: "rgba(191, 90, 54, 0.8)",
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" },
        },
        scales: {
          y: {
            ticks: {
              callback: (value) => formatCurrency(value),
            },
          },
        },
      },
    });

    if (charts.category) {
      charts.category.destroy();
    }

    charts.category = new Chart(refs.categoryChartCanvas, {
      type: "doughnut",
      data: {
        labels: categoryBreakdown.map((item) => item.category),
        datasets: [
          {
            data: categoryBreakdown.map((item) => item.amount),
            backgroundColor: [
              "#BF5A36",
              "#DA8A54",
              "#E8B86A",
              "#2F6E62",
              "#476F96",
              "#7E6C9B",
              "#9A8C5B",
            ],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" },
        },
      },
    });
  }

  function renderEmptyCharts() {
    renderCharts([], []);
  }

  return {
    clearFormMessages,
    populateSelectOptions,
    renderEmptyCharts,
    renderMonthOptions,
    renderMonthlyTable,
    renderSnapshot,
    renderTransactions,
    renderCharts,
    setAuthStatus,
    setLoadingState,
    setSyncStatus,
    showFormError,
    showFormSuccess,
    toggleSignedInUi,
  };
}