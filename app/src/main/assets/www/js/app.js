
document.addEventListener("DOMContentLoaded", () => {
    const profileButton = document.getElementById("profileButton");

    if (profileButton) {
        profileButton.addEventListener("click", () => {
            window.location.href = "profile.html";
        });
    }
    const addButton = document.getElementById("addTransaction");
    const viewAllButton = document.getElementById("viewAll");
    const navigationItems = document.querySelectorAll(".nav-item");

    addButton.addEventListener("click", () => {
        alert("Le formulaire d'ajout de transaction sera développé dans la prochaine étape.");
    });

    viewAllButton.addEventListener("click", () => {
        alert("La page des transactions sera développée prochainement.");
    });

    navigationItems.forEach(item => {
        item.addEventListener("click", () => {
            navigationItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");

            const page = item.dataset.page;

            if (page !== "Accueil") {
                alert("La page " + page + " sera développée prochainement.");
            }
        });
    });

});
document.addEventListener("DOMContentLoaded", () => {

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {

            if (window.StudentBudget) {
                logoutButton.disabled = true;
                logoutButton.textContent = "Déconnexion en cours...";

                window.StudentBudget.logout();
            }
        });
    }

});