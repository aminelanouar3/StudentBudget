
document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const forgotPassword = document.getElementById("forgotPassword");

    function showMessage(element, message, type) {
        element.textContent = message;
        element.className = "form-message " + type;
    }

    // Résultat envoyé par Firebase via Java.
    window.onAuthResult = (action, success, message) => {

        if (action === "login") {
            const element = document.getElementById("loginMessage");

            if (element) {
                showMessage(
                    element,
                    message,
                    success ? "success" : "error"
                );
            }

            if (success) {
                setTimeout(() => {
                    window.location.href = "index.html";
                }, 800);
            }
        }

        if (action === "register") {
            const element = document.getElementById("registerMessage");

            if (element) {
                showMessage(
                    element,
                    message,
                    success ? "success" : "error"
                );
            }

            if (success) {
                setTimeout(() => {
                    window.location.href = "index.html";
                }, 1000);
            }
        }

        if (action === "resetPassword") {
            const element = document.getElementById("loginMessage");

            if (element) {
                showMessage(
                    element,
                    message,
                    success ? "success" : "error"
                );
            }
        }
    };

    // Connexion
    if (loginForm) {
        loginForm.addEventListener("submit", (event) => {
            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const message = document.getElementById("loginMessage");

            if (!email || !password) {
                showMessage(
                    message,
                    "Veuillez remplir tous les champs.",
                    "error"
                );
                return;
            }

            if (!window.StudentBudget) {
                showMessage(
                    message,
                    "Le service de connexion est indisponible.",
                    "error"
                );
                return;
            }

            showMessage(message, "Connexion en cours...", "success");

            window.StudentBudget.login(email, password);
        });
    }

    // Inscription
    if (registerForm) {
        registerForm.addEventListener("submit", (event) => {
            event.preventDefault();

            const firstName = document.getElementById("firstName").value.trim();
            const lastName = document.getElementById("lastName").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const confirmPassword =
                document.getElementById("confirmPassword").value;

            const message = document.getElementById("registerMessage");

            if (!firstName || !lastName || !email ||
                !password || !confirmPassword) {
                showMessage(
                    message,
                    "Veuillez remplir tous les champs.",
                    "error"
                );
                return;
            }

            if (password.length < 6) {
                showMessage(
                    message,
                    "Le mot de passe doit contenir au moins 6 caractères.",
                    "error"
                );
                return;
            }

            if (password !== confirmPassword) {
                showMessage(
                    message,
                    "Les deux mots de passe ne correspondent pas.",
                    "error"
                );
                return;
            }

            if (!window.StudentBudget) {
                showMessage(
                    message,
                    "Le service d'inscription est indisponible.",
                    "error"
                );
                return;
            }

            showMessage(message, "Création du compte en cours...", "success");

            window.StudentBudget.register(
                firstName,
                lastName,
                email,
                password
            );
        });
    }

    // Mot de passe oublié
    if (forgotPassword) {
        forgotPassword.addEventListener("click", (event) => {
            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const message = document.getElementById("loginMessage");

            if (!email) {
                showMessage(
                    message,
                    "Saisissez votre adresse e-mail avant de continuer.",
                    "error"
                );
                return;
            }

            if (window.StudentBudget) {
                showMessage(
                    message,
                    "Envoi du lien de réinitialisation...",
                    "success"
                );

                window.StudentBudget.resetPassword(email);
            }
        });
    }

});
