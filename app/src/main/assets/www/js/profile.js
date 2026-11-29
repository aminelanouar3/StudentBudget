
document.addEventListener("DOMContentLoaded", () => {

    const elements = {
        loading: document.getElementById("profileLoading"),
        error: document.getElementById("profileError"),
        content: document.getElementById("profileContent"),

        name: document.getElementById("profileName"),
        email: document.getElementById("profileEmail"),
        fullName: document.getElementById("profileFullName"),
        emailDetail: document.getElementById("profileEmailDetail"),
        currency: document.getElementById("profileCurrency"),

        editButton: document.getElementById("editProfileButton"),
        form: document.getElementById("profileForm"),
        firstName: document.getElementById("firstName"),
        lastName: document.getElementById("lastName"),
        saveButton: document.getElementById("saveProfileButton"),
        cancelButton: document.getElementById("cancelProfileButton"),
        formMessage: document.getElementById("profileFormMessage"),

        securityButton: document.getElementById("securityOption"),
        securityMessage: document.getElementById("securityMessage"),

        logoutButton: document.getElementById("logoutButton"),
        logoutMessage: document.getElementById("logoutMessage"),

        currencySelect: document.getElementById("currencySelect"),
        saveCurrencyButton: document.getElementById("saveCurrencyButton"),
        currencyMessage: document.getElementById("currencyMessage"),
    };

    let currentProfile = null;

    function showMessage(element, message, type = "") {
        element.textContent = message;
        element.className = "profile-message " + type;
    }

    function displayProfile(profile) {

        currentProfile = profile;

        const firstName = profile.firstName || "";
        const lastName = profile.lastName || "";
        const email = profile.email || "";

        const fullName = `${firstName} ${lastName}`.trim();

        elements.name.textContent =
            fullName || "Étudiant StudentBudget";

        elements.email.textContent = email;

        elements.fullName.textContent =
            fullName || "Non renseigné";

        elements.emailDetail.textContent =
            email || "Non renseignée";

        const currency = profile.currency || "TND";

        elements.currency.textContent = currency;
        elements.currencySelect.value = currency;

        elements.firstName.value = firstName;
        elements.lastName.value = lastName;

        elements.loading.hidden = true;
        elements.error.hidden = true;
        elements.content.hidden = false;
    }

    function loadProfile() {

        if (!window.StudentBudget) {
            elements.loading.hidden = true;
            elements.error.hidden = false;

            showMessage(
                elements.error,
                "Le service du profil est indisponible.",
                "error"
            );
            return;
        }

        window.StudentBudget.getProfile();
    }

    // Résultat du chargement du profil
    window.onProfileLoaded = (success, profile, message) => {

        if (!success) {
            elements.loading.hidden = true;
            elements.error.hidden = false;

            showMessage(elements.error, message, "error");
            return;
        }

        displayProfile(profile);
    };

    // Ouvrir le formulaire de modification
    elements.editButton.addEventListener("click", () => {

        elements.firstName.value = currentProfile.firstName || "";
        elements.lastName.value = currentProfile.lastName || "";

        elements.form.hidden = false;
        elements.formMessage.textContent = "";

        elements.editButton.hidden = true;
    });

    // Annuler la modification
    elements.cancelButton.addEventListener("click", () => {

        elements.form.hidden = true;
        elements.editButton.hidden = false;

        elements.firstName.value = currentProfile.firstName || "";
        elements.lastName.value = currentProfile.lastName || "";

        elements.formMessage.textContent = "";
    });

    // Enregistrer les modifications
    elements.form.addEventListener("submit", (event) => {

        event.preventDefault();

        const firstName = elements.firstName.value.trim();
        const lastName = elements.lastName.value.trim();

        if (!firstName || !lastName) {
            showMessage(
                elements.formMessage,
                "Veuillez remplir le prénom et le nom.",
                "error"
            );
            return;
        }

        if (!window.StudentBudget) {
            showMessage(
                elements.formMessage,
                "Service indisponible.",
                "error"
            );
            return;
        }

        elements.saveButton.disabled = true;
        elements.saveButton.textContent = "Enregistrement...";

        window.StudentBudget.updateProfile(firstName, lastName);
    });

    // Résultat de la modification
    window.onProfileUpdateResult = (success, message) => {

        elements.saveButton.disabled = false;
        elements.saveButton.textContent = "Enregistrer";

        showMessage(
            elements.formMessage,
            message,
            success ? "success" : "error"
        );

        if (success) {
            loadProfile();
            elements.form.hidden = true;
            elements.editButton.hidden = false;
        }
    };

    // Réinitialisation du mot de passe
    elements.securityButton.addEventListener("click", () => {

        if (!currentProfile || !currentProfile.email) {
            showMessage(
                elements.securityMessage,
                "Adresse e-mail introuvable.",
                "error"
            );
            return;
        }

        if (!window.StudentBudget) {
            showMessage(
                elements.securityMessage,
                "Service indisponible.",
                "error"
            );
            return;
        }

        showMessage(
            elements.securityMessage,
            "Envoi du lien de réinitialisation...",
            "success"
        );

        window.StudentBudget.resetPassword(currentProfile.email);
    });

    // Résultat de la réinitialisation
    window.onAuthResult = (action, success, message) => {

        if (action === "resetPassword") {
            showMessage(
                elements.securityMessage,
                message,
                success ? "success" : "error"
            );
        }
    };

    // Déconnexion
    elements.logoutButton.addEventListener("click", () => {

        if (!window.StudentBudget) {
            showMessage(
                elements.logoutMessage,
                "Le service de déconnexion est indisponible.",
                "error"
            );
            return;
        }

        elements.logoutButton.disabled = true;
        elements.logoutButton.textContent =
            "Déconnexion en cours...";

        window.StudentBudget.logout();
    });
    // Enregistrer la devise
    elements.saveCurrencyButton.addEventListener("click", () => {

        const currency = elements.currencySelect.value;

        if (!window.StudentBudget) {
            showMessage(
                elements.currencyMessage,
                "Service indisponible.",
                "error"
            );
            return;
        }

        elements.saveCurrencyButton.disabled = true;
        elements.saveCurrencyButton.textContent = "Enregistrement...";

        window.StudentBudget.updateCurrency(currency);
    });

    // Résultat de la modification de devise
    window.onCurrencyUpdateResult = (success, message) => {

        elements.saveCurrencyButton.disabled = false;
        elements.saveCurrencyButton.textContent = "Enregistrer la devise";

        showMessage(
            elements.currencyMessage,
            message,
            success ? "success" : "error"
        );

        if (success) {
            loadProfile();
        }
    };

    // Chargement initial
    loadProfile();

});
