/**
 * DuitKu - Financial Tracker 24 Jam
 * Application Core Logic
 */

// --- Category definitions with icons and colors ---
const CATEGORIES = {
    expense: [
        { id: 'food', name: 'Makanan & Minuman', icon: 'utensils', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
        { id: 'transport', name: 'Transportasi', icon: 'car', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
        { id: 'shopping', name: 'Belanja', icon: 'shopping-bag', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' },
        { id: 'entertainment', name: 'Hiburan & Game', icon: 'gamepad-2', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.15)' },
        { id: 'bills', name: 'Tagihan & Pulsa', icon: 'credit-card', color: '#eab308', bg: 'rgba(234, 179, 8, 0.15)' },
        { id: 'health', name: 'Kesehatan', icon: 'heart-pulse', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
        { id: 'other_expense', name: 'Lain-lain', icon: 'help-circle', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' }
    ],
    income: [
        { id: 'salary', name: 'Gaji Bulanan', icon: 'briefcase', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
        { id: 'freelance', name: 'Freelance & Side', icon: 'laptop', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
        { id: 'investment', name: 'Investasi & Bunga', icon: 'trending-up', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
        { id: 'gift', name: 'Hadiah & Bonus', icon: 'gift', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)' },
        { id: 'other_income', name: 'Lain-lain', icon: 'plus-circle', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' }
    ]
};

// --- Application State ---
let state = {
    transactions: [],
    dailyBudget: 150000,
    theme: 'dark',
    selectedDate: '',
    editingId: null
};

// --- DOM Elements ---
const elements = {
    datePicker: document.getElementById('current-date-picker'),
    themeToggle: document.getElementById('theme-toggle'),
    totalBalance: document.getElementById('total-balance'),
    totalIncome: document.getElementById('total-income'),
    totalExpense: document.getElementById('total-expense'),
    
    // Budget
    budgetSpent: document.getElementById('budget-spent'),
    budgetLimitDisplay: document.getElementById('budget-limit-display'),
    btnEditBudget: document.getElementById('btn-edit-budget'),
    budgetProgressBar: document.getElementById('budget-progress-bar'),
    budgetPercentage: document.getElementById('budget-percentage'),
    budgetWarningText: document.getElementById('budget-warning-text'),
    
    // Form
    transactionForm: document.getElementById('transaction-form'),
    typeExpense: document.getElementById('type-expense'),
    typeIncome: document.getElementById('type-income'),
    transTitle: document.getElementById('trans-title'),
    transAmount: document.getElementById('trans-amount'),
    transTime: document.getElementById('trans-time'),
    transCategory: document.getElementById('trans-category'),
    btnSubmitTransaction: document.getElementById('btn-submit-transaction'),
    quickButtons: document.querySelectorAll('.btn-quick'),
    
    // List & Controls
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnResetData: document.getElementById('btn-reset-data'),
    searchInput: document.getElementById('search-input'),
    filterCategorySelect: document.getElementById('filter-category-select'),
    filterChips: document.querySelectorAll('.filter-chips .chip'),
    transactionListContainer: document.getElementById('transaction-list-container'),
    
    // Budget Modal
    budgetModal: document.getElementById('budget-modal'),
    newBudgetInput: document.getElementById('new-budget-input'),
    btnSaveBudget: document.getElementById('btn-save-budget'),
    btnCancelBudgetModal: document.getElementById('btn-cancel-budget-modal'),
    btnCloseBudgetModal: document.getElementById('btn-close-budget-modal'),
};

// Global chart variable
let hourlyChartInstance = null;
let currentFilterType = 'all';

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Set default date to today (local time)
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    state.selectedDate = `${year}-${month}-${day}`;
    elements.datePicker.value = state.selectedDate;

    // Load data from LocalStorage
    loadLocalStorage();

    // Set initial theme
    document.body.className = state.theme === 'dark' ? 'dark-theme' : 'light-theme';

    // Populate default category option (Expense)
    populateCategories('expense');
    populateFilterCategories();

    // Set default transaction input time to current time
    resetTimeInput();

    // Attach Event Listeners
    setupEventListeners();

    // Initial render
    updateUI();
});

// --- Helper: Format Currency to Indonesian Rupiah ---
function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// --- Helper: Get default local time HH:MM ---
function resetTimeInput() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    elements.transTime.value = `${hours}:${minutes}`;
}

// --- LocalStorage functions ---
function saveLocalStorage() {
    localStorage.setItem('duitku_transactions', JSON.stringify(state.transactions));
    localStorage.setItem('duitku_daily_budget', state.dailyBudget.toString());
    localStorage.setItem('duitku_theme', state.theme);
}

function loadLocalStorage() {
    const localTrans = localStorage.getItem('duitku_transactions');
    if (localTrans) {
        state.transactions = JSON.parse(localTrans);
    } else {
        // Sample data for standard onboarding
        state.transactions = getOnboardingData();
    }

    const localBudget = localStorage.getItem('duitku_daily_budget');
    if (localBudget) {
        state.dailyBudget = parseInt(localBudget, 10);
    }

    const localTheme = localStorage.getItem('duitku_theme');
    if (localTheme) {
        state.theme = localTheme;
    }
}

// Default dummy transactions for onboarding
function getOnboardingData() {
    const todayStr = state.selectedDate;
    return [
        {
            id: 'sample-1',
            title: 'Gaji Bulanan Pekerjaan',
            amount: 3500000,
            type: 'income',
            category: 'salary',
            time: '09:00',
            date: todayStr
        },
        {
            id: 'sample-2',
            title: 'Makan Pagi Bubur Ayam',
            amount: 15000,
            type: 'expense',
            category: 'food',
            time: '08:30',
            date: todayStr
        },
        {
            id: 'sample-3',
            title: 'Kopi Susu Senja',
            amount: 28000,
            type: 'expense',
            category: 'food',
            time: '15:15',
            date: todayStr
        },
        {
            id: 'sample-4',
            title: 'Bensin Motor',
            amount: 25000,
            type: 'expense',
            category: 'transport',
            time: '18:45',
            date: todayStr
        }
    ];
}

// --- Populating Dropdowns ---
function populateCategories(type) {
    elements.transCategory.innerHTML = '<option value="" disabled selected>Pilih Kategori</option>';
    CATEGORIES[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        elements.transCategory.appendChild(option);
    });
}

function populateFilterCategories() {
    // Save current selected filter value if any
    const currentValue = elements.filterCategorySelect.value;
    
    elements.filterCategorySelect.innerHTML = '<option value="all">Semua Kategori</option>';
    
    // Combine all unique categories
    const allCats = [...CATEGORIES.expense, ...CATEGORIES.income];
    const uniqueCats = [];
    const map = new Map();
    for (const item of allCats) {
        if(!map.has(item.id)){
            map.set(item.id, true);
            uniqueCats.push(item);
        }
    }

    uniqueCats.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        elements.filterCategorySelect.appendChild(option);
    });

    if (currentValue && [...elements.filterCategorySelect.options].some(opt => opt.value === currentValue)) {
        elements.filterCategorySelect.value = currentValue;
    }
}

// --- UI Rendering Updates ---
function updateUI() {
    // 1. Get transactions for selected date
    const dateFilteredTrans = state.transactions.filter(t => t.date === state.selectedDate);

    // 2. Calculations
    let incomeSum = 0;
    let expenseSum = 0;

    dateFilteredTrans.forEach(t => {
        const amt = parseInt(t.amount, 10) || 0;
        if (t.type === 'income') {
            incomeSum += amt;
        } else {
            expenseSum += amt;
        }
    });

    const netBalance = incomeSum - expenseSum;

    // 3. Render Dashboard Metric Cards
    elements.totalIncome.textContent = formatRupiah(incomeSum);
    elements.totalExpense.textContent = formatRupiah(expenseSum);
    elements.totalBalance.textContent = formatRupiah(netBalance);

    // Styling negative balance if applicable
    if (netBalance < 0) {
        elements.totalBalance.style.color = 'var(--danger)';
    } else {
        elements.totalBalance.style.color = '';
    }

    // 4. Render Budget Progress Bar
    elements.budgetSpent.textContent = formatRupiah(expenseSum);
    elements.budgetLimitDisplay.innerHTML = `${formatRupiah(state.dailyBudget)} <i class="lucide-edit-3" data-lucide="edit-3"></i>`;
    lucide.createIcons(); // render dynamic icons

    const budgetPercent = state.dailyBudget > 0 ? Math.min(Math.round((expenseSum / state.dailyBudget) * 100), 100) : 0;
    elements.budgetPercentage.textContent = `Persentase terpakai: ${budgetPercent}%`;
    elements.budgetProgressBar.style.width = `${budgetPercent}%`;

    // Apply color warning limits
    elements.budgetProgressBar.className = 'progress-bar'; // reset
    elements.budgetWarningText.textContent = '';
    elements.budgetWarningText.className = 'warning-text';

    if (expenseSum >= state.dailyBudget) {
        elements.budgetProgressBar.classList.add('limit-danger');
        const excess = expenseSum - state.dailyBudget;
        elements.budgetWarningText.textContent = `Batas terlampaui: +${formatRupiah(excess)}!`;
        elements.budgetWarningText.classList.add('alert');
    } else if (budgetPercent >= 75) {
        elements.budgetProgressBar.classList.add('limit-warning');
        elements.budgetWarningText.textContent = 'Mendekati batas anggaran harian!';
        elements.budgetWarningText.style.color = 'var(--warning)';
    } else {
        elements.budgetWarningText.style.color = 'var(--text-secondary)';
    }

    // 5. Render Transaction list with search & filters applied
    renderTransactionTimeline(dateFilteredTrans);

    // 6. Draw / Update Chart
    renderChart(dateFilteredTrans);
}

// --- Timeline Render (List) ---
function renderTransactionTimeline(transactions) {
    elements.transactionListContainer.innerHTML = '';

    // Apply Filters
    const searchQuery = elements.searchInput.value.toLowerCase().trim();
    const categoryQuery = elements.filterCategorySelect.value;

    let filtered = transactions.filter(t => {
        // Filter by text search
        const matchesSearch = t.title.toLowerCase().includes(searchQuery);
        // Filter by chip (income/expense/all)
        const matchesType = currentFilterType === 'all' || t.type === currentFilterType;
        // Filter by Category dropdown
        const matchesCat = categoryQuery === 'all' || t.category === categoryQuery;

        return matchesSearch && matchesType && matchesCat;
    });

    // Sort by time descending (newest at top)
    filtered.sort((a, b) => b.time.localeCompare(a.time));

    if (filtered.length === 0) {
        elements.transactionListContainer.innerHTML = `
            <div class="empty-state">
                <i data-lucide="clipboard-x" class="empty-icon"></i>
                <p>Tidak ada transaksi ditemukan.</p>
                <span class="empty-sub">Sesuaikan filter atau tambahkan transaksi baru.</span>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    filtered.forEach(t => {
        // Find category styling info
        const categoryList = t.type === 'income' ? CATEGORIES.income : CATEGORIES.expense;
        const catInfo = categoryList.find(c => c.id === t.category) || {
            name: 'Lain-lain',
            icon: 'help-circle',
            color: '#64748b',
            bg: 'rgba(100, 116, 139, 0.15)'
        };

        const item = document.createElement('div');
        item.className = 'transaction-item';
        item.setAttribute('data-id', t.id);

        const amountSign = t.type === 'income' ? '+' : '-';
        const amountClass = t.type === 'income' ? 'income' : 'expense';

        item.innerHTML = `
            <div class="item-left">
                <div class="category-badge" style="background-color: ${catInfo.bg}; color: ${catInfo.color};">
                    <i data-lucide="${catInfo.icon}"></i>
                </div>
                <div class="item-details">
                    <h4>${escapeHtml(t.title)}</h4>
                    <div class="item-meta">
                        <span class="meta-time">${t.time}</span>
                        <span class="meta-category" style="color: ${catInfo.color};">${catInfo.name}</span>
                    </div>
                </div>
            </div>
            <div class="item-right">
                <span class="item-amount ${amountClass}">${amountSign} ${formatRupiah(t.amount)}</span>
                <div class="item-actions">
                    <button class="btn-action-icon btn-edit" title="Edit Transaksi" onclick="editTransaction('${t.id}')">
                        <i data-lucide="edit-2"></i>
                    </button>
                    <button class="btn-action-icon btn-delete" title="Hapus Transaksi" onclick="deleteTransaction('${t.id}')">
                        <i data-lucide="trash"></i>
                    </button>
                </div>
            </div>
        `;

        elements.transactionListContainer.appendChild(item);
    });

    // Trigger Lucide to render newly injected icons
    lucide.createIcons();
}

// --- Escape HTML for security ---
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// --- Chart Rendering (Chart.js) ---
function renderChart(dateTransactions) {
    const ctx = document.getElementById('hourly-chart').getContext('2d');
    
    // Group transactions into 2-hour slots for better visual granularity (e.g. 0-2, 2-4, ...)
    // Or do hourly points (0 to 23)
    const hourlyIncome = Array(24).fill(0);
    const hourlyExpense = Array(24).fill(0);

    dateTransactions.forEach(t => {
        // Parse hour
        if (t.time) {
            const hour = parseInt(t.time.split(':')[0], 10);
            if (hour >= 0 && hour < 24) {
                const amt = parseInt(t.amount, 10) || 0;
                if (t.type === 'income') {
                    hourlyIncome[hour] += amt;
                } else {
                    hourlyExpense[hour] += amt;
                }
            }
        }
    });

    // Labels for X-axis (Hours format: 00:00, 01:00, etc)
    const labels = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

    // Determine grid and text color based on active theme
    const isDark = document.body.classList.contains('dark-theme');
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(99, 102, 241, 0.05)';
    const textColor = isDark ? '#94a3b8' : '#475569';
    
    const chartData = {
        labels: labels,
        datasets: [
            {
                label: 'Pemasukan',
                data: hourlyIncome,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderWidth: 2.5,
                tension: 0.35,
                fill: true,
                pointRadius: 2,
                pointHoverRadius: 6
            },
            {
                label: 'Pengeluaran',
                data: hourlyExpense,
                borderColor: '#f43f5e',
                backgroundColor: 'rgba(244, 63, 94, 0.1)',
                borderWidth: 2.5,
                tension: 0.35,
                fill: true,
                pointRadius: 2,
                pointHoverRadius: 6
            }
        ]
    };

    if (hourlyChartInstance) {
        // Update existing chart
        hourlyChartInstance.data = chartData;
        hourlyChartInstance.options.scales.x.grid.color = gridColor;
        hourlyChartInstance.options.scales.y.grid.color = gridColor;
        hourlyChartInstance.options.scales.x.ticks.color = textColor;
        hourlyChartInstance.options.scales.y.ticks.color = textColor;
        hourlyChartInstance.options.plugins.legend.labels.color = textColor;
        hourlyChartInstance.update();
    } else {
        // Create new chart
        hourlyChartInstance = new Chart(ctx, {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: textColor,
                            boxWidth: 12,
                            padding: 15,
                            font: {
                                family: 'Plus Jakarta Sans',
                                weight: 600,
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        titleColor: isDark ? '#f8fafc' : '#0f172a',
                        bodyColor: isDark ? '#cbd5e1' : '#475569',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 10,
                        titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
                        bodyFont: { family: 'Plus Jakarta Sans' },
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += formatRupiah(context.parsed.y);
                                }
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            color: textColor,
                            font: { family: 'Plus Jakarta Sans', size: 10 },
                            maxTicksLimit: 8
                        }
                    },
                    y: {
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            color: textColor,
                            font: { family: 'Plus Jakarta Sans', size: 10 },
                            callback: function(value) {
                                if (value >= 1000000) {
                                    return 'Rp ' + (value / 1000000) + 'jt';
                                } else if (value >= 1000) {
                                    return 'Rp ' + (value / 1000) + 'rb';
                                }
                                return 'Rp ' + value;
                            }
                        }
                    }
                }
            }
        });
    }
}

// --- Event Listeners setup ---
function setupEventListeners() {
    // 1. Date selector change
    elements.datePicker.addEventListener('change', (e) => {
        state.selectedDate = e.target.value;
        cancelEditState();
        updateUI();
    });

    // 2. Theme Toggle Click
    elements.themeToggle.addEventListener('click', () => {
        if (state.theme === 'dark') {
            state.theme = 'light';
            document.body.className = 'light-theme';
        } else {
            state.theme = 'dark';
            document.body.className = 'dark-theme';
        }
        saveLocalStorage();
        updateUI(); // Re-render triggers chart updates with correct colors
    });

    // 3. Form Type Toggle (Income / Expense)
    elements.typeExpense.addEventListener('change', () => {
        populateCategories('expense');
    });

    elements.typeIncome.addEventListener('change', () => {
        populateCategories('income');
    });

    // 4. Quick Nominas click helper
    elements.quickButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const currentAmount = parseInt(elements.transAmount.value, 10) || 0;
            const quickValue = parseInt(btn.getAttribute('data-amount'), 10);
            elements.transAmount.value = currentAmount + quickValue;
        });
    });

    // 5. Submit transaction (Add / Update)
    elements.transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const title = elements.transTitle.value.trim();
        const amount = parseInt(elements.transAmount.value, 10);
        const time = elements.transTime.value;
        const category = elements.transCategory.value;
        const type = elements.typeIncome.checked ? 'income' : 'expense';

        if (!title || isNaN(amount) || amount <= 0 || !time || !category) {
            alert('Harap isi semua kolom dengan benar!');
            return;
        }

        if (state.editingId) {
            // EDIT MODE
            const idx = state.transactions.findIndex(t => t.id === state.editingId);
            if (idx !== -1) {
                state.transactions[idx] = {
                    ...state.transactions[idx],
                    title,
                    amount,
                    time,
                    category,
                    type,
                    date: state.selectedDate // keep aligned with current sheet
                };
            }
            cancelEditState();
        } else {
            // ADD MODE
            const newTrans = {
                id: 'trans-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                title,
                amount,
                type,
                category,
                time,
                date: state.selectedDate
            };
            state.transactions.push(newTrans);
        }

        saveLocalStorage();
        elements.transactionForm.reset();
        resetTimeInput();
        
        // Ensure default selected categories are re-filled properly depending on active form radio
        populateCategories(elements.typeIncome.checked ? 'income' : 'expense');
        
        updateUI();
    });

    // 6. Search input typing
    elements.searchInput.addEventListener('input', () => {
        // Redraw list immediately on search query change
        const dateFilteredTrans = state.transactions.filter(t => t.date === state.selectedDate);
        renderTransactionTimeline(dateFilteredTrans);
    });

    // 7. Category filter select change
    elements.filterCategorySelect.addEventListener('change', () => {
        const dateFilteredTrans = state.transactions.filter(t => t.date === state.selectedDate);
        renderTransactionTimeline(dateFilteredTrans);
    });

    // 8. Filter Chips (All, Expense, Income)
    elements.filterChips.forEach(chip => {
        chip.addEventListener('click', (e) => {
            elements.filterChips.forEach(c => c.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentFilterType = e.currentTarget.getAttribute('data-filter');
            
            const dateFilteredTrans = state.transactions.filter(t => t.date === state.selectedDate);
            renderTransactionTimeline(dateFilteredTrans);
        });
    });

    // 9. Export CSV
    elements.btnExportCsv.addEventListener('click', () => {
        exportToCSV();
    });

    // 10. Reset data for selected date
    elements.btnResetData.addEventListener('click', () => {
        const confirmMsg = `Hapus semua catatan keuangan pada tanggal ${state.selectedDate}?`;
        if (confirm(confirmMsg)) {
            // Keep transactions that do NOT belong to this date
            state.transactions = state.transactions.filter(t => t.date !== state.selectedDate);
            saveLocalStorage();
            cancelEditState();
            updateUI();
        }
    });

    // 11. Modal controllers for Daily Budget
    elements.btnEditBudget.addEventListener('click', () => {
        elements.newBudgetInput.value = state.dailyBudget;
        elements.budgetModal.classList.add('active');
        elements.newBudgetInput.focus();
    });

    const closeModal = () => {
        elements.budgetModal.classList.remove('active');
    };

    elements.btnCloseBudgetModal.addEventListener('click', closeModal);
    elements.btnCancelBudgetModal.addEventListener('click', closeModal);
    elements.budgetModal.addEventListener('click', (e) => {
        if (e.target === elements.budgetModal) closeModal();
    });

    elements.btnSaveBudget.addEventListener('click', () => {
        const newBudgetVal = parseInt(elements.newBudgetInput.value, 10);
        if (isNaN(newBudgetVal) || newBudgetVal < 0) {
            alert('Nilai batas harian harus berupa angka valid!');
            return;
        }
        state.dailyBudget = newBudgetVal;
        saveLocalStorage();
        closeModal();
        updateUI();
    });
}

// --- Edit Transaction Entry Trigger ---
window.editTransaction = function(id) {
    const t = state.transactions.find(item => item.id === id);
    if (!t) return;

    state.editingId = id;
    
    // Set form contents
    elements.transTitle.value = t.title;
    elements.transAmount.value = t.amount;
    elements.transTime.value = t.time;
    
    // Set radio buttons and categories
    if (t.type === 'income') {
        elements.typeIncome.checked = true;
        populateCategories('income');
    } else {
        elements.typeExpense.checked = true;
        populateCategories('expense');
    }
    
    elements.transCategory.value = t.category;
    
    // Change submit button appearance to editing mode
    elements.btnSubmitTransaction.innerHTML = `<i data-lucide="edit-3"></i> Perbarui Transaksi`;
    elements.btnSubmitTransaction.style.background = 'var(--warning)';
    elements.btnSubmitTransaction.style.boxShadow = '0 4px 14px rgba(245, 158, 11, 0.3)';
    lucide.createIcons();

    // Scroll form into view on smaller viewports
    elements.transactionForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

function cancelEditState() {
    state.editingId = null;
    elements.transactionForm.reset();
    resetTimeInput();
    
    // Reset form elements
    elements.typeExpense.checked = true;
    populateCategories('expense');

    elements.btnSubmitTransaction.innerHTML = `<i data-lucide="check-circle-2"></i> Simpan Transaksi`;
    elements.btnSubmitTransaction.style.background = '';
    elements.btnSubmitTransaction.style.boxShadow = '';
    lucide.createIcons();
}

// --- Delete Transaction Trigger ---
window.deleteTransaction = function(id) {
    const itemEl = document.querySelector(`.transaction-item[data-id="${id}"]`);
    
    if (itemEl) {
        // Animate removal
        itemEl.style.transform = 'scale(0.9) translateX(30px)';
        itemEl.style.opacity = '0';
        
        setTimeout(() => {
            state.transactions = state.transactions.filter(t => t.id !== id);
            saveLocalStorage();
            
            if (state.editingId === id) {
                cancelEditState();
            }
            
            updateUI();
        }, 250);
    }
};

// --- Export to CSV Generator ---
function exportToCSV() {
    const dateFilteredTrans = state.transactions.filter(t => t.date === state.selectedDate);
    
    if (dateFilteredTrans.length === 0) {
        alert('Tidak ada transaksi untuk diekspor pada tanggal ini!');
        return;
    }

    // CSV Header row
    let csvContent = 'Waktu,Kategori,Deskripsi,Tipe,Nominal (Rp)\n';
    
    // Sort transactions chronologically
    const sorted = [...dateFilteredTrans].sort((a,b) => a.time.localeCompare(b.time));

    sorted.forEach(t => {
        const catList = t.type === 'income' ? CATEGORIES.income : CATEGORIES.expense;
        const catObj = catList.find(c => c.id === t.category) || { name: 'Lain-lain' };
        
        const typeName = t.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        // Clean commas from title if any to prevent columns splitting
        const cleanTitle = t.title.replace(/,/g, ' ');
        
        csvContent += `${t.time},${catObj.name},${cleanTitle},${typeName},${t.amount}\n`;
    });

    // Generate blob download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `DuitKu_Laporan_${state.selectedDate}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
