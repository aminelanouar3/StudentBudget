
package com.example.studentbudget;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

public class MainActivity extends AppCompatActivity {

    private WebView webView;
    private SwipeRefreshLayout swipeRefreshLayout;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        swipeRefreshLayout = findViewById(R.id.swipeRefreshLayout);
        webView = findViewById(R.id.webView);

        // Configuration du Pull-to-Refresh.
        swipeRefreshLayout.setOnRefreshListener(() -> {
            webView.reload();
        });

        // Le rafraîchissement est autorisé uniquement lorsque
        // le WebView est arrivé tout en haut de la page.
        swipeRefreshLayout.setOnChildScrollUpCallback(
                (parent, child) ->
                        webView != null && webView.canScrollVertically(-1)
        );

        WebSettings settings = webView.getSettings();

        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);

        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        settings.setMixedContentMode(
                WebSettings.MIXED_CONTENT_NEVER_ALLOW
        );

        WebViewAssetLoader assetLoader =
                new WebViewAssetLoader.Builder()
                        .addPathHandler(
                                "/assets/",
                                new WebViewAssetLoader.AssetsPathHandler(this)
                        )
                        .build();

        webView.setWebViewClient(new WebViewClientCompat() {

            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view,
                    WebResourceRequest request
            ) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view,
                    WebResourceRequest request
            ) {
                String host = request.getUrl().getHost();
                String path = request.getUrl().getPath();

                // Autoriser uniquement les pages locales de l'application.
                return !"appassets.androidplatform.net".equals(host)
                        || path == null
                        || !path.startsWith("/assets/www/");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);

                // Arrêter le spinner à la fin du chargement.
                if (swipeRefreshLayout != null) {
                    swipeRefreshLayout.setRefreshing(false);
                }
            }

        });

        webView.setWebChromeClient(new android.webkit.WebChromeClient());

        // Interface Java accessible depuis les pages locales.
        webView.addJavascriptInterface(
                new WebAppInterface(webView),
                "StudentBudget"
        );

        webView.loadUrl(
                "https://appassets.androidplatform.net/assets/www/login.html"
        );

        // Gestion du bouton Retour Android.
        getOnBackPressedDispatcher().addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        if (webView != null && webView.canGoBack()) {
                            webView.goBack();
                        } else {
                            finish();
                        }
                    }
                }
        );
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("StudentBudget");
            webView.destroy();
            webView = null;
        }

        super.onDestroy();
    }
}
