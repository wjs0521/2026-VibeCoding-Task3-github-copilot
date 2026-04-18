function getMonthKey(dateString) {
  return String(dateString || "").slice(0, 7);
}

export function getAvailableMonths(transactions = []) {
  return [...new Set(transactions.map((item) => getMonthKey(item.date)).filter(Boolean))].sort((a, b) =>
    a > b ? -1 : 1
  );
}

export function buildMonthlySummaries(transactions = []) {
  const grouped = new Map();

  transactions.forEach((item) => {
    const month = getMonthKey(item.date);
    if (!month) {
      return;
    }

    if (!grouped.has(month)) {
      grouped.set(month, {
        month,
        income: 0,
        expense: 0,
        count: 0,
      });
    }

    const current = grouped.get(month);
    current.count += 1;

    if (item.type === "收入") {
      current.income += item.amount;
      return;
    }

    current.expense += item.amount;
  });

  return [...grouped.values()]
    .map((summary) => ({
      ...summary,
      balance: summary.income - summary.expense,
    }))
    .sort((a, b) => (a.month > b.month ? -1 : 1));
}

export function buildMonthSnapshot(transactions = [], month) {
  const monthlyItems = transactions.filter((item) => getMonthKey(item.date) === month);

  return monthlyItems.reduce(
    (snapshot, item) => {
      if (item.type === "收入") {
        snapshot.income += item.amount;
      } else {
        snapshot.expense += item.amount;
      }

      snapshot.balance = snapshot.income - snapshot.expense;
      return snapshot;
    },
    { income: 0, expense: 0, balance: 0 }
  );
}

export function buildCategoryBreakdown(transactions = [], month) {
  const totals = new Map();

  transactions
    .filter((item) => getMonthKey(item.date) === month && item.type === "支出")
    .forEach((item) => {
      totals.set(item.category, (totals.get(item.category) || 0) + item.amount);
    });

  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}