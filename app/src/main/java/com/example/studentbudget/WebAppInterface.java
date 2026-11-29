
package com.example.studentbudget;

import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.google.firebase.Timestamp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import java.text.SimpleDateFormat;
import java.util.Locale;

public class WebAppInterface {

    private static final String TAG = "StudentBudget";

    private final FirebaseAuth auth;
    private final FirebaseFirestore db;
    private final WebView webView;

    public WebAppInterface(WebView webView) {
        this.auth = FirebaseAuth.getInstance();
        this.db = FirebaseFirestore.getInstance();
        this.webView = webView;
    }

    // ========================================
    // CONNEXION
    // ========================================

    @JavascriptInterface
    public void login(String email, String password) {

        if (isEmpty(email) || isEmpty(password)) {
            sendResult(
                    "login",
                    false,
                    "Veuillez remplir tous les champs."
            );
            return;
        }

        auth.signInWithEmailAndPassword(email.trim(), password)
                .addOnCompleteListener(task -> {

                    if (task.isSuccessful()) {
                        sendResult(
                                "login",
                                true,
                                "Connexion réussie."
                        );
                    } else {
                        sendResult(
                                "login",
                                false,
                                translateError(task.getException())
                        );
                    }
                });
    }

    // ========================================
    // INSCRIPTION
    // ========================================

    @JavascriptInterface
    public void register(
            String firstName,
            String lastName,
            String email,
            String password
    ) {

        if (isEmpty(firstName)
                || isEmpty(lastName)
                || isEmpty(email)
                || isEmpty(password)) {

            sendResult(
                    "register",
                    false,
                    "Veuillez remplir tous les champs."
            );
            return;
        }

        if (password.length() < 6) {
            sendResult(
                    "register",
                    false,
                    "Le mot de passe doit contenir au moins 6 caractères."
            );
            return;
        }

        auth.createUserWithEmailAndPassword(email.trim(), password)
                .addOnCompleteListener(task -> {

                    if (!task.isSuccessful()) {
                        sendResult(
                                "register",
                                false,
                                translateError(task.getException())
                        );
                        return;
                    }

                    FirebaseUser user = auth.getCurrentUser();

                    if (user == null) {
                        sendResult(
                                "register",
                                false,
                                "Compte créé, mais session indisponible."
                        );
                        return;
                    }

                    String uid = user.getUid();

                    Map<String, Object> profile = new HashMap<>();

                    profile.put("firstName", firstName.trim());
                    profile.put("lastName", lastName.trim());
                    profile.put("email", email.trim());
                    profile.put("currency", "TND");
                    profile.put("createdAt", FieldValue.serverTimestamp());

                    db.collection("users")
                            .document(uid)
                            .set(profile)
                            .addOnSuccessListener(unused -> {

                                sendResult(
                                        "register",
                                        true,
                                        "Votre compte et votre profil ont été créés avec succès."
                                );
                            })
                            .addOnFailureListener(exception -> {

                                Log.e(TAG, "Erreur création profil", exception);

                                sendResult(
                                        "register",
                                        false,
                                        "Votre compte a été créé, mais l'enregistrement du profil a échoué."
                                );
                            });
                });
    }

    // ========================================
    // MOT DE PASSE OUBLIÉ
    // ========================================

    @JavascriptInterface
    public void resetPassword(String email) {

        if (isEmpty(email)) {
            sendResult(
                    "resetPassword",
                    false,
                    "Veuillez saisir votre adresse e-mail."
            );
            return;
        }

        auth.sendPasswordResetEmail(email.trim())
                .addOnCompleteListener(task -> {

                    if (task.isSuccessful()) {
                        sendResult(
                                "resetPassword",
                                true,
                                "Un e-mail de réinitialisation vous a été envoyé."
                        );
                    } else {
                        sendResult(
                                "resetPassword",
                                false,
                                translateError(task.getException())
                        );
                    }
                });
    }

    // ========================================
    // VÉRIFICATION DE SESSION
    // ========================================

    @JavascriptInterface
    public void checkSession() {

        FirebaseUser user = auth.getCurrentUser();

        if (user != null) {
            sendSessionResult(true, user.getUid());
        } else {
            sendSessionResult(false, "");
        }
    }

