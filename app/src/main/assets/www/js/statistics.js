
document.addEventListener("DOMContentLoaded", () => {

    const buttons = document.querySelectorAll(".period-button");

    const loading = document.getElementById("statisticsLoading");
    const content = document.getElementById("statisticsContent");
    const error = document.getElementById("statisticsError");

    const monthlyChart = document.getElementById("monthlyChart");
    const periodLabel = document.getElementById("periodLabel");

    const totalIncomeElement = document.getElementById("totalIncome");
    const totalExpenseElement = document.getElementById("totalExpense");
    const netBalanceElement = document.getElementById("netBalance");

    const donutChart = document.getElementById("donutChart");
    const donutTotal = document.getElementById("donutTotal");
    const donutLegend = document.getElementById("donutLegend");

    const insightsContainer = document.getElementById("insightsContainer");

    let transactions = [];
    let currentPeriod = "month";
    let currentCurrency = "TND";
    let statisticsLoaded = false;

    const categoryColors = [
        "#159957",
        "#66bb91",
        "#e5a13b",
        "#6b9fd3",
        "#b17ac9",
        "#e07855",
        "#5b9ea6",
        "#9b9b9b"
    ];

    const monthNames = [
        "Janv.", "Févr.", "Mars", "Avr.",
        "Mai", "Juin", "Juil.", "Août",
        "Sept.", "Oct.", "Nov.", "Déc."
    ];

    // --------------------------------------------------
    // FORMATAGE
    // --------------------------------------------------

    function formatMoney(value) {
        const amount = Number(value || 0);

        try {
            return new Intl.NumberFormat("fr-FR", {
                style: "currency",
                currency: currentCurrency,
                minimumFractionDigits: currentCurrency === "TND" ? 3 : 2,
                maximumFractionDigits: currentCurrency === "TND" ? 3 : 2
            }).format(amount);
        } catch (exception) {
            return `${amount.toFixed(3)} TND`;
        }
    }

    function normalizeText(value) {
        return String(value || "")
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function getAmount(transaction) {
        const amount = Number(transaction.amount);
        return Number.isFinite(amount) ? Math.abs(amount) : 0;
    }

    function getTransactionType(transaction) {
        const type = normalizeText(transaction.type);

        if (["revenu", "income", "revenue"].includes(type)) {
            return "income";
        }

        if (["depense", "expense"].includes(type)) {
            return "expense";
        }

        return null;
    }

    function getTransactionDate(transaction) {
        const value = transaction.date;

        if (value instanceof Date) {
            return value;
        }

        if (typeof value === "number") {
            const milliseconds = value < 1000000000000
                ? value * 1000
                : value;

            const date = new Date(milliseconds);

            return Number.isNaN(date.getTime()) ? null : date;
        }

        if (typeof value === "string") {
            const date = new Date(value);

            return Number.isNaN(date.getTime()) ? null : date;
        }

        if (value && typeof value === "object") {
            if (typeof value.seconds === "number") {
                return new Date(value.seconds * 1000);
            }

            if (typeof value.toDate === "function") {
                return value.toDate();
            }
        }

        return null;
    }

    // --------------------------------------------------
    // CHARGEMENT DE LA DEVISE
    // --------------------------------------------------

    window.onProfileLoaded = function (success, profile, message) {

        if (!success || !profile) {
            console.warn("Impossible de charger la devise du profil :", message);
            return;
        }

        const currency = profile.currency || "TND";

        currentCurrency = currency;

        // Actualiser les statistiques avec la nouvelle devise.
        if (statisticsLoaded) {
            renderStatistics();
        }
    };

    function loadCurrency() {
        if (
            window.StudentBudget &&
            typeof window.StudentBudget.getProfile === "function"
        ) {
            window.StudentBudget.getProfile();
        }
    }

    // --------------------------------------------------
    // GESTION DES PERIODES
    // --------------------------------------------------

    function getPeriodDates(period) {
        const now = new Date();

        const start = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        const end = new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            1
        );

        if (period === "quarter") {
            start.setMonth(start.getMonth() - 2);
        }

        if (period === "year") {
            start.setMonth(0);
        }

        return { start, end, now };
    }

    function getPeriodLabel(period, now) {
        const monthFormatter = new Intl.DateTimeFormat("fr-FR", {
            month: "long",
            year: "numeric"
        });

        if (period === "month") {
            return monthFormatter.format(now);
        }

        if (period === "quarter") {
            const start = new Date(
                now.getFullYear(),
                now.getMonth() - 2,
                1
            );

            return `${monthFormatter.format(start)} – ${monthFormatter.format(now)}`;
        }

        return `Année ${now.getFullYear()}`;
    }

    function filterTransactions(period) {
        const { start, end } = getPeriodDates(period);

        return transactions.filter(transaction => {
            const date = getTransactionDate(transaction);

            if (!date) return false;

            return date >= start && date < end;
        });
    }

    // --------------------------------------------------
    // CALCUL DES TOTAUX
    // --------------------------------------------------

    function calculateTotals(list) {
        let income = 0;
        let expense = 0;

        list.forEach(transaction => {
            const type = getTransactionType(transaction);
            const amount = getAmount(transaction);

            if (type === "income") {
                income += amount;
            } else if (type === "expense") {
                expense += amount;
            }
        });

        return {
            income,
            expense,
            balance: income - expense
        };
    }

    function renderSummary(totals) {
        totalIncomeElement.textContent = formatMoney(totals.income);
        totalExpenseElement.textContent = formatMoney(totals.expense);
        netBalanceElement.textContent = formatMoney(totals.balance);

        netBalanceElement.classList.toggle(
            "balance-negative",
            totals.balance < 0
        );

        netBalanceElement.classList.toggle(
            "positive",
            totals.balance >= 0
        );
    }

    // --------------------------------------------------
    // GRAPHIQUE REVENUS / DEPENSES
    // --------------------------------------------------

    function getChartData(period) {
        const now = new Date();
        const data = [];

        if (period === "month") {

            for (let i = 0; i < 5; i++) {
                const startDay = i * 7 + 1;
                const endDay = startDay + 7;

                data.push({
                    label: `S${i + 1}`,
                    start: new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        startDay
                    ),
                    end: new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        endDay
                    ),
                    income: 0,
                    expense: 0
                });
            }

        } else if (period === "quarter") {

            for (let i = 2; i >= 0; i--) {
                const date = new Date(
                    now.getFullYear(),
                    now.getMonth() - i,
                    1
                );

                data.push({
                    label: monthNames[date.getMonth()],
                    start: date,
                    end: new Date(
                        date.getFullYear(),
                        date.getMonth() + 1,
                        1
                    ),
                    income: 0,
                    expense: 0
                });
            }

        } else {

            for (let i = 0; i < 12; i++) {
                data.push({
                    label: monthNames[i],
                    start: new Date(now.getFullYear(), i, 1),
                    end: new Date(now.getFullYear(), i + 1, 1),
                    income: 0,
                    expense: 0
                });
            }
        }

        return data;
    }

    function renderBarChart(period, list) {
        monthlyChart.innerHTML = "";

        const chartData = getChartData(period);

        list.forEach(transaction => {
            const date = getTransactionDate(transaction);
            const type = getTransactionType(transaction);
            const amount = getAmount(transaction);

            if (!date || !type) return;

            const bucket = chartData.find(item =>
                date >= item.start && date < item.end
            );

            if (!bucket) return;

            if (type === "income") {
                bucket.income += amount;
            } else {
                bucket.expense += amount;
            }
        });

        const maximum = Math.max(
            ...chartData.map(item =>
                Math.max(item.income, item.expense)
            ),
            0
        );

        if (maximum === 0) {
            monthlyChart.innerHTML =
                '<div class="chart-empty">Aucune donnée pour cette période.</div>';
            return;
        }

        chartData.forEach(item => {

            const column = document.createElement("div");
            column.className = "chart-column";

            const bars = document.createElement("div");
            bars.className = "bars";

            const incomeBar = document.createElement("span");
            incomeBar.className = "bar income-bar";

            const expenseBar = document.createElement("span");
            expenseBar.className = "bar expense-bar";

            const incomeHeight = (item.income / maximum) * 100;
            const expenseHeight = (item.expense / maximum) * 100;

            incomeBar.style.height =
                item.income > 0 ? `${incomeHeight}%` : "2px";

            expenseBar.style.height =
                item.expense > 0 ? `${expenseHeight}%` : "2px";

            incomeBar.title = `Revenus : ${formatMoney(item.income)}`;
            expenseBar.title = `Dépenses : ${formatMoney(item.expense)}`;

            bars.appendChild(incomeBar);
            bars.appendChild(expenseBar);

            const label = document.createElement("small");
            label.textContent = item.label;

            column.appendChild(bars);
            column.appendChild(label);

            monthlyChart.appendChild(column);
        });
    }

    // --------------------------------------------------
    // REPARTITION DES DEPENSES
    // --------------------------------------------------

    function renderCategoryChart(list) {
        const categories = {};

        list.forEach(transaction => {
            if (getTransactionType(transaction) !== "expense") {
                return;
            }

            const category = String(
                transaction.category || "Autre"
            ).trim() || "Autre";

            categories[category] =
                (categories[category] || 0) + getAmount(transaction);
        });

        const sortedCategories = Object.entries(categories)
            .sort((a, b) => b[1] - a[1]);

        const total = sortedCategories.reduce(
            (sum, item) => sum + item[1],
            0
        );

        donutTotal.textContent = formatMoney(total);
        donutLegend.innerHTML = "";

        if (total === 0) {
            donutChart.style.background = "#e9efeb";

            const empty = document.createElement("p");
            empty.className = "legend-empty";
            empty.textContent = "Aucune dépense pour cette période.";

            donutLegend.appendChild(empty);
            return;
        }

        let currentPercentage = 0;
        const gradientParts = [];

        sortedCategories.forEach(([name, amount], index) => {
            const percentage = (amount / total) * 100;
            const nextPercentage = currentPercentage + percentage;
            const color = categoryColors[index % categoryColors.length];

            gradientParts.push(
                `${color} ${currentPercentage}% ${nextPercentage}%`
            );

            currentPercentage = nextPercentage;

            const row = document.createElement("p");

            const indicator = document.createElement("i");
            indicator.style.background = color;

            const label = document.createElement("span");
            label.textContent = name;

            const value = document.createElement("b");
            value.textContent = `${percentage.toFixed(1)} %`;

            row.appendChild(indicator);
            row.appendChild(label);
            row.appendChild(value);

            donutLegend.appendChild(row);
        });

        donutChart.style.background =
            `conic-gradient(${gradientParts.join(", ")})`;
    }

    // --------------------------------------------------
    // CONSEILS FINANCIERS
    // --------------------------------------------------

    function renderInsights(list, totals) {
        insightsContainer.innerHTML = "";

        const insights = [];
        const expensesByCategory = {};

        list.forEach(transaction => {
            if (getTransactionType(transaction) !== "expense") {
                return;
            }

            const category = String(
                transaction.category || "Autre"
            ).trim() || "Autre";

            expensesByCategory[category] =
                (expensesByCategory[category] || 0) + getAmount(transaction);
        });

        const categories = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1]);

        if (totals.income === 0 && totals.expense === 0) {
            insights.push({
                icon: "📊",
                title: "Pas encore de données",
                description:
                    "Ajoutez des revenus et des dépenses pour obtenir une analyse personnalisée."
            });
        } else {

            if (categories.length > 0) {
                const [name, amount] = categories[0];
                const percentage = (amount / totals.expense) * 100;

                insights.push({
                    icon: "💡",
                    title: "Votre principale catégorie de dépenses",
                    description:
                        `${name} représente ${percentage.toFixed(1)} % de vos dépenses (${formatMoney(amount)}).`
                });
            }

            if (totals.balance > 0) {
                insights.push({
                    icon: "🌱",
                    title: "Bonne capacité d'épargne",
                    description:
                        `Votre solde net est positif : ${formatMoney(totals.balance)} sur cette période.`
                });
            } else if (totals.balance < 0) {
                insights.push({
                    icon: "⚠️",
                    title: "Attention à votre solde",
                    description:
                        "Vos dépenses dépassent vos revenus sur cette période. Essayez de réduire certaines dépenses."
                });
            } else {
                insights.push({
                    icon: "⚖️",
                    title: "Équilibre financier",
                    description:
                        "Vos revenus et vos dépenses sont égaux sur cette période."
                });
            }

            if (totals.income > 0 && totals.expense > 0) {
                const savingsRate =
                    (totals.balance / totals.income) * 100;

                if (savingsRate >= 20) {
                    insights.push({
                        icon: "👏",
                        title: "Excellent taux d'épargne",
                        description:
                            `Vous avez conservé ${savingsRate.toFixed(1)} % de vos revenus. Continuez ainsi !`
                    });
                } else if (savingsRate >= 0) {
                    insights.push({
                        icon: "🎯",
                        title: "Objectif d'épargne",
                        description:
                            "Essayez progressivement d'augmenter la part de vos revenus que vous mettez de côté."
                    });
                }
            }
        }

        insights.forEach(insight => {
            const item = document.createElement("div");
            item.className = "insight-item";

            const icon = document.createElement("span");
            icon.textContent = insight.icon;

            const content = document.createElement("div");

            const title = document.createElement("strong");
            title.textContent = insight.title;

            const description = document.createElement("p");
            description.textContent = insight.description;

            content.appendChild(title);
            content.appendChild(description);

            item.appendChild(icon);
            item.appendChild(content);

            insightsContainer.appendChild(item);
        });
    }

    // --------------------------------------------------
    // AFFICHAGE GLOBAL
    // --------------------------------------------------

    function renderStatistics() {
        const list = filterTransactions(currentPeriod);
        const totals = calculateTotals(list);
        const { now } = getPeriodDates(currentPeriod);

        periodLabel.textContent =
            getPeriodLabel(currentPeriod, now);

        renderSummary(totals);
        renderBarChart(currentPeriod, list);
        renderCategoryChart(list);
        renderInsights(list, totals);
    }

    function showError(message) {
        loading.hidden = true;
        content.hidden = true;
        error.hidden = false;

        error.textContent =
            message || "Impossible de charger les statistiques.";
    }

    // --------------------------------------------------
    // CHANGEMENT DE PERIODE
    // --------------------------------------------------

    buttons.forEach(button => {
        button.addEventListener("click", () => {

            buttons.forEach(item =>
                item.classList.remove("active")
            );

            button.classList.add("active");

            currentPeriod = button.dataset.period;

            renderStatistics();
        });
    });

    // --------------------------------------------------
    // RECEPTION DES TRANSACTIONS DEPUIS JAVA
    // --------------------------------------------------

    window.onTransactionsLoaded = function (
        success,
        loadedTransactions,
        message
    ) {
        if (!success) {
            showError(message);
            return;
        }

        try {
            if (typeof loadedTransactions === "string") {
                loadedTransactions = JSON.parse(loadedTransactions);
            }

            if (!Array.isArray(loadedTransactions)) {
                loadedTransactions = [];
            }

            transactions = loadedTransactions;

            loading.hidden = true;
            error.hidden = true;
            content.hidden = false;

            statisticsLoaded = true;

            renderStatistics();

        } catch (exception) {
            console.error(
                "Erreur lors du traitement des statistiques :",
                exception
            );

            showError("Erreur lors du traitement des transactions.");
        }
    };

    // --------------------------------------------------
    // CHARGEMENT INITIAL
    // --------------------------------------------------

    if (
        window.StudentBudget &&
        typeof window.StudentBudget.getTransactions === "function"
    ) {
        window.StudentBudget.getTransactions();
        loadCurrency();
    } else {
        showError("Connexion avec l'application Android impossible.");
    }

});
