const STORAGE_KEY = "family-expense-tracker-v1";

const categories = [
  { value: "travel", label: "旅游", color: "#0f766e", budget: 3000 },
  { value: "utilities", label: "水电费", color: "#2563eb", budget: 800 },
  { value: "groceries", label: "日常采购", color: "#f59e0b", budget: 2000 },
  { value: "dining", label: "餐饮", color: "#ef4444", budget: 1600 },
  { value: "transport", label: "交通", color: "#7c3aed", budget: 1200 },
  { value: "housing", label: "房租/物业", color: "#9333ea", budget: 5000 },
  { value: "medical", label: "医疗", color: "#dc2626", budget: 1000 },
  { value: "education", label: "教育", color: "#0891b2", budget: 1500 },
  { value: "entertainment", label: "娱乐", color: "#db2777", budget: 900 },
  { value: "salary", label: "工资收入", color: "#15803d", budget: 0 },
  { value: "other", label: "其他", color: "#6b7280", budget: 800 }
];

const state = loadState();

const els = {
  expenseForm: document.querySelector("#expenseForm"),
  date: document.querySelector("#date"),
  type: document.querySelector("#type"),
  category: document.querySelector("#category"),
  amount: document.querySelector("#amount"),
  paymentMethod: document.querySelector("#paymentMethod"),
  member: document.querySelector("#member"),
  note: document.querySelector("#note"),
  summaryCards: document.querySelector("#summaryCards"),
  budgetList: document.querySelector("#budgetList"),
  saveBudgetBtn: document.querySelector("#saveBudgetBtn"),
  categoryChart: document.querySelector("#categoryChart"),
  categoryLegend: document.querySelector("#categoryLegend"),
  trendChart: document.querySelector("#trendChart"),
  filterMonth: document.querySelector("#filterMonth"),
  filterType: document.querySelector("#filterType"),
  filterCategory: document.querySelector("#filterCategory"),
  searchText: document.querySelector("#searchText"),
  recordsTableBody: document.querySelector("#recordsTableBody"),
  exportBtn: document.querySelector("#exportBtn"),
  seedDataBtn: document.querySelector("#seedDataBtn"),
  resetDataBtn: document.querySelector("#resetDataBtn"),
  recordRowTemplate: document.querySelector("#recordRowTemplate")
};

init();

function init() {
  populateCategoryOptions();
  setDefaultDate();
  hydrateFilters();
  bindEvents();
  render();
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        records: [],
        budgets: Object.fromEntries(categories.map((item) => [item.value, item.budget]))
      };
    }

    const parsed = JSON.parse(raw);
    return {
      records: Array.isArray(parsed.records) ? parsed.records : [],
      budgets: { ...Object.fromEntries(categories.map((item) => [item.value, item.budget])), ...(parsed.budgets || {}) }
    };
  } catch {
    return {
      records: [],
      budgets: Object.fromEntries(categories.map((item) => [item.value, item.budget]))
    };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function populateCategoryOptions() {
  const options = categories
    .map((category) => `<option value="${category.value}">${category.label}</option>`)
    .join("");
  els.category.innerHTML = options;
  els.filterCategory.innerHTML = `<option value="all">全部</option>${options}`;
  syncCategoryOptions();
}

function syncCategoryOptions() {
  const type = els.type.value;
  const filtered = categories.filter((item) => {
    if (type === "income") {
      return item.value === "salary" || item.value === "other";
    }
    return item.value !== "salary";
  });

  els.category.innerHTML = filtered
    .map((category) => `<option value="${category.value}">${category.label}</option>`)
    .join("");
}

function setDefaultDate() {
  const today = new Date();
  const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const localMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  els.date.value = localDate;
  els.filterMonth.value = localMonth;
}

function hydrateFilters() {
  els.filterType.value = "all";
  els.searchText.value = "";
}

function bindEvents() {
  els.type.addEventListener("change", syncCategoryOptions);
  els.expenseForm.addEventListener("submit", handleFormSubmit);
  els.saveBudgetBtn.addEventListener("click", handleBudgetSave);
  els.exportBtn.addEventListener("click", exportCsv);
  els.seedDataBtn.addEventListener("click", seedDemoData);
  els.resetDataBtn.addEventListener("click", resetAllData);

  els.filterMonth.addEventListener("input", render);
  els.filterMonth.addEventListener("change", render);

  [els.filterType, els.filterCategory, els.searchText].forEach((element) => {
    element.addEventListener("input", renderTable);
    element.addEventListener("change", renderTable);
  });

  els.recordsTableBody.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    if (target.dataset.action !== "delete") return;

    const id = target.closest("tr")?.dataset.id;
    if (!id) return;

    state.records = state.records.filter((record) => record.id !== id);
    saveState();
    render();
  });
}

function handleFormSubmit(event) {
  event.preventDefault();

  const record = {
    id: crypto.randomUUID(),
    date: els.date.value,
    type: els.type.value,
    category: els.category.value,
    amount: Number(els.amount.value),
    paymentMethod: els.paymentMethod.value,
    member: els.member.value.trim() || "未指定",
    note: els.note.value.trim()
  };

  if (!record.date || !record.category || !Number.isFinite(record.amount) || record.amount <= 0) {
    window.alert("请填写完整且有效的记录信息。");
    return;
  }

  state.records.unshift(record);
  saveState();
  els.expenseForm.reset();
  setDefaultDate();
  syncCategoryOptions();
  render();
}

