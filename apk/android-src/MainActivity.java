package fr.almeldawy.budgetplanner;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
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
import androidx.core.content.FileProvider;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private ActivityResultLauncher<Intent> choixFichier;
    private String aEcrire;
    private volatile String recu; // fichier envoyé par une autre appli, en attente d'être lu par la page
    /* Verrouillage facultatif : empreinte, visage ou code du téléphone, demandés par Android lui-même */
    private static final long DELAI = 60_000;
    private ActivityResultLauncher<Intent> choixCode;
    private SharedPreferences reglages;
    private boolean verrouActif, ferme, demande;
    private Boolean activer; // non nul : la demande en cours sert à changer le réglage
    private long parti;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        choixFichier = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), r -> {
            boolean ok = r.getResultCode() == Activity.RESULT_OK && r.getData() != null && ecrire(r.getData().getData());
            getBridge().getWebView().evaluateJavascript("window.apresEnregistrement && window.apresEnregistrement(" + ok + ")", null);
            aEcrire = null;
        });
        choixCode = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), r -> {
            demande = false;
            boolean ok = r.getResultCode() == Activity.RESULT_OK;
            if (activer != null) {
                if (ok) regler(activer);
                dire(ok ? (activer ? "Verrouillage activé" : "Verrouillage désactivé") : "Réglage non modifié");
                activer = null;
            } else if (ok) ouvrir();
            else finish();
        });
        super.onCreate(savedInstanceState);
        reglages = getSharedPreferences("verrou", MODE_PRIVATE);
        verrouActif = reglages.getBoolean("actif", false);
        cacher();
        if (verrouActif) fermer();
        if (savedInstanceState == null) recevoir(getIntent());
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

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        recevoir(i);
    }

    /** « Ouvrir avec » ou « Partager vers » depuis WhatsApp, Telegram, les fichiers… La page vérifie le contenu et demande confirmation. */
    @SuppressWarnings("deprecation")
    private void recevoir(Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        final Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        if (u == null || !"content".equals(u.getScheme())) return;
        new Thread(() -> {
            try (InputStream e = getContentResolver().openInputStream(u); ByteArrayOutputStream s = new ByteArrayOutputStream()) {
                byte[] b = new byte[65536];
                for (int n; (n = e.read(b)) > 0; ) {
                    s.write(b, 0, n);
                    if (s.size() > 30_000_000) throw new java.io.IOException("trop gros");
                }
                recu = new String(s.toByteArray(), StandardCharsets.UTF_8);
                runOnUiThread(() -> getBridge().getWebView().evaluateJavascript("window.fichierRecu && window.fichierRecu()", null));
            } catch (Exception x) {
                runOnUiThread(() -> Toast.makeText(this, "Ce fichier n'a pas pu être lu", Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    /** Contenu masqué dans la liste des applis récentes quand le verrouillage est actif */
    private void cacher() {
        if (verrouActif) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    private void regler(boolean actif) {
        verrouActif = actif;
        reglages.edit().putBoolean("actif", actif).apply();
        cacher();
    }

    private void dire(String m) {
        getBridge().getWebView().evaluateJavascript("window.apresVerrou && window.apresVerrou(" + verrouActif + ", '" + m + "')", null);
    }

    private Intent demandeCode(String texte) {
        KeyguardManager k = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        return k == null || !k.isDeviceSecure() ? null : k.createConfirmDeviceCredentialIntent("Budget Planner", texte);
    }

    private void fermer() {
        ferme = true;
        getBridge().getWebView().setVisibility(View.INVISIBLE);
    }

    private void ouvrir() {
        ferme = false;
        getBridge().getWebView().setVisibility(View.VISIBLE);
    }

    @Override
    public void onStop() {
        super.onStop();
        if (!ferme) parti = SystemClock.elapsedRealtime();
    }

    @Override
    public void onStart() {
        super.onStart();
        if (verrouActif && !ferme && !demande && parti > 0 && SystemClock.elapsedRealtime() - parti > DELAI) fermer();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (!ferme || demande) return;
        Intent i = demandeCode("Déverrouillez pour voir votre budget");
        if (i == null) { // le téléphone n'a plus de code : il n'y a plus rien à demander
            regler(false);
            ouvrir();
            return;
        }
        demande = true;
        choixCode.launch(i);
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

        /** Menu de partage d'Android, avec une copie temporaire du fichier */
        @JavascriptInterface
        public void partager(final String nom, final String contenu) {
            try {
                File d = new File(getCacheDir(), "partage");
                d.mkdirs();
                File[] vieux = d.listFiles();
                if (vieux != null) for (File v : vieux) v.delete();
                File f = new File(d, new File(nom).getName());
                try (FileOutputStream s = new FileOutputStream(f)) { s.write(contenu.getBytes(StandardCharsets.UTF_8)); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", f);
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/html").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri(null, u));
                Intent c = Intent.createChooser(i, "Partager ma sauvegarde");
                c.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new android.content.ComponentName[] { getComponentName() });
                runOnUiThread(() -> startActivity(c));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Le partage n'a pas pu s'ouvrir", Toast.LENGTH_LONG).show());
            }
        }

        /** Rend une seule fois le fichier reçu */
        @JavascriptInterface
        public String recu() {
            String t = recu;
            recu = null;
            return t;
        }

        @JavascriptInterface
        public boolean verrouille() {
            return verrouActif;
        }

        /** Le code est demandé pour activer comme pour désactiver */
        @JavascriptInterface
        public void verrou(final boolean actif) {
            runOnUiThread(() -> {
                if (actif == verrouActif || demande) return;
                Intent i = demandeCode(actif ? "Confirmez pour activer le verrouillage" : "Confirmez pour désactiver le verrouillage");
                if (i == null) { dire("Choisissez d\\'abord un code ou une empreinte dans les réglages du téléphone."); return; }
                activer = actif;
                demande = true;
                choixCode.launch(i);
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
