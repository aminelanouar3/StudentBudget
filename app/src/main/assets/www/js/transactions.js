
document.addEventListener("DOMContentLoaded", () => {

    const modal = document.getElementById("transactionModal");
    const form = document.getElementById("transactionForm");
    const list = document.getElementById("transactionsList");
    const search = document.getElementById("searchTransaction");
    const empty = document.getElementById("emptyTransactions");

    const filterButtons = document.querySelectorAll(".filter-tab");

    const monthlyTotal = document.getElementById("monthlyTotal");
    const monthlyCount = document.getElementById("monthlyCount");
    const transactionsMonth = document.getElementById("transactionsMonth");

    const message = document.getElementById("transactionsMessage");
    const formMessage = document.getElementById("transactionMessage");
    const saveButton = document.getElementById("saveTransactionButton");

    let transactions = [];
    let currentFilter = "all";
    let currentCurrency = "TND";

    // =====================================
    // FORMATAGE DES MONTANTS
    // =====================================

    function formatAmount(amount) {

        const fractionDigits = currentCurrency === "TND" ? 3 : 2;

        return Number(amount || 0).toLocaleString("fr-FR", {
            style: "currency",
            currency: currentCurrency,
            minimumFractionDigits: fractionDigits,
            maximumFractionDigits: fractionDigits
        });
    }

    // =====================================
    // NORMALISATION
    // =====================================

    function normalizeType(type) {

        const value = (type || "").toLowerCase().trim();

        if (["income", "revenu"].includes(value)) {
            return "income";
        }

        if (["expense", "depense", "dépense"].includes(value)) {
            return "expense";
        }

        return value;
    }

    function normalizeText(value) {

        return String(value || "")
            .toLocaleLowerCase("fr")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function formatDate(value) {

        if (!value) return "";

        const date = new Date(Number(value));

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        return date.toLocaleDateString("fr-TN");
    }

    function showMessage(text, isError = false) {

        message.textContent = text;
        message.style.color = isError ? "#dc2626" : "";
    }

    // =====================================
    // CHARGEMENT DE LA DEVISE
    // =====================================

    function loadCurrency() {

        if (!window.StudentBudget) return;

        window.StudentBudget.getProfile();
    }

    window.onProfileLoaded = function(success, profile, resultMessage) {

        if (!success || !profile) {
            console.warn("Impossible de récupérer la devise :", resultMessage);
            return;
        }

        currentCurrency = profile.currency || "TND";

        console.log("Devise des transactions :", currentCurrency);

        updateMonthlySummary();
        renderTransactions();
    };

    // =====================================
    // MODALE
    // =====================================

    function openModal() {

        formMessage.textContent = "";
        modal.hidden = false;
    }

    function closeModal() {

        modal.hidden = true;
    }

    document.getElementById("openTransactionForm")
        .addEventListener("click", openModal);

    document.getElementById("closeTransactionForm")
        .addEventListener("click", closeModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }
    });

    // =====================================
    // FILTRES
    // =====================================

    filterButtons.forEach(button => {

        button.addEventListener("click", () => {

            filterButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            currentFilter = button.dataset.filter || "all";

            renderTransactions();
        });
    });

    // =====================================
    // RECHERCHE
    // =====================================

    search.addEventListener("input", () => {

        renderTransactions();
    });

    // =====================================
    // TOTAL MENSUEL
    // =====================================

    function updateMonthlySummary() {

        const now = new Date();

        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let total = 0;
        let count = 0;

        transactions.forEach(transaction => {

            const date = new Date(Number(transaction.date));

            if (
                date.getMonth() === currentMonth &&
                date.getFullYear() === currentYear
            ) {

                total += Number(transaction.amount || 0);
                count++;
            }
        });

        monthlyTotal.textContent = formatAmount(total);

        monthlyCount.textContent =
            `${count} opération${count > 1 ? "s" : ""} enregistrée${count > 1 ? "s" : ""}`;

        transactionsMonth.textContent =
            now.toLocaleDateString("fr-TN", {
                month: "long",
                year: "numeric"
            });
    }

    // =====================================
    // AFFICHAGE DES TRANSACTIONS
    // =====================================

    function renderTransactions() {

        list.innerHTML = "";

        const query = normalizeText(search.value);

        const filteredTransactions = transactions.filter(transaction => {

            const type = normalizeType(transaction.type);

            const matchesFilter =
                currentFilter === "all" ||
                currentFilter === type;

            const searchableContent = normalizeText([
                transaction.description,
                transaction.category,
                formatDate(transaction.date),
                transaction.amount
            ].join(" "));

            const matchesSearch =
                searchableContent.includes(query);

            return matchesFilter && matchesSearch;
        });

        empty.hidden = filteredTransactions.length !== 0;

        filteredTransactions.forEach(transaction => {

            const type = normalizeType(transaction.type);
            const isIncome = type === "income";

            const row = document.createElement("article");

            row.className = "transaction-row";
            row.dataset.type = type;
            row.dataset.title = transaction.description || "";

            const symbol = document.createElement("span");

            symbol.className = "transaction-symbol";
            symbol.textContent = isIncome ? "💰" : "💳";

            const description = document.createElement("div");

            description.className = "transaction-description";

            const name = document.createElement("strong");

            name.textContent =
                transaction.description || "Sans description";

            const detail = document.createElement("small");

            detail.textContent =
                `${transaction.category || "Autres"} · ${formatDate(transaction.date)}`;

            description.append(name, detail);

            const value = document.createElement("strong");

            value.className = isIncome ? "positive" : "negative";

            value.textContent =
                `${isIncome ? "+" : "-"}${formatAmount(transaction.amount)}`;

            row.append(symbol, description, value);

            list.appendChild(row);
        });
    }

    // =====================================
    // CHARGEMENT FIREBASE
    // =====================================

    function loadTransactions() {

        if (!window.StudentBudget) {

            showMessage(
                "La connexion avec l'application Android est indisponible.",
                true
            );

            return;
        }

        list.innerHTML =
            '<p class="text-muted">Chargement des transactions...</p>';

        window.StudentBudget.getTransactions();
    }

    // CALLBACK JAVA : TRANSACTIONS CHARGÉES

    window.onTransactionsLoaded = function(success, data, resultMessage) {

        if (!success) {

            transactions = [];

            renderTransactions();

            showMessage(
                resultMessage || "Impossible de charger les transactions.",
                true
            );

            return;
        }

        transactions = Array.isArray(data) ? data : [];

        transactions.sort((a, b) =>
            Number(b.date || 0) - Number(a.date || 0)
        );

        updateMonthlySummary();
        renderTransactions();

        showMessage(resultMessage || "");
    };

    // =====================================
    // AJOUT FIREBASE
    // =====================================

    form.addEventListener("submit", event => {

        event.preventDefault();

        const title = document.getElementById("transactionTitle")
            .value.trim();

        const amount = Number(
            document.getElementById("transactionAmount").value
                .trim()
                .replace(",", ".")
        );

        const type = document.getElementById("transactionType").value;

        const category = document.getElementById("transactionCategory").value;

        const dateValue = document.getElementById("transactionDate").value;

        formMessage.textContent = "";

        if (
            !title ||
            !dateValue ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {

            formMessage.textContent =
                "Veuillez vérifier les informations saisies.";

            return;
        }

        const [year, month, day] = dateValue.split("-").map(Number);

        const date = new Date(year, month - 1, day, 12, 0, 0);

        const dateMillis = date.getTime();

        if (!Number.isFinite(dateMillis)) {

            formMessage.textContent =
                "Veuillez choisir une date valide.";

            return;
        }

        if (!window.StudentBudget) {

            formMessage.textContent =
                "Connexion avec l'application indisponible.";

            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Enregistrement...";

        window.StudentBudget.addTransaction(
            title,
            amount,
            type,
            category,
            dateMillis
        );
    });

    // CALLBACK JAVA : AJOUT

    window.onTransactionSaveResult = function(success, resultMessage, id) {

        saveButton.disabled = false;
        saveButton.textContent = "Enregistrer";

        formMessage.textContent = resultMessage || "";

        if (!success) return;

        form.reset();
        closeModal();

        showMessage("Transaction enregistrée avec succès.");

        loadTransactions();
    };

    // =====================================
    // CALLBACK JAVA : SUPPRESSION
    // =====================================

    window.onTransactionDeleteResult = function(success, resultMessage) {

        showMessage(resultMessage || "", !success);

        if (success) {
            loadTransactions();
        }
    };

    // =====================================
    // INITIALISATION
    // =====================================

    loadCurrency();
    loadTransactions();

});