function handleBudgetSave() {
  const inputs = document.querySelectorAll("[data-budget-category]");
  inputs.forEach((input) => {
    const value = Number(input.value);
    state.budgets[input.dataset.budgetCategory] = Number.isFinite(value) && value >= 0 ? value : 0;
  });
  saveState();
  renderSummary();
}

function render() {
  renderSummary();
  renderCategoryChart();
  renderTrendChart();
  renderTable();
}

function renderSummary() {
  const month = els.filterMonth.value || getMonthKey(new Date());
  const monthlyRecords = state.records.filter((record) => record.date.startsWith(month));
  const income = sumAmounts(monthlyRecords.filter((record) => record.type === "income"));
  const expense = sumAmounts(monthlyRecords.filter((record) => record.type === "expense"));
  const balance = income - expense;
  const budgetTotal = categories
    .filter((item) => item.value !== "salary")
    .reduce((sum, item) => sum + Number(state.budgets[item.value] || 0), 0);

  const cards = [
    { label: "本月收入", value: formatCurrency(income) },
    { label: "本月支出", value: formatCurrency(expense) },
    { label: "本月结余", value: formatCurrency(balance) },
    { label: "预算使用率", value: budgetTotal ? `${Math.round((expense / budgetTotal) * 100)}%` : "未设置" }
  ];

  els.summaryCards.innerHTML = cards
    .map(
      (item) => `
        <article class="summary-card">
          <p>${item.label}</p>
          <strong>${item.value}</strong>
        </article>
      `
    )
    .join("");

  const expenseMap = getCategoryTotals(monthlyRecords.filter((record) => record.type === "expense"));
  els.budgetList.innerHTML = categories
    .filter((item) => item.value !== "salary")
    .map((category) => {
      const budget = Number(state.budgets[category.value] || 0);
      const spent = expenseMap.get(category.value) || 0;
      const progress = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
      return `
        <div class="budget-item">
          <strong>${category.label}</strong>
          <div>
            <input type="number" min="0" step="0.01" value="${budget}" data-budget-category="${category.value}" />
            <div class="budget-progress"><span style="width:${progress}%; background:${category.color};"></span></div>
          </div>
          <span>${formatCurrency(spent)} / ${formatCurrency(budget)}</span>
        </div>
      `;
    })
    .join("");
}

function renderCategoryChart() {
  const month = els.filterMonth.value || getMonthKey(new Date());
  const monthlyExpenses = state.records.filter((record) => record.type === "expense" && record.date.startsWith(month));
  const expenseMap = getCategoryTotals(monthlyExpenses);
  const total = sumAmounts(monthlyExpenses);

  if (!monthlyExpenses.length || total === 0) {
    els.categoryChart.innerHTML = `<p class="empty-state">当前月份还没有支出数据。</p>`;
    els.categoryLegend.innerHTML = "";
    return;
  }

  const rows = categories
    .filter((category) => expenseMap.has(category.value))
    .map((category) => {
      const amount = expenseMap.get(category.value);
      const percent = (amount / total) * 100;
      return { ...category, amount, percent };
    })
    .sort((a, b) => b.amount - a.amount);

  els.categoryChart.innerHTML = rows
    .map(
      (row) => `
        <div class="chart-row">
          <strong>${row.label}</strong>
          <div class="chart-bar"><span style="width:${row.percent}%; background:${row.color};"></span></div>
          <span>${formatCurrency(row.amount)}</span>
        </div>
      `
    )
    .join("");

  els.categoryLegend.innerHTML = rows
    .map(
      (row) => `
        <div class="legend-item">
          <span class="legend-swatch" style="background:${row.color};"></span>
          <span>${row.label} (${row.percent.toFixed(1)}%)</span>
        </div>
      `
    )
    .join("");
}

