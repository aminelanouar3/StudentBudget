
document.addEventListener("DOMContentLoaded", () => {

    const elements = {
        welcomeName: document.getElementById("welcomeName"),
        balance: document.getElementById("balanceAmount"),
        income: document.getElementById("incomeAmount"),
        expenses: document.getElementById("expenseAmount"),
        budgetUsed: document.getElementById("budgetUsed"),
        budgetLimit: document.getElementById("budgetLimit"),
        budgetProgress: document.getElementById("budgetProgressBar"),
        budgetPercentage: document.getElementById("budgetPercentage"),
        recentTransactions: document.getElementById("recentTransactions"),
        message: document.getElementById("dashboardMessage")
    };

    // ========================================
    // DEVISE
    // ========================================

    let currentCurrency = "TND";

    function formatMoney(amount) {

        const fractionDigits = currentCurrency === "TND" ? 3 : 2;

        return Number(amount || 0).toLocaleString("fr-FR", {
            style: "currency",
            currency: currentCurrency,
            minimumFractionDigits: fractionDigits,
            maximumFractionDigits: fractionDigits
        });
    }

    // ========================================
    // NORMALISATION DU TYPE
    // ========================================

    function normalizeType(type) {

        const value = String(type || "")
            .toLowerCase()
            .trim();

        if (["revenu", "income"].includes(value)) {
            return "revenu";
        }

        if (["depense", "dépense", "expense"].includes(value)) {
            return "depense";
        }

        return "";
    }

    // ========================================
    // AFFICHAGE DES MESSAGES
    // ========================================

    function displayMessage(message) {

        if (!elements.message) return;

        elements.message.textContent = message || "";
    }

    // ========================================
    // MISE À JOUR DU DASHBOARD
    // ========================================

    function updateDashboard(data) {

        const profile = data.profile || {};

        const transactions = Array.isArray(data.transactions)
            ? data.transactions
            : [];

        const budgets = Array.isArray(data.budgets)
            ? data.budgets
            : [];

        // Devise enregistrée dans Firestore
        currentCurrency = profile.currency || "TND";

        console.log("Devise utilisée :", currentCurrency);

        // PROFIL

        const firstName = profile.firstName || "Étudiant";

        if (elements.welcomeName) {
            elements.welcomeName.textContent =
                `Bonjour ${firstName} 👋`;
        }

        // DATE ACTUELLE

        const now = new Date();

        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        // FILTRAGE DES TRANSACTIONS DU MOIS

        const monthlyTransactions = transactions.filter(transaction => {

            const timestamp = Number(transaction.date);

            if (!timestamp || !Number.isFinite(timestamp)) {
                return false;
            }

            const date = new Date(timestamp);

            return date.getMonth() + 1 === currentMonth
                && date.getFullYear() === currentYear;
        });

        // CALCUL DES REVENUS ET DÉPENSES

        let income = 0;
        let expenses = 0;

        monthlyTransactions.forEach(transaction => {

            const amount = Number(transaction.amount) || 0;
            const type = normalizeType(transaction.type);

            if (type === "revenu") {
                income += amount;
            } else if (type === "depense") {
                expenses += amount;
            }
        });

        const balance = income - expenses;

        // AFFICHAGE DES INDICATEURS

        if (elements.income) {
            elements.income.textContent = formatMoney(income);
        }

        if (elements.expenses) {
            elements.expenses.textContent = formatMoney(expenses);
        }

        if (elements.balance) {
            elements.balance.textContent = formatMoney(balance);
        }

        // ========================================
        // BUDGET DU MOIS
        // ========================================

        const currentMonthKey =
            `${currentYear}-${String(currentMonth).padStart(2, "0")}`;

        const currentBudget = budgets.find(budget =>
            budget.type === "monthly" &&
            budget.month === currentMonthKey
        );

        const budgetLimit = currentBudget
            ? Number(currentBudget.amount) || 0
            : 0;

        const percentage = budgetLimit > 0
            ? (expenses / budgetLimit) * 100
            : 0;

        if (elements.budgetUsed) {
            elements.budgetUsed.textContent = formatMoney(expenses);
        }

        if (elements.budgetLimit) {
            elements.budgetLimit.textContent =
                `sur ${formatMoney(budgetLimit)}`;
        }

        if (elements.budgetProgress) {
            elements.budgetProgress.style.width =
                `${Math.min(percentage, 100)}%`;
        }

        if (elements.budgetPercentage) {
            elements.budgetPercentage.textContent =
                budgetLimit > 0
                    ? `${percentage.toFixed(1)} % de votre budget utilisé`
                    : "Aucun budget défini pour ce mois.";
        }

        // ACTIVITÉ RÉCENTE

        displayRecentTransactions(transactions);

        displayMessage("");
    }

    // ========================================
    // ACTIVITÉ RÉCENTE
    // ========================================

    function displayRecentTransactions(transactions) {

        const container = elements.recentTransactions;

        if (!container) return;

        container.replaceChildren();

        if (!transactions.length) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "text-muted";

            emptyMessage.textContent =
                "Aucune transaction enregistrée pour le moment.";

            container.appendChild(emptyMessage);

            return;
        }

        const sortedTransactions = [...transactions]
            .sort((a, b) =>
                Number(b.date || 0) - Number(a.date || 0)
            )
            .slice(0, 5);

        sortedTransactions.forEach(transaction => {

            const type = normalizeType(transaction.type);
            const amount = Number(transaction.amount) || 0;

            const item = document.createElement("div");

            item.className = "recent-item";

            const icon = document.createElement("span");

            icon.className = "recent-icon";

            icon.textContent =
                type === "revenu" ? "💰" : "💸";

            const details = document.createElement("div");

            const title = document.createElement("strong");

            title.textContent =
                transaction.category ||
                transaction.description ||
                "Transaction";

            const description = document.createElement("small");

            description.textContent =
                transaction.description ||
                "Aucune description";

            details.append(title, description);

            const amountElement = document.createElement("b");

            amountElement.className =
                type === "revenu" ? "positive" : "negative";

            amountElement.textContent =
                `${type === "revenu" ? "+" : "-"}${formatMoney(amount)}`;

            item.append(icon, details, amountElement);

            container.appendChild(item);
        });
    }

    // ========================================
    // RÉCEPTION DES DONNÉES FIREBASE
    // ========================================

    window.onDashboardData = (success, data, message) => {

        if (!success) {

            const errorMessage =
                message || "Erreur inconnue.";

            displayMessage("Erreur : " + errorMessage);

            if (elements.recentTransactions) {
                elements.recentTransactions.textContent =
                    "Erreur de chargement : " + errorMessage;
            }

            return;
        }

        if (!data || typeof data !== "object") {

            displayMessage("Les données reçues sont invalides.");

            return;
        }

        updateDashboard(data);
    };

    // ========================================
    // INITIALISATION
    // ========================================

    console.log("Dashboard JavaScript chargé.");

    if (window.StudentBudget) {

        displayMessage("Chargement des données...");

        window.StudentBudget.getDashboardData();

    } else {

        console.error("StudentBudget Android indisponible.");

        displayMessage("Connexion au service indisponible.");
    }

});
