
document.addEventListener("DOMContentLoaded", () => {

    // ========================================
    // ÉLÉMENTS HTML
    // ========================================

    const modal = document.getElementById("budgetModal");
    const form = document.getElementById("budgetForm");

    const title = document.getElementById("budgetModalTitle");
    const nameInput = document.getElementById("budgetName");
    const amountInput = document.getElementById("budgetLimit");
    const amountLabel = document.getElementById("budgetAmountLabel");

    const saveButton = document.getElementById("saveBudgetButton");

    const categoriesContainer =
        document.getElementById("budgetCategories");

    const goalsContainer =
        document.getElementById("savingGoals");

    const messageContainer =
        document.getElementById("budgetMessage");

    const monthlyRemaining =
        document.getElementById("monthlyRemaining");

    const monthlyUsed =
        document.getElementById("monthlyUsed");

    const monthlyTotal =
        document.getElementById("monthlyTotal");

    const monthlyProgress =
        document.getElementById("monthlyProgress");

    const monthlyPercentage =
        document.getElementById("monthlyPercentage");

    // ========================================
    // ÉTAT
    // ========================================

    let mode = "monthly";

    let budgets = [];
    let transactions = [];

    let isSaving = false;

    let currentCurrency = "TND";

    // ========================================
    // FORMATAGE DES MONTANTS
    // ========================================

    function formatMoney(amount) {

        const fractionDigits = currentCurrency === "TND" ? 3 : 2;

        return Number(amount || 0).toLocaleString("fr-FR", {
            style: "currency",
            currency: currentCurrency,
            minimumFractionDigits: fractionDigits,
            maximumFractionDigits: fractionDigits
        });
    }

    function getCurrentMonth() {

        const now = new Date();

        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");

        return `${year}-${month}`;
    }

    function normalizeType(type) {

        const value = String(type || "")
            .trim()
            .toLowerCase();

        if (["depense", "dépense", "expense"].includes(value)) {
            return "expense";
        }

        if (["revenu", "income"].includes(value)) {
            return "income";
        }

        return value;
    }

    function showMessage(message, success = true) {

        messageContainer.textContent = message;

        messageContainer.className = success
            ? "budget-message success-message"
            : "budget-message error-message";

        messageContainer.hidden = false;
    }

    function hideMessage() {

        messageContainer.textContent = "";
        messageContainer.hidden = true;
    }

    function createElement(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    function getMonthlyBudgets() {

        const currentMonth = getCurrentMonth();

        return budgets.filter(budget =>
            budget.month === currentMonth
        );
    }

    function getMonthlyExpenses() {

        const currentMonth = getCurrentMonth();

        return transactions.filter(transaction => {

            if (normalizeType(transaction.type) !== "expense") {
                return false;
            }

            const date = new Date(Number(transaction.date));

            if (Number.isNaN(date.getTime())) {
                return false;
            }

            const transactionMonth =
                `${date.getFullYear()}-${String(
                    date.getMonth() + 1
                ).padStart(2, "0")}`;

            return transactionMonth === currentMonth;

        });
    }

    function getCategoryExpenses(categoryName) {

        const normalizedCategory = String(categoryName || "")
            .trim()
            .toLowerCase();

        return getMonthlyExpenses()
            .filter(transaction =>
                String(transaction.category || "")
                    .trim()
                    .toLowerCase() === normalizedCategory
            )
            .reduce((total, transaction) =>
                total + Number(transaction.amount || 0), 0
            );
    }

    function getMonthlyBudget() {

        const currentMonth = getCurrentMonth();

        return budgets.find(budget =>
            budget.type === "monthly"
            && budget.month === currentMonth
        );
    }

    // ========================================
    // CHARGEMENT DE LA DEVISE
    // ========================================

    function loadCurrency() {

        if (window.StudentBudget) {
            window.StudentBudget.getProfile();
        }
    }

    window.onProfileLoaded = function(success, profile, resultMessage) {

        if (!success || !profile) {
            console.warn("Impossible de charger la devise :", resultMessage);
            return;
        }

        currentCurrency = profile.currency || "TND";

        console.log("Devise des budgets :", currentCurrency);

        renderBudgetPage();
    };

    // ========================================
    // MODAL
    // ========================================

    function openModal(type) {

        mode = type;

        hideMessage();

        if (type === "monthly") {

            title.textContent = "Budget mensuel";
            nameInput.value = "Budget mensuel";
            nameInput.readOnly = true;

            amountLabel.textContent =
                `Montant du budget (${currentCurrency})`;

            const existingBudget = getMonthlyBudget();

            amountInput.value = existingBudget
                ? existingBudget.amount
                : "";

        } else if (type === "category") {

            title.textContent = "Nouvelle limite par catégorie";

            nameInput.value = "";
            nameInput.readOnly = false;

            amountLabel.textContent =
                `Limite de dépenses (${currentCurrency})`;

            amountInput.value = "";

        } else {

            title.textContent = "Objectif d'épargne";

            nameInput.value = "";
            nameInput.readOnly = false;

            amountLabel.textContent =
                `Montant cible (${currentCurrency})`;

            amountInput.value = "";
        }

        modal.hidden = false;
        nameInput.focus();
    }

    function closeModal() {

        modal.hidden = true;
        form.reset();
        nameInput.readOnly = false;
        isSaving = false;
        saveButton.disabled = false;
        saveButton.textContent = "Enregistrer";
    }

    document.getElementById("editMonthlyBudget")
        .addEventListener("click", () => openModal("monthly"));

    document.getElementById("addCategoryButton")
        .addEventListener("click", () => openModal("category"));

    document.getElementById("addGoalButton")
        .addEventListener("click", () => openModal("goal"));

    document.getElementById("closeBudgetModal")
        .addEventListener("click", closeModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }
    });

    // ========================================
    // ENREGISTREMENT
    // ========================================

    form.addEventListener("submit", event => {

        event.preventDefault();

        if (isSaving) {
            return;
        }

        const name = nameInput.value.trim();
        const amount = Number(amountInput.value);

        if (!name) {
            showMessage("Veuillez saisir un nom.", false);
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            showMessage("Veuillez saisir un montant valide.", false);
            return;
        }

        if (!window.StudentBudget
                || typeof window.StudentBudget.saveBudget !== "function") {

            showMessage(
                "La connexion avec le service Android est indisponible.",
                false
            );
            return;
        }

        isSaving = true;

        saveButton.disabled = true;
        saveButton.textContent = "Enregistrement...";

        window.StudentBudget.saveBudget(
            mode,
            name,
            amount
        );
    });

    // ========================================
    // AFFICHAGE DU BUDGET MENSUEL
    // ========================================

    function renderMonthlyBudget() {

        const budget = getMonthlyBudget();

        if (!budget) {

            monthlyRemaining.textContent = formatMoney(0);

            monthlyUsed.textContent =
                `Utilisé : ${formatMoney(0)}`;

            monthlyTotal.textContent =
                `Total : ${formatMoney(0)}`;

            monthlyProgress.style.width = "0%";

            monthlyPercentage.textContent =
                "Aucun budget mensuel défini.";

            return;
        }

        const total = Number(budget.amount || 0);

        const used = getMonthlyExpenses()
            .reduce((sum, transaction) =>
                sum + Number(transaction.amount || 0), 0
            );

        const remaining = total - used;

        const percentage = total > 0
            ? (used / total) * 100
            : 0;

        monthlyRemaining.textContent = formatMoney(remaining);

        monthlyUsed.textContent =
            `Utilisé : ${formatMoney(used)}`;

        monthlyTotal.textContent =
            `Total : ${formatMoney(total)}`;

        monthlyProgress.style.width =
            `${Math.min(percentage, 100)}%`;

        if (percentage >= 100) {

            monthlyPercentage.textContent =
                `Budget dépassé de ${formatMoney(Math.abs(remaining))}.`;

        } else if (percentage >= 80) {

            monthlyPercentage.textContent =
                `${percentage.toFixed(1)} % utilisés. Attention, votre budget approche de sa limite.`;

        } else {

            monthlyPercentage.textContent =
                `${percentage.toFixed(1)} % de votre budget est utilisé.`;
        }
    }

    // ========================================
    // AFFICHAGE DES LIMITES PAR CATÉGORIE
    // ========================================

    function renderCategories() {

        categoriesContainer.innerHTML = "";

        const currentMonth = getCurrentMonth();

        const categoryBudgets = budgets.filter(budget =>
            budget.type === "category"
            && budget.month === currentMonth
        );

        if (categoryBudgets.length === 0) {

            categoriesContainer.appendChild(
                createElement(
                    "p",
                    "text-muted",
                    "Aucune limite par catégorie. Ajoutez votre première limite."
                )
            );

            return;
        }

        categoryBudgets.forEach(budget => {

            const limit = Number(budget.amount || 0);

            const spent = getCategoryExpenses(budget.name);

            const remaining = limit - spent;

            const percentage = limit > 0
                ? (spent / limit) * 100
                : 0;

            const item = createElement("article", "budget-line");

            const heading = createElement(
                "div",
                "budget-line-heading"
            );

            const label = createElement(
                "span",
                "",
                `📌 ${budget.name}`
            );

            const value = createElement(
                "strong",
                "",
                `${formatMoney(spent)} / ${formatMoney(limit)}`
            );

            heading.append(label, value);

            const track = createElement("div", "budget-track");

            if (percentage >= 80) {
                track.classList.add("warning-track");
            }

            const fill = createElement("div");

            fill.style.width = `${Math.min(percentage, 100)}%`;

            track.appendChild(fill);

            const remainingText = createElement("small");

            if (remaining < 0) {

                remainingText.textContent =
                    `Limite dépassée de ${formatMoney(Math.abs(remaining))}.`;

                remainingText.classList.add("warning-text");

            } else if (percentage >= 80) {

                remainingText.textContent =
                    `Attention : ${formatMoney(remaining)} restants.`;

                remainingText.classList.add("warning-text");

            } else {

                remainingText.textContent =
                    `${formatMoney(remaining)} disponibles.`;
            }

            const deleteButton = createElement(
                "button",
                "text-action",
                "Supprimer"
            );

            deleteButton.type = "button";

            deleteButton.addEventListener("click", () => {

                if (window.StudentBudget
                        && typeof window.StudentBudget.deleteBudget === "function") {

                    window.StudentBudget.deleteBudget(budget.id);

                } else {

                    showMessage(
                        "Service de suppression indisponible.",
                        false
                    );
                }
            });

            item.append(
                heading,
                track,
                remainingText,
                deleteButton
            );

            categoriesContainer.appendChild(item);
        });
    }

    // ========================================
    // AFFICHAGE DES OBJECTIFS D'ÉPARGNE
    // ========================================

    function renderGoals() {

        goalsContainer.innerHTML = "";

        const goals = budgets.filter(budget =>
            budget.type === "goal"
        );

        if (goals.length === 0) {

            goalsContainer.appendChild(
                createElement(
                    "p",
                    "text-muted",
                    "Vous n'avez pas encore créé d'objectif d'épargne."
                )
            );

            return;
        }

        goals.forEach(goal => {

            const target = Number(goal.amount || 0);
            const saved = Number(goal.savedAmount || 0);

            const percentage = target > 0
                ? (saved / target) * 100
                : 0;

            const item = createElement("div", "saving-goal");

            const heading = createElement("div", "goal-heading");

            const name = createElement(
                "span",
                "",
                `🎯 ${goal.name}`
            );

            const value = createElement(
                "strong",
                "",
                `${formatMoney(saved)} / ${formatMoney(target)}`
            );

            heading.append(name, value);

            const track = createElement("div", "budget-track");

            const fill = createElement("div", "saving-progress");

            fill.style.width = `${Math.min(percentage, 100)}%`;

            track.appendChild(fill);

            const progressText = createElement(
                "small",
                "",
                `Objectif atteint à ${Math.min(percentage, 100).toFixed(1)} %`
            );

            const deleteButton = createElement(
                "button",
                "text-action",
                "Supprimer"
            );

            deleteButton.type = "button";

            deleteButton.addEventListener("click", () => {

                if (window.StudentBudget
                        && typeof window.StudentBudget.deleteBudget === "function") {

                    window.StudentBudget.deleteBudget(goal.id);

                } else {

                    showMessage(
                        "Service de suppression indisponible.",
                        false
                    );
                }
            });

            item.append(
                heading,
                track,
                progressText,
                deleteButton
            );

            goalsContainer.appendChild(item);
        });
    }

    // ========================================
    // ACTUALISATION DE L'INTERFACE
    // ========================================

    function renderBudgetPage() {

        renderMonthlyBudget();
        renderCategories();
        renderGoals();
    }

    // ========================================
    // CALLBACK : CHARGEMENT FIRESTORE
    // ========================================

    window.onBudgetsLoaded = function (
        success,
        loadedBudgets,
        loadedTransactions,
        message
    ) {

        const categoriesLoading =
            document.getElementById("categoriesLoading");

        const goalsLoading =
            document.getElementById("goalsLoading");

        if (categoriesLoading) {
            categoriesLoading.remove();
        }

        if (goalsLoading) {
            goalsLoading.remove();
        }

        if (!success) {

            showMessage(
                message || "Impossible de charger les budgets.",
                false
            );

            return;
        }

        budgets = Array.isArray(loadedBudgets)
            ? loadedBudgets
            : [];

        transactions = Array.isArray(loadedTransactions)
            ? loadedTransactions
            : [];

        renderBudgetPage();
    };

    // ========================================
    // CALLBACK : ENREGISTREMENT
    // ========================================

    window.onBudgetSaveResult = function (
        success,
        message,
        id
    ) {

        isSaving = false;

        saveButton.disabled = false;
        saveButton.textContent = "Enregistrer";

        if (!success) {

            showMessage(
                message || "Impossible d'enregistrer le budget.",
                false
            );

            return;
        }

        closeModal();

        showMessage(
            message || "Enregistrement effectué."
        );

        loadBudgets();
    };

    // ========================================
    // CALLBACK : SUPPRESSION
    // ========================================

    window.onBudgetDeleteResult = function (
        success,
        message
    ) {

        if (!success) {

            showMessage(
                message || "Impossible de supprimer cet élément.",
                false
            );

            return;
        }

        showMessage(
            message || "Élément supprimé."
        );

        loadBudgets();
    };

    // ========================================
    // CHARGEMENT DES DONNÉES
    // ========================================

    function loadBudgets() {

        if (!window.StudentBudget
                || typeof window.StudentBudget.getBudgets !== "function") {

            showMessage(
                "Le service Budget Android n'est pas encore connecté.",
                false
            );

            return;
        }

        window.StudentBudget.getBudgets();
    }

    // ========================================
    // INITIALISATION
    // ========================================

    loadCurrency();
    loadBudgets();

});
