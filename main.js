// =====================
// STATE
// =====================
let transactions = JSON.parse(localStorage.getItem('spendly-data')) || [
  { id: 1, desc: 'Salary', amount: 25000, type: 'income', cat: 'income', date: '2026-04-01' },
  { id: 2, desc: 'Lunch at canteen', amount: 120, type: 'expense', cat: 'food', date: '2026-04-02' },
  { id: 3, desc: 'Bus pass', amount: 500, type: 'expense', cat: 'transport', date: '2026-04-03' },
  { id: 4, desc: 'Movie tickets', amount: 350, type: 'expense', cat: 'entertainment', date: '2026-04-04' },
  { id: 5, desc: 'Groceries', amount: 800, type: 'expense', cat: 'shopping', date: '2026-04-05' },
  { id: 6, desc: 'Medicines', amount: 250, type: 'expense', cat: 'health', date: '2026-04-06' },
  { id: 7, desc: 'Freelance work', amount: 5000, type: 'income', cat: 'income', date: '2026-04-06' },
];
let nextId = Math.max(...transactions.map(t => t.id), 0) + 1;
let currentMonth = new Date();
let activeCategory = 'all';
let activeType = 'expense';
let donutChart, barChart;

const catEmoji = { food: '🍔', transport: '🚌', entertainment: '🎮', shopping: '🛍️', health: '💊', income: '💰', other: '📦' };
const catColors = { food: '#f59e0b', transport: '#3b82f6', entertainment: '#8b5cf6', shopping: '#ec4899', health: '#10b981', income: '#10b981', other: '#6b7280' };

// =====================
// SAVE
// =====================
function save() { localStorage.setItem('spendly-data', JSON.stringify(transactions)); }

// =====================
// FILTER BY MONTH
// =====================
function getMonthTx() {
  return transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === currentMonth.getMonth() && d.getFullYear() === currentMonth.getFullYear();
  });
}

// =====================
// RENDER
// =====================
function render() {
  const monthTx = getMonthTx();
  const filtered = activeCategory === 'all' ? monthTx : monthTx.filter(t => t.cat === activeCategory);

  const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;
  const rate = income === 0 ? 0 : Math.round(((income - expense) / income) * 100);

  document.getElementById('total-income').textContent = '₹' + income.toLocaleString('en-IN');
  document.getElementById('total-expense').textContent = '₹' + expense.toLocaleString('en-IN');
  document.getElementById('total-balance').textContent = '₹' + balance.toLocaleString('en-IN');
  document.getElementById('savings-rate').textContent = rate + '%';

  // Month label
  document.getElementById('current-month').textContent = currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  // Transaction list
  const list = document.getElementById('transactions-list');
  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty-msg">No transactions found 💸</div>';
  } else {
    list.innerHTML = [...filtered].reverse().map(t => `
      <div class="tx-item">
        <div class="tx-icon cat-${t.cat}">${catEmoji[t.cat] || '📦'}</div>
        <div class="tx-info">
          <div class="tx-desc">${t.desc}</div>
          <div class="tx-meta">${new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${t.cat}</div>
        </div>
        <div class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '-'}₹${t.amount.toLocaleString('en-IN')}</div>
        <button class="tx-delete" data-id="${t.id}">✕</button>
      </div>
    `).join('');

    list.querySelectorAll('.tx-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        transactions = transactions.filter(t => t.id !== parseInt(btn.dataset.id));
        save(); render();
      });
    });
  }

  updateCharts(monthTx);
}

// =====================
// CHARTS
// =====================
function updateCharts(monthTx) {
  const expenses = monthTx.filter(t => t.type === 'expense');
  const cats = {};
  expenses.forEach(t => { cats[t.cat] = (cats[t.cat] || 0) + t.amount; });

  const labels = Object.keys(cats);
  const data = Object.values(cats);
  const colors = labels.map(l => catColors[l] || '#6b7280');

  // Donut
  if (donutChart) donutChart.destroy();
  const donutCtx = document.getElementById('donut-chart').getContext('2d');
  donutChart = new Chart(donutCtx, {
    type: 'doughnut',
    data: { labels: labels.map(l => catEmoji[l] + ' ' + l), datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
    options: {
      cutout: '70%', plugins: { legend: { position: 'bottom', labels: { font: { family: 'Outfit', size: 11 }, padding: 8, color: '#6b7280', boxWidth: 10 } } },
      responsive: true, maintainAspectRatio: true,
    }
  });

  // Bar chart — last 6 months
  const barLabels = [];
  const barIncome = [];
  const barExpense = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
    barLabels.push(d.toLocaleDateString('en-IN', { month: 'short' }));
    const mTx = transactions.filter(t => { const td = new Date(t.date); return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear(); });
    barIncome.push(mTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0));
    barExpense.push(mTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0));
  }

  if (barChart) barChart.destroy();
  const barCtx = document.getElementById('bar-chart').getContext('2d');
  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: barLabels,
      datasets: [
        { label: 'Income', data: barIncome, backgroundColor: '#10b981', borderRadius: 6 },
        { label: 'Expense', data: barExpense, backgroundColor: '#ef4444', borderRadius: 6 },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { labels: { font: { family: 'Outfit', size: 10 }, color: '#6b7280', boxWidth: 10 } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#6b7280', font: { size: 10 } } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { color: '#6b7280', font: { size: 10 }, callback: v => '₹' + (v >= 1000 ? (v/1000).toFixed(0) + 'k' : v) } }
      }
    }
  });
}

// =====================
// MONTH NAV
// =====================
document.getElementById('prev-month').addEventListener('click', () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  render();
});
document.getElementById('next-month').addEventListener('click', () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  render();
});

// =====================
// CATEGORY FILTERS
// =====================
document.querySelectorAll('.cf-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cf-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    render();
  });
});

// =====================
// MODAL
// =====================
document.getElementById('open-modal').addEventListener('click', () => {
  document.getElementById('t-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('modal-overlay').classList.add('open');
});
document.getElementById('close-modal').addEventListener('click', () => document.getElementById('modal-overlay').classList.remove('open'));
document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target.id === 'modal-overlay') document.getElementById('modal-overlay').classList.remove('open'); });

document.querySelectorAll('.type-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeType = btn.dataset.type;
    document.getElementById('cat-group').style.display = activeType === 'income' ? 'none' : 'block';
  });
});

document.getElementById('submit-t').addEventListener('click', () => {
  const desc = document.getElementById('t-desc').value.trim();
  const amount = parseFloat(document.getElementById('t-amount').value);
  if (!desc || !amount || amount <= 0) { alert('Please fill in description and a valid amount!'); return; }
  transactions.push({
    id: nextId++,
    desc,
    amount,
    type: activeType,
    cat: activeType === 'income' ? 'income' : document.getElementById('t-cat').value,
    date: document.getElementById('t-date').value || new Date().toISOString().split('T')[0],
  });
  save(); render();
  document.getElementById('modal-overlay').classList.remove('open');
  document.getElementById('t-desc').value = '';
  document.getElementById('t-amount').value = '';
});

// =====================
// INIT
// =====================
render();