    private void sendSessionResult(boolean connected, String uid) {

        String safeUid = JSONObject.quote(
                uid != null ? uid : ""
        );

        String javascript =
                "if (typeof window.onSessionResult === 'function') {" +
                        "window.onSessionResult(" +
                        connected + "," +
                        safeUid +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // DÉCONNEXION
    // ========================================

    @JavascriptInterface
    public void logout() {

        auth.signOut();

        webView.post(() ->
                webView.evaluateJavascript(
                        "if (typeof window.onLogoutResult === 'function') {" +
                                "window.onLogoutResult(true);" +
                                "}",
                        null
                )
        );
    }

    // ========================================
    // GESTION DES ERREURS
    // ========================================

    private boolean isEmpty(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String translateError(Exception exception) {

        if (exception instanceof FirebaseAuthException) {

            String code = ((FirebaseAuthException) exception)
                    .getErrorCode()
                    .toLowerCase();

            if (code.contains("invalid-email")) {
                return "L'adresse e-mail n'est pas valide.";
            }

            if (code.contains("email-already-in-use")) {
                return "Cette adresse e-mail est déjà utilisée.";
            }

            if (code.contains("weak-password")) {
                return "Le mot de passe est trop faible.";
            }

            if (code.contains("user-not-found")) {
                return "Aucun compte ne correspond à cette adresse e-mail.";
            }

            if (code.contains("wrong-password")
                    || code.contains("invalid-credential")) {
                return "Adresse e-mail ou mot de passe incorrect.";
            }

            if (code.contains("too-many-requests")) {
                return "Trop de tentatives. Réessayez plus tard.";
            }

            if (code.contains("network-request-failed")) {
                return "Problème de connexion Internet.";
            }
        }

        Log.e(TAG, "Erreur Firebase Authentication", exception);

        return "Une erreur est survenue. Veuillez réessayer.";
    }

    // ========================================
    // RETOUR DES RÉSULTATS AUTHENTIFICATION
    // ========================================

    private void sendResult(
            String action,
            boolean success,
            String message
    ) {

        String safeAction = JSONObject.quote(
                action != null ? action : ""
        );

        String safeMessage = JSONObject.quote(
                message != null ? message : ""
        );

        String javascript =
                "if (typeof window.onAuthResult === 'function') {" +
                        "window.onAuthResult(" +
                        safeAction + "," +
                        success + "," +
                        safeMessage +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // RÉCUPÉRATION DES DONNÉES DU DASHBOARD
    // ========================================

    @JavascriptInterface
    public void getDashboardData() {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendDashboardResult(
                    false,
                    null,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        String uid = user.getUid();

        Log.d(TAG, "DASHBOARD - UID : " + uid);
        Log.d(TAG, "Début du chargement du Dashboard");

        db.collection("users")
                .document(uid)
                .get()
                .addOnSuccessListener(profileDocument -> {

                    if (!profileDocument.exists()) {

                        sendDashboardResult(
                                false,
                                null,
                                "Votre profil utilisateur est introuvable."
                        );
                        return;
                    }

                    Map<String, Object> result = new HashMap<>();

                    // PROFIL

                    Map<String, Object> profile = new HashMap<>();

                    profile.put(
                            "firstName",
                            profileDocument.getString("firstName")
                    );

                    profile.put(
                            "lastName",
                            profileDocument.getString("lastName")
                    );

                    profile.put(
                            "email",
                            profileDocument.getString("email")
                    );

                    profile.put(
                            "currency",
                            profileDocument.getString("currency")
                    );

                    profile.put(
                            "createdAt",
                            getDateMillis(profileDocument.get("createdAt"))
                    );

                    result.put("profile", profile);

                    Log.d(TAG, "Profil récupéré");

                    // TRANSACTIONS

                    db.collection("users")
                            .document(uid)
                            .collection("transactions")
                            .get()
                            .addOnSuccessListener(transactionDocuments -> {

                                Log.d(
                                        TAG,
                                        "DASHBOARD - NOMBRE : "
                                                + transactionDocuments.size()
                                );

                                List<Map<String, Object>> transactions =
                                        new ArrayList<>();

                                for (DocumentSnapshot document :
                                        transactionDocuments.getDocuments()) {

                                    Map<String, Object> transaction =
                                            new HashMap<>();

                                    transaction.put("id", document.getId());

                                    transaction.put(
                                            "description",
                                            document.getString("description")
                                    );

                                    transaction.put(
                                            "amount",
                                            document.get("amount")
                                    );

                                    transaction.put(
                                            "type",
                                            document.getString("type")
                                    );

                                    transaction.put(
                                            "category",
                                            document.getString("category")
                                    );

                                    transaction.put(
                                            "date",
                                            getDateMillis(document.get("date"))
                                    );

                                    transactions.add(transaction);
                                }

                                result.put("transactions", transactions);

                                Log.d(
                                        TAG,
                                        "DASHBOARD TRANSACTIONS : "
                                                + transactions.size()
                                );

                                // BUDGETS

                                db.collection("users")
                                        .document(uid)
                                        .collection("budgets")
                                        .get()
                                        .addOnSuccessListener(budgetDocuments -> {

                                            List<Map<String, Object>> budgets =
                                                    new ArrayList<>();

                                            for (DocumentSnapshot document :
                                                    budgetDocuments.getDocuments()) {

                                                Map<String, Object> budget =
                                                        document.getData();

                                                if (budget != null) {

                                                    Map<String, Object> safeBudget =
                                                            new HashMap<>();

                                                    for (Map.Entry<String, Object> entry
                                                            : budget.entrySet()) {

                                                        safeBudget.put(
                                                                entry.getKey(),
                                                                convertFirestoreValue(
                                                                        entry.getValue()
                                                                )
                                                        );
                                                    }

                                                    safeBudget.put(
                                                            "id",
                                                            document.getId()
                                                    );

                                                    budgets.add(safeBudget);
                                                }
                                            }

                                            result.put("budgets", budgets);

                                            Log.d(
                                                    TAG,
                                                    "Budgets récupérés : "
                                                            + budgets.size()
                                            );

                                            sendDashboardResult(
                                                    true,
                                                    result,
                                                    "Données récupérées avec succès."
                                            );
                                        })
                                        .addOnFailureListener(exception -> {

                                            Log.e(
                                                    TAG,
                                                    "Erreur lecture budgets",
                                                    exception
                                            );

                                            sendDashboardResult(
                                                    false,
                                                    null,
                                                    "Impossible de récupérer les budgets : "
                                                            + exception.getMessage()
                                            );
                                        });
                            })
                            .addOnFailureListener(exception -> {

                                Log.e(
                                        TAG,
                                        "Erreur lecture transactions",
                                        exception
                                );

                                sendDashboardResult(
                                        false,
                                        null,
                                        "Impossible de récupérer les transactions : "
                                                + exception.getMessage()
                                );
                            });
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur lecture profil", exception);

                    sendDashboardResult(
                            false,
                            null,
                            "Impossible de récupérer votre profil : "
                                    + exception.getMessage()
                    );
                });
    }

    // ========================================
    // CONVERSION DES DATES
    // ========================================

    private long getDateMillis(Object value) {

        if (value instanceof Timestamp) {
            return ((Timestamp) value).toDate().getTime();
        }

        if (value instanceof Date) {
            return ((Date) value).getTime();
        }

        if (value instanceof Number) {
            return ((Number) value).longValue();
        }

        return 0;
    }

    // ========================================
    // CONVERSION FIRESTORE VERS JSON
    // ========================================

    private Object convertFirestoreValue(Object value) {

        if (value == null) {
            return JSONObject.NULL;
        }

        if (value instanceof Timestamp) {
            return ((Timestamp) value).toDate().getTime();
        }

        if (value instanceof Date) {
            return ((Date) value).getTime();
        }

        if (value instanceof Map) {

            JSONObject jsonObject = new JSONObject();

            Map<?, ?> map = (Map<?, ?>) value;

            for (Map.Entry<?, ?> entry : map.entrySet()) {

                try {
                    jsonObject.put(
                            String.valueOf(entry.getKey()),
                            convertFirestoreValue(entry.getValue())
                    );

                } catch (JSONException e) {
                    Log.e(TAG, "Erreur conversion Map", e);
                }
            }

            return jsonObject;
        }

        if (value instanceof List) {

            JSONArray jsonArray = new JSONArray();

            for (Object item : (List<?>) value) {
                jsonArray.put(convertFirestoreValue(item));
            }

            return jsonArray;
        }

        if (value instanceof JSONObject || value instanceof JSONArray) {
            return value;
        }

        if (value instanceof String
                || value instanceof Number
                || value instanceof Boolean) {
            return value;
        }

        return value.toString();
    }

    // ========================================
    // RETOUR DES DONNÉES DU DASHBOARD
    // VERS JAVASCRIPT
    // ========================================

    private void sendDashboardResult(
            boolean success,
            Map<String, Object> data,
            String message
    ) {

        try {

            JSONObject jsonData = new JSONObject();

            if (data != null) {

                for (Map.Entry<String, Object> entry : data.entrySet()) {

                    jsonData.put(
                            entry.getKey(),
                            convertFirestoreValue(entry.getValue())
                    );
                }
            }

            String safeMessage = JSONObject.quote(
                    message != null ? message : ""
            );

            String javascript =
                    "if (typeof window.onDashboardData === 'function') {" +
                            "window.onDashboardData(" +
                            success + "," +
                            jsonData.toString() + "," +
                            safeMessage +
                            ");" +
                            "} else {" +
                            "console.error('Callback Dashboard introuvable');" +
                            "}";

            webView.post(() -> {

                webView.evaluateJavascript(javascript, result -> {
                    Log.d(
                            TAG,
                            "Résultat JavaScript Dashboard : " + result
                    );
                });
            });

        } catch (Exception e) {

            Log.e(TAG, "Erreur envoi Dashboard", e);

            webView.post(() ->
                    webView.evaluateJavascript(
                            "if (typeof window.onDashboardData === 'function') {" +
                                    "window.onDashboardData(false, {}, " +
                                    JSONObject.quote("Erreur de conversion des données.") +
                                    ");" +
                                    "}",
                            null
                    )
            );
        }
    }

    // ========================================
    // CHARGEMENT DES TRANSACTIONS
    // ========================================

    @JavascriptInterface
    public void getTransactions() {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendTransactionsResult(
                    false,
                    null,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        String uid = user.getUid();

        Log.d(TAG, "TRANSACTIONS PAGE - UID : " + uid);

        db.collection("users")
                .document(uid)
                .collection("transactions")
                .get()
                .addOnSuccessListener(snapshot -> {

                    Log.d(
                            TAG,
                            "TRANSACTIONS PAGE - NOMBRE : " + snapshot.size()
                    );

                    JSONArray transactions = new JSONArray();

                    for (DocumentSnapshot document :
                            snapshot.getDocuments()) {

                        Map<String, Object> transaction = new HashMap<>();

                        transaction.put("id", document.getId());

                        transaction.put(
                                "description",
                                document.getString("description")
                        );

                        transaction.put(
                                "amount",
                                document.get("amount")
                        );

                        transaction.put(
                                "type",
                                document.getString("type")
                        );

                        transaction.put(
                                "category",
                                document.getString("category")
                        );

                        transaction.put(
                                "date",
                                getDateMillis(document.get("date"))
                        );

                        transactions.put(new JSONObject(transaction));
                    }

                    Log.d(
                            TAG,
                            "Transactions chargées : " + transactions.length()
                    );

                    sendTransactionsResult(
                            true,
                            transactions,
                            "Transactions chargées."
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur chargement transactions", exception);

                    sendTransactionsResult(
                            false,
                            null,
                            "Impossible de charger les transactions."
                    );
                });
    }

    // ========================================
    // AJOUTER UNE TRANSACTION
    // ========================================

    @JavascriptInterface
    public void addTransaction(
            String description,
            double amount,
            String type,
            String category,
            long dateMillis
    ) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendTransactionSaveResult(
                    false,
                    "Veuillez vous reconnecter.",
                    ""
            );
            return;
        }

        if (description == null
                || description.trim().isEmpty()
                || category == null
                || category.trim().isEmpty()
                || !Double.isFinite(amount)
                || amount <= 0
                || dateMillis <= 0) {

            sendTransactionSaveResult(
                    false,
                    "Veuillez vérifier les informations saisies.",
                    ""
            );
            return;
        }

        String normalizedType;

        if ("income".equalsIgnoreCase(type)
                || "revenu".equalsIgnoreCase(type)) {

            normalizedType = "revenu";

        } else if ("expense".equalsIgnoreCase(type)
                || "depense".equalsIgnoreCase(type)
                || "dépense".equalsIgnoreCase(type)) {

            normalizedType = "depense";

        } else {

            sendTransactionSaveResult(
                    false,
                    "Type de transaction invalide.",
                    ""
            );
            return;
        }

        String uid = user.getUid();

        Map<String, Object> transaction = new HashMap<>();

        transaction.put("description", description.trim());
        transaction.put("amount", amount);
        transaction.put("type", normalizedType);
        transaction.put("category", category.trim());
        transaction.put("date", new Timestamp(new Date(dateMillis)));
        transaction.put("createdAt", FieldValue.serverTimestamp());

        db.collection("users")
                .document(uid)
                .collection("transactions")
                .add(transaction)
                .addOnSuccessListener(documentReference -> {

                    sendTransactionSaveResult(
                            true,
                            "Transaction enregistrée avec succès.",
                            documentReference.getId()
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur ajout transaction", exception);

                    sendTransactionSaveResult(
                            false,
                            "Impossible d'enregistrer la transaction.",
                            ""
                    );
                });
    }

    // ========================================
    // SUPPRIMER UNE TRANSACTION
    // ========================================

    @JavascriptInterface
    public void deleteTransaction(String transactionId) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendTransactionDeleteResult(
                    false,
                    "Veuillez vous reconnecter."
            );
            return;
        }

        if (transactionId == null
                || transactionId.trim().isEmpty()) {

            sendTransactionDeleteResult(
                    false,
                    "Transaction invalide."
            );
            return;
        }

        String uid = user.getUid();

        db.collection("users")
                .document(uid)
                .collection("transactions")
                .document(transactionId)
                .delete()
                .addOnSuccessListener(unused -> {

                    sendTransactionDeleteResult(
                            true,
                            "Transaction supprimée."
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur suppression transaction", exception);

                    sendTransactionDeleteResult(
                            false,
                            "Impossible de supprimer la transaction."
                    );
                });
    }

    // ========================================
    // RETOUR DU CHARGEMENT DES TRANSACTIONS
    // ========================================

    private void sendTransactionsResult(
            boolean success,
            JSONArray transactions,
            String message
    ) {

        JSONArray safeTransactions =
                transactions == null
                        ? new JSONArray()
                        : transactions;

        String javascript =
                "if (typeof window.onTransactionsLoaded === 'function') {" +
                        "window.onTransactionsLoaded(" +
                        success + "," +
                        safeTransactions.toString() + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // RETOUR DE L'AJOUT D'UNE TRANSACTION
    // ========================================

    private void sendTransactionSaveResult(
            boolean success,
            String message,
            String id
    ) {

        String javascript =
                "if (typeof window.onTransactionSaveResult === 'function') {" +
                        "window.onTransactionSaveResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") + "," +
                        JSONObject.quote(id != null ? id : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // RETOUR DE LA SUPPRESSION
    // ========================================

    private void sendTransactionDeleteResult(
            boolean success,
            String message
    ) {

        String javascript =
                "if (typeof window.onTransactionDeleteResult === 'function') {" +
                        "window.onTransactionDeleteResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // CHARGEMENT DES BUDGETS ET TRANSACTIONS
    // ========================================

    @JavascriptInterface
    public void getBudgets() {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendBudgetsResult(
                    false,
                    null,
                    null,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        String uid = user.getUid();

        Log.d(TAG, "BUDGET - UID : " + uid);

        db.collection("users")
                .document(uid)
                .collection("budgets")
                .get()
                .addOnSuccessListener(budgetDocuments -> {

                    JSONArray budgets = new JSONArray();

                    for (DocumentSnapshot document :
                            budgetDocuments.getDocuments()) {

                        Map<String, Object> budget = document.getData();

                        if (budget == null) {
                            continue;
                        }

                        JSONObject jsonBudget = new JSONObject();

                        try {

                            for (Map.Entry<String, Object> entry :
                                    budget.entrySet()) {

                                jsonBudget.put(
                                        entry.getKey(),
                                        convertFirestoreValue(entry.getValue())
                                );
                            }

                            jsonBudget.put("id", document.getId());

                            budgets.put(jsonBudget);

                        } catch (JSONException e) {

                            Log.e(TAG, "Erreur conversion budget", e);
                        }
                    }

                    Log.d(
                            TAG,
                            "BUDGET - NOMBRE : " + budgets.length()
                    );

                    // RÉCUPÉRATION DES TRANSACTIONS

                    db.collection("users")
                            .document(uid)
                            .collection("transactions")
                            .get()
                            .addOnSuccessListener(transactionDocuments -> {

                                JSONArray transactions = new JSONArray();

                                for (DocumentSnapshot document :
                                        transactionDocuments.getDocuments()) {

                                    JSONObject transaction = new JSONObject();

                                    try {

                                        transaction.put(
                                                "id",
                                                document.getId()
                                        );

                                        transaction.put(
                                                "description",
                                                document.getString("description")
                                        );

                                        transaction.put(
                                                "amount",
                                                document.get("amount")
                                        );

                                        transaction.put(
                                                "type",
                                                document.getString("type")
                                        );

                                        transaction.put(
                                                "category",
                                                document.getString("category")
                                        );

                                        transaction.put(
                                                "date",
                                                getDateMillis(document.get("date"))
                                        );

                                        transactions.put(transaction);

                                    } catch (JSONException e) {

                                        Log.e(
                                                TAG,
                                                "Erreur conversion transaction",
                                                e
                                        );
                                    }
                                }

                                Log.d(
                                        TAG,
                                        "BUDGET - TRANSACTIONS : "
                                                + transactions.length()
                                );

                                sendBudgetsResult(
                                        true,
                                        budgets,
                                        transactions,
                                        "Budgets chargés avec succès."
                                );
                            })
                            .addOnFailureListener(exception -> {

                                Log.e(
                                        TAG,
                                        "Erreur récupération transactions Budget",
                                        exception
                                );

                                sendBudgetsResult(
                                        false,
                                        null,
                                        null,
                                        "Impossible de récupérer les transactions."
                                );
                            });
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur récupération budgets", exception);

                    sendBudgetsResult(
                            false,
                            null,
                            null,
                            "Impossible de récupérer les budgets."
                    );
                });
    }

    // ========================================
    // RETOUR DES BUDGETS VERS JAVASCRIPT
    // ========================================

    private void sendBudgetsResult(
            boolean success,
            JSONArray budgets,
            JSONArray transactions,
            String message
    ) {

        JSONArray safeBudgets = budgets == null
                ? new JSONArray()
                : budgets;

        JSONArray safeTransactions = transactions == null
                ? new JSONArray()
                : transactions;

        String javascript =
                "if (typeof window.onBudgetsLoaded === 'function') {" +
                        "window.onBudgetsLoaded(" +
                        success + "," +
                        safeBudgets.toString() + "," +
                        safeTransactions.toString() + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // ENREGISTREMENT D'UN BUDGET
    // ========================================

    @JavascriptInterface
    public void saveBudget(
            String type,
            String name,
            double amount
    ) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {

            sendBudgetSaveResult(
                    false,
                    "Veuillez vous reconnecter.",
                    ""
            );
            return;
        }

        if (type == null
                || name == null
                || name.trim().isEmpty()
                || !Double.isFinite(amount)
                || amount <= 0) {

            sendBudgetSaveResult(
                    false,
                    "Veuillez vérifier les informations saisies.",
                    ""
            );
            return;
        }

        String normalizedType = type.trim().toLowerCase();

        if (!normalizedType.equals("monthly")
                && !normalizedType.equals("category")
                && !normalizedType.equals("goal")) {

            sendBudgetSaveResult(
                    false,
                    "Type de budget invalide.",
                    ""
            );
            return;
        }

        String uid = user.getUid();

        String currentMonth = new SimpleDateFormat(
                "yyyy-MM",
                Locale.US
        ).format(new Date());

        Map<String, Object> budgetData = new HashMap<>();

        budgetData.put("type", normalizedType);
        budgetData.put("name", name.trim());
        budgetData.put("amount", amount);

        if (normalizedType.equals("monthly")
                || normalizedType.equals("category")) {

            budgetData.put("month", currentMonth);
        }

        if (normalizedType.equals("goal")) {

            budgetData.put("savedAmount", 0.0);
        }

        // OBJECTIF : chaque objectif est un nouveau document

        if (normalizedType.equals("goal")) {

            budgetData.put("createdAt", FieldValue.serverTimestamp());

            db.collection("users")
                    .document(uid)
                    .collection("budgets")
                    .add(budgetData)
                    .addOnSuccessListener(documentReference -> {

                        Log.d(
                                TAG,
                                "Objectif créé : " + documentReference.getId()
                        );

                        sendBudgetSaveResult(
                                true,
                                "Objectif d'épargne créé avec succès.",
                                documentReference.getId()
                        );
                    })
                    .addOnFailureListener(exception -> {

                        Log.e(TAG, "Erreur création objectif", exception);

                        sendBudgetSaveResult(
                                false,
                                "Impossible de créer l'objectif.",
                                ""
                        );
                    });

            return;
        }

        // BUDGET MENSUEL / LIMITE :
        // RECHERCHER UN DOCUMENT EXISTANT POUR ÉVITER LES DOUBLONS

        db.collection("users")
                .document(uid)
                .collection("budgets")
                .whereEqualTo("type", normalizedType)
                .whereEqualTo("month", currentMonth)
                .whereEqualTo("name", name.trim())
                .get()
                .addOnSuccessListener(snapshot -> {

                    if (!snapshot.isEmpty()) {

                        DocumentSnapshot existingDocument =
                                snapshot.getDocuments().get(0);

                        budgetData.put(
                                "updatedAt",
                                FieldValue.serverTimestamp()
                        );

                        existingDocument.getReference()
                                .update(budgetData)
                                .addOnSuccessListener(unused -> {

                                    sendBudgetSaveResult(
                                            true,
                                            normalizedType.equals("monthly")
                                                    ? "Budget mensuel mis à jour."
                                                    : "Limite de catégorie mise à jour.",
                                            existingDocument.getId()
                                    );
                                })
                                .addOnFailureListener(exception -> {

                                    Log.e(
                                            TAG,
                                            "Erreur mise à jour budget",
                                            exception
                                    );

                                    sendBudgetSaveResult(
                                            false,
                                            "Impossible de mettre à jour le budget.",
                                            ""
                                    );
                                });

                    } else {

                        budgetData.put(
                                "createdAt",
                                FieldValue.serverTimestamp()
                        );

                        db.collection("users")
                                .document(uid)
                                .collection("budgets")
                                .add(budgetData)
                                .addOnSuccessListener(documentReference -> {

                                    sendBudgetSaveResult(
                                            true,
                                            normalizedType.equals("monthly")
                                                    ? "Budget mensuel enregistré."
                                                    : "Limite de catégorie enregistrée.",
                                            documentReference.getId()
                                    );
                                })
                                .addOnFailureListener(exception -> {

                                    Log.e(
                                            TAG,
                                            "Erreur enregistrement budget",
                                            exception
                                    );

                                    sendBudgetSaveResult(
                                            false,
                                            "Impossible d'enregistrer le budget.",
                                            ""
                                    );
                                });
                    }
                })
                .addOnFailureListener(exception -> {

                    Log.e(
                            TAG,
                            "Erreur recherche budget existant",
                            exception
                    );

                    sendBudgetSaveResult(
                            false,
                            "Impossible de vérifier le budget existant.",
                            ""
                    );
                });
    }

    // ========================================
    // RETOUR ENREGISTREMENT BUDGET
    // ========================================

    private void sendBudgetSaveResult(
            boolean success,
            String message,
            String id
    ) {

        String javascript =
                "if (typeof window.onBudgetSaveResult === 'function') {" +
                        "window.onBudgetSaveResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") + "," +
                        JSONObject.quote(id != null ? id : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // SUPPRESSION D'UN BUDGET
    // ========================================

    @JavascriptInterface
    public void deleteBudget(String budgetId) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {

            sendBudgetDeleteResult(
                    false,
                    "Veuillez vous reconnecter."
            );
            return;
        }

        if (budgetId == null || budgetId.trim().isEmpty()) {

            sendBudgetDeleteResult(
                    false,
                    "Budget invalide."
            );
            return;
        }

        String uid = user.getUid();

        db.collection("users")
                .document(uid)
                .collection("budgets")
                .document(budgetId)
                .delete()
                .addOnSuccessListener(unused -> {

                    Log.d(TAG, "Budget supprimé : " + budgetId);

                    sendBudgetDeleteResult(
                            true,
                            "Élément supprimé avec succès."
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur suppression budget", exception);

                    sendBudgetDeleteResult(
                            false,
                            "Impossible de supprimer cet élément."
                    );
                });
    }

    // ========================================
    // RETOUR SUPPRESSION BUDGET
    // ========================================

    private void sendBudgetDeleteResult(
            boolean success,
            String message
    ) {

        String javascript =
                "if (typeof window.onBudgetDeleteResult === 'function') {" +
                        "window.onBudgetDeleteResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }


    // ========================================
    // RÉCUPÉRATION DU PROFIL
    // ========================================

    @JavascriptInterface
    public void getProfile() {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendProfileResult(
                    false,
                    null,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        String uid = user.getUid();

        db.collection("users")
                .document(uid)
                .get()
                .addOnSuccessListener(document -> {

                    if (!document.exists()) {
                        sendProfileResult(
                                false,
                                null,
                                "Votre profil est introuvable."
                        );
                        return;
                    }

                    try {

                        JSONObject profile = new JSONObject();

                        profile.put(
                                "firstName",
                                document.getString("firstName")
                        );

                        profile.put(
                                "lastName",
                                document.getString("lastName")
                        );

                        profile.put(
                                "email",
                                user.getEmail()
                        );

                        profile.put(
                                "currency",
                                document.getString("currency") != null
                                        ? document.getString("currency")
                                        : "TND"
                        );

                        sendProfileResult(
                                true,
                                profile,
                                "Profil chargé avec succès."
                        );

                    } catch (JSONException exception) {

                        Log.e(TAG, "Erreur conversion profil", exception);

                        sendProfileResult(
                                false,
                                null,
                                "Impossible de lire les informations du profil."
                        );
                    }
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur récupération profil", exception);

                    sendProfileResult(
                            false,
                            null,
                            "Impossible de récupérer votre profil."
                    );
                });
    }

    // ========================================
    // MODIFICATION DU PROFIL
    // ========================================

    @JavascriptInterface
    public void updateProfile(String firstName, String lastName) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendProfileUpdateResult(
                    false,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        if (isEmpty(firstName) || isEmpty(lastName)) {
            sendProfileUpdateResult(
                    false,
                    "Veuillez remplir le prénom et le nom."
            );
            return;
        }

        if (firstName.trim().length() > 50
                || lastName.trim().length() > 50) {

            sendProfileUpdateResult(
                    false,
                    "Le prénom et le nom ne doivent pas dépasser 50 caractères."
            );
            return;
        }

        String uid = user.getUid();

        Map<String, Object> updates = new HashMap<>();

        updates.put("firstName", firstName.trim());
        updates.put("lastName", lastName.trim());

        db.collection("users")
                .document(uid)
                .update(updates)
                .addOnSuccessListener(unused -> {

                    Log.d(TAG, "Profil modifié : " + uid);

                    sendProfileUpdateResult(
                            true,
                            "Votre profil a été modifié avec succès."
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur modification profil", exception);

                    sendProfileUpdateResult(
                            false,
                            "Impossible de modifier votre profil."
                    );
                });
    }

    // ========================================
    // RETOUR DES DONNÉES DU PROFIL
    // ========================================

    private void sendProfileResult(
            boolean success,
            JSONObject profile,
            String message
    ) {

        JSONObject safeProfile = profile == null
                ? new JSONObject()
                : profile;

        String javascript =
                "if (typeof window.onProfileLoaded === 'function') {" +
                        "window.onProfileLoaded(" +
                        success + "," +
                        safeProfile.toString() + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
    // RETOUR MODIFICATION DU PROFIL
    // ========================================

    private void sendProfileUpdateResult(
            boolean success,
            String message
    ) {

        String javascript =
                "if (typeof window.onProfileUpdateResult === 'function') {" +
                        "window.onProfileUpdateResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

    // ========================================
// MODIFICATION DE LA DEVISE
// ========================================

    @JavascriptInterface
    public void updateCurrency(String currency) {

        FirebaseUser user = auth.getCurrentUser();

        if (user == null) {
            sendCurrencyUpdateResult(
                    false,
                    "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        List<String> allowedCurrencies = new ArrayList<>();

        allowedCurrencies.add("TND");
        allowedCurrencies.add("EUR");
        allowedCurrencies.add("USD");
        allowedCurrencies.add("GBP");
        allowedCurrencies.add("CAD");
        allowedCurrencies.add("CHF");
        allowedCurrencies.add("DZD");
        allowedCurrencies.add("MAD");
        allowedCurrencies.add("SAR");

        if (currency == null ||
                !allowedCurrencies.contains(currency.trim().toUpperCase())) {

            sendCurrencyUpdateResult(
                    false,
                    "Devise non autorisée."
            );
            return;
        }

        String selectedCurrency = currency.trim().toUpperCase();

        db.collection("users")
                .document(user.getUid())
                .update("currency", selectedCurrency)
                .addOnSuccessListener(unused -> {

                    Log.d(TAG, "Devise modifiée : " + selectedCurrency);

                    sendCurrencyUpdateResult(
                            true,
                            "Devise modifiée avec succès."
                    );
                })
                .addOnFailureListener(exception -> {

                    Log.e(TAG, "Erreur modification devise", exception);

                    sendCurrencyUpdateResult(
                            false,
                            "Impossible de modifier la devise."
                    );
                });
    }

// ========================================
// RETOUR MODIFICATION DEVISE
// ========================================

    private void sendCurrencyUpdateResult(
            boolean success,
            String message
    ) {

        String javascript =
                "if (typeof window.onCurrencyUpdateResult === 'function') {" +
                        "window.onCurrencyUpdateResult(" +
                        success + "," +
                        JSONObject.quote(message != null ? message : "") +
                        ");" +
                        "}";

        webView.post(() ->
                webView.evaluateJavascript(javascript, null)
        );
    }

}
