
document.addEventListener("DOMContentLoaded", () => {
    const currentPage = location.pathname.split("/").pop().toLowerCase();

    const pages = [
        { file: "index.html", label: "Accueil", icon: "⌂" },
        { file: "transactions.html", label: "Transactions", icon: "⇄" },
        { file: "budget.html", label: "Budget", icon: "▤" },
        { file: "statistics.html", label: "Statistiques", icon: "▥" },
        { file: "profile.html", label: "Profil", icon: "●" }
    ];

    const nav = document.createElement("nav");
    nav.className = "bottom-navigation";

    pages.forEach(page => {
        const link = document.createElement("a");
        link.href = page.file;
        link.className = "nav-item";

        if (currentPage === page.file) {
            link.classList.add("active");
        }

        const icon = document.createElement("span");
        icon.className = "nav-icon";
        icon.textContent = page.icon;

        const label = document.createElement("small");
        label.textContent = page.label;

        link.append(icon, label);
        nav.appendChild(link);
    });

    document.body.appendChild(nav);
});