function renderTrendChart() {
  const monthKeys = getRecentMonthKeys(6);
  const monthlySummary = monthKeys.map((month) => {
    const current = state.records.filter((record) => record.date.startsWith(month));
    return {
      month,
      income: sumAmounts(current.filter((record) => record.type === "income")),
      expense: sumAmounts(current.filter((record) => record.type === "expense"))
    };
  });

  const peak = Math.max(1, ...monthlySummary.flatMap((item) => [item.income, item.expense]));

  els.trendChart.innerHTML = monthlySummary
    .map((item) => {
      const incomeWidth = (item.income / peak) * 100;
      const expenseWidth = (item.expense / peak) * 100;
      return `
        <div class="trend-month">
          <div class="trend-meta">
            <strong>${item.month}</strong>
            <span>收支对比</span>
          </div>
          <div class="trend-pair">
            <div class="trend-label">
              <span>收入</span>
              <div class="trend-bar-track"><span class="trend-bar" style="width:${incomeWidth}%; background:#15803d;"></span></div>
              <span>${formatCurrency(item.income)}</span>
            </div>
            <div class="trend-label">
              <span>支出</span>
              <div class="trend-bar-track"><span class="trend-bar" style="width:${expenseWidth}%; background:#b54708;"></span></div>
              <span>${formatCurrency(item.expense)}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderTable() {
  const records = getFilteredRecords();

  if (!records.length) {
    els.recordsTableBody.innerHTML = `<tr><td colspan="8" class="empty-state">没有匹配的记录。</td></tr>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  records.forEach((record) => {
    const row = els.recordRowTemplate.content.firstElementChild.cloneNode(true);
    row.dataset.id = record.id;
    row.querySelector('[data-key="date"]').textContent = record.date;
    row.querySelector('[data-key="type"]').innerHTML = `<span class="type-${record.type}">${record.type === "income" ? "收入" : "支出"}</span>`;
    row.querySelector('[data-key="category"]').textContent = getCategoryLabel(record.category);
    row.querySelector('[data-key="amount"]').textContent = formatCurrency(record.amount);
    row.querySelector('[data-key="paymentMethod"]').textContent = record.paymentMethod;
    row.querySelector('[data-key="member"]').textContent = record.member;
    row.querySelector('[data-key="note"]').textContent = record.note || "-";
    fragment.appendChild(row);
  });

  els.recordsTableBody.innerHTML = "";
  els.recordsTableBody.appendChild(fragment);
}

function getFilteredRecords() {
  const searchText = els.searchText.value.trim().toLowerCase();

  return state.records.filter((record) => {
    const matchMonth = !els.filterMonth.value || record.date.startsWith(els.filterMonth.value);
    const matchType = els.filterType.value === "all" || record.type === els.filterType.value;
    const matchCategory = els.filterCategory.value === "all" || record.category === els.filterCategory.value;
    const haystack = `${record.note} ${record.member} ${record.paymentMethod}`.toLowerCase();
    const matchSearch = !searchText || haystack.includes(searchText);
    return matchMonth && matchType && matchCategory && matchSearch;
  });
}

function exportCsv() {
  const records = getFilteredRecords();
  if (!records.length) {
    window.alert("当前没有可导出的记录。");
    return;
  }

  const headers = ["日期", "类型", "分类", "金额", "支付方式", "家庭成员", "备注"];
  const lines = records.map((record) =>
    [record.date, record.type === "income" ? "收入" : "支出", getCategoryLabel(record.category), record.amount, record.paymentMethod, record.member, record.note]
      .map(escapeCsv)
      .join(",")
  );
  const csv = [headers.join(","), ...lines].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `家庭开销记录-${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function seedDemoData() {
  const month = getMonthKey(new Date());
  state.records = [
    { id: crypto.randomUUID(), date: `${month}-03`, type: "income", category: "salary", amount: 18000, paymentMethod: "银行卡", member: "全家", note: "本月工资" },
    { id: crypto.randomUUID(), date: `${month}-04`, type: "expense", category: "housing", amount: 5200, paymentMethod: "银行卡", member: "全家", note: "房租和物业" },
    { id: crypto.randomUUID(), date: `${month}-06`, type: "expense", category: "utilities", amount: 486, paymentMethod: "支付宝", member: "全家", note: "水电燃气" },
    { id: crypto.randomUUID(), date: `${month}-08`, type: "expense", category: "groceries", amount: 1280, paymentMethod: "微信", member: "妈妈", note: "超市采购" },
    { id: crypto.randomUUID(), date: `${month}-10`, type: "expense", category: "travel", amount: 2350, paymentMethod: "支付宝", member: "全家", note: "周末短途旅行" },
    { id: crypto.randomUUID(), date: `${month}-12`, type: "expense", category: "dining", amount: 368, paymentMethod: "微信", member: "爸爸", note: "家庭聚餐" },
    { id: crypto.randomUUID(), date: `${month}-16`, type: "expense", category: "transport", amount: 420, paymentMethod: "支付宝", member: "爸爸", note: "加油和停车" },
    { id: crypto.randomUUID(), date: `${month}-18`, type: "expense", category: "education", amount: 980, paymentMethod: "银行卡", member: "孩子", note: "兴趣班费用" }
  ];
  saveState();
  render();
}

function resetAllData() {
  const confirmed = window.confirm("确定要清空所有记录和预算吗？");
  if (!confirmed) return;

  state.records = [];
  state.budgets = Object.fromEntries(categories.map((item) => [item.value, item.budget]));
  saveState();
  render();
}

function getCategoryTotals(records) {
  return records.reduce((map, record) => {
    map.set(record.category, (map.get(record.category) || 0) + record.amount);
    return map;
  }, new Map());
}

function getCategoryLabel(value) {
  return categories.find((item) => item.value === value)?.label || value;
}

function sumAmounts(records) {
  return records.reduce((sum, record) => sum + Number(record.amount || 0), 0);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2
  }).format(Number(value || 0));
}

function getMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getRecentMonthKeys(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const current = new Date(now.getFullYear(), now.getMonth() - (count - index - 1), 1);
    return getMonthKey(current);
  });
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}
