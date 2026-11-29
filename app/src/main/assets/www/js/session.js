
document.addEventListener("DOMContentLoaded", () => {

    const currentPage = location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const protectedPages = [
        "index.html",
        "transactions.html",
        "budget.html",
        "statistics.html",
        "profile.html"
    ];

    const authenticationPages = [
        "login.html",
        "register.html"
    ];

    const isProtected = protectedPages.includes(currentPage);
    const isAuthentication = authenticationPages.includes(currentPage);

    window.onSessionResult = (connected, uid) => {

        if (isProtected && !connected) {
            location.replace("login.html");
            return;
        }

        if (isAuthentication && connected) {
            location.replace("index.html");
        }
    };

    window.onLogoutResult = success => {
        if (success) {
            location.replace("login.html");
        }
    };

    if (window.StudentBudget) {
        window.StudentBudget.checkSession();
    } else if (isProtected) {
        location.replace("login.html");
    }
});
