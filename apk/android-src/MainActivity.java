package fr.almeldawy.budgetplanner;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private ActivityResultLauncher<Intent> choixFichier;
    private String aEcrire;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        choixFichier = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), r -> {
            boolean ok = r.getResultCode() == Activity.RESULT_OK && r.getData() != null && ecrire(r.getData().getData());
            getBridge().getWebView().evaluateJavascript("window.apresEnregistrement && window.apresEnregistrement(" + ok + ")", null);
            aEcrire = null;
        });
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        int c = Color.parseColor("#F6F7F9");
        getWindow().getDecorView().setBackgroundColor(c);
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        final WebView page = getBridge().getWebView();
        if (page.getParent() instanceof View) ((View) page.getParent()).setBackgroundColor(c);
        page.addJavascriptInterface(new Api(), "AndroidBudget");
        page.reload(); // le pont n'est visible par la page qu'au chargement suivant
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Retour : ferme la fenêtre ouverte ou revient à l'onglet Budget, puis quitte
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                page.evaluateJavascript("!!(window.retourAndroid && window.retourAndroid())", v -> {
                    if ("true".equals(v)) return;
                    finish();
                });
            }
        });
        pleinEcran();
    }

    private boolean ecrire(Uri fichier) {
        // Android a pu fermer l'appli pendant le choix du dossier : ne pas laisser un fichier vide
        if (aEcrire == null || fichier == null) {
            try { android.provider.DocumentsContract.deleteDocument(getContentResolver(), fichier); } catch (Exception ignore) { }
            Toast.makeText(this, "Enregistrement interrompu. Recommencez.", Toast.LENGTH_LONG).show();
            return false;
        }
        String m;
        boolean ok = false;
        try (OutputStream s = getContentResolver().openOutputStream(fichier, "wt")) {
            s.write(aEcrire.getBytes(StandardCharsets.UTF_8));
            m = "Fichier enregistré";
            ok = true;
        } catch (Exception e) { m = "Le fichier n'a pas pu être enregistré"; }
        Toast.makeText(this, m, Toast.LENGTH_LONG).show();
        return ok;
    }

    /** Plein écran : barres d'Android masquées, un glissement depuis le bord les ramène un instant. */
    private void pleinEcran() {
        WindowInsetsControllerCompat w = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        w.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        w.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) pleinEcran();
    }

    /** Pont avec la page : window.AndroidBudget */
    class Api {
        /** Fond autour de l'appareil photo, accordé au thème clair ou sombre */
        @JavascriptInterface
        public void couleur(final String fond, final boolean sombre) {
            runOnUiThread(() -> {
                int c = Color.parseColor(fond);
                getWindow().getDecorView().setBackgroundColor(c);
                getWindow().setStatusBarColor(c);
                getWindow().setNavigationBarColor(c);
                View parent = (View) getBridge().getWebView().getParent();
                if (parent != null) parent.setBackgroundColor(c);
                WindowInsetsControllerCompat w = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                w.setAppearanceLightStatusBars(!sombre);
                w.setAppearanceLightNavigationBars(!sombre);
            });
        }

        @JavascriptInterface
        public void ecran(final boolean allume) {
            runOnUiThread(() -> {
                if (allume) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void enregistrer(final String nom, final String type, final String contenu) {
            runOnUiThread(() -> {
                aEcrire = contenu;
                choixFichier.launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, nom));
            });
        }
    }
}
