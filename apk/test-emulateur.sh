#!/bin/bash
# Test automatique de l'APK sur un émulateur Android (lancé par GitHub Actions).
set -u
PKG=fr.almeldawy.budgetplanner; APK=${1:-Budget-Planner.apk}; OUT=resultats-test; mkdir -p $OUT; ok=0; ko=0
res() { if [ "$2" = 0 ]; then echo "OK    $1"; ok=$((ok+1)); else echo "ÉCHEC $1"; ko=$((ko+1)); fi; echo "$1 : $([ "$2" = 0 ] && echo OK || echo ÉCHEC)" >> $OUT/rapport.txt; }
shot() { adb exec-out screencap -p > $OUT/$1.png; }
ui() { python3 apk/cdp.py "$1"; }
# Le téléphone virtuel met parfois à jour les services Google, ce qui coupe l'appli : on relance jusqu'à ce qu'elle tienne
lancer() { for i in 1 2 3 4; do adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 14; PID=$(adb shell pidof $PKG | tr -d '\r'); [ -n "$PID" ] || continue; adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null; ui "document.readyState" | grep -q complete && return; done; }
adb logcat -c
adb install -r "$APK"; res "Installation de l'APK" $?
adb shell settings put secure immersive_mode_confirmations confirmed
lancer; [ -n "$PID" ]; res "L'application démarre" $?
shot 1-budget
ui "window.APP_VERSION" | grep -qE "^[0-9]+$"; res "Numéro de version inscrit" $?
ui "typeof window.AndroidBudget.enregistrer" | grep -q function; res "Pont Android disponible" $?
ui "!!document.querySelector('.depart')" | grep -q true; res "Aucune donnée au premier lancement" $?
ui "document.fonts.check('16px \"Mona Sans\"')" | grep -q true; res "Police locale chargée" $?
ui "Math.abs(screen.height - innerHeight) <= 60" | grep -q true; res "Plein écran : barres du téléphone masquées" $?
adb shell dumpsys window | grep -q "KEEP_SCREEN_ON"; res "Écran maintenu allumé" $?
for v in transactions previsionnel epargnes credits memo parametres budget; do ui "location.hash='$v';'ok'" >/dev/null; sleep 2; shot 2-$v; ui "document.querySelector('.onglets [aria-current]').hash + (document.documentElement.scrollWidth <= innerWidth)" | grep -q "${v}true"; res "Onglet $v, sans débordement" $?; done
ui "document.querySelector('[data-a=nouvelle]').click();'ok'" >/dev/null; sleep 2
ui "(()=>{const z=document.querySelector('tr.edit'),c=z.querySelector('[data-l=c]');z.querySelector('[data-l=m]').value='12,50';c.value=c.querySelectorAll('option')[1].value;z.querySelector('[data-a=valider]').click();return document.querySelectorAll('.tr tbody tr:not(.edit)').length})()" | grep -q "^1$"; res "Transaction ajoutée" $?
ui "document.querySelector('[data-a=palette]').click();document.querySelector('#dlg').open" | grep -q true; adb shell input keyevent 4; sleep 2; ui "document.querySelector('#dlg').open" | grep -q true && { adb shell input keyevent 4; sleep 2; } # le premier retour peut fermer le clavier
ui "document.querySelector('#dlg').open + location.hash" | grep -q "false#transactions"; res "Le bouton retour ferme la recherche" $?
adb shell input keyevent 4; sleep 2; ui "location.hash" | grep -q "#budget"; res "Le bouton retour ramène au Budget" $?
adb shell am force-stop $PKG; sleep 2; lancer
ui "Object.values(JSON.parse(localStorage['budget-planner-hors-ligne']).annees)[0].ops[0].m" | grep -q "^1250$"; res "Données gardées après fermeture" $?
ui "document.querySelector('[data-a=enregistrer]').click();'ok'" >/dev/null; sleep 5; shot 3-enregistrer
adb shell dumpsys activity activities | grep -iE "ResumedActivity" | grep -qi documentsui; res "Enregistrer ouvre le choix du dossier" $?
adb shell input keyevent 4; sleep 2; adb shell pidof $PKG >/dev/null; res "L'application reste ouverte" $?
# Parcours au doigt : un montant tapé survit au bouton retour
ui "location.hash='transactions';'ok'" >/dev/null; sleep 2; ui "document.querySelector('.tr').scrollWidth <= innerWidth" | grep -q true; res "Transactions en cartes, sans défilement de côté" $?
ui "(()=>{const m=document.querySelector('tr.edit [data-l=m]');m.value='88';m.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()" >/dev/null
ui "window.retourAndroid();'ok'" >/dev/null; sleep 1; ui "location.hash='transactions';'ok'" >/dev/null; sleep 2; ui "document.querySelector('tr.edit [data-l=m]').value" | grep -q "88"; res "Montant tapé gardé après le bouton retour" $?
ui "location.hash='budget';'ok'" >/dev/null; sleep 2; ui "document.querySelector('.pied .b').classList.contains('reste')" | grep -q true; res "Rappel « pas encore enregistré » visible" $?
# Partage de la sauvegarde, puis ouverture du même fichier comme s'il était reçu
ui "document.querySelector('#dlg').open && document.querySelector('#dlg').close();location.hash='parametres';'ok'" >/dev/null; sleep 2; ui "document.querySelector('[data-a=partager]').click();'ok'" >/dev/null; sleep 6; shot 6-partage
adb shell dumpsys activity activities | grep -iE "ResumedActivity" | grep -qiE "chooser|resolver"; res "Partager ouvre le menu de partage" $?
adb shell input keyevent 4; sleep 3
ui "window.avantPartage=1;'ok'" >/dev/null
adb shell "am start -n $PKG/.MainActivity -a android.intent.action.VIEW -t text/html -d 'content://$PKG.fileprovider/my_cache_images/partage/Budget%20Planner%20$(adb shell date +%Y-%m-%d | tr -d '\r').html'" >/dev/null; sleep 5; shot 7-recu
ui "document.querySelector('#dlg').open + document.querySelector('#dlg').innerText" | grep -q "trueRemplacer"; res "Un fichier reçu est proposé à l'ouverture" $?
ui "document.querySelector('#dlg [data-r=\"1\"]').click();'ok'" >/dev/null; sleep 3; ui "location.hash + Object.values(JSON.parse(localStorage['budget-planner-hors-ligne']).annees)[0].ops[0].m" | grep -q "#budget1250"; res "Le fichier reçu est chargé avec ses données" $?
adb shell cmd package query-activities -a android.intent.action.SEND -t text/html | grep -q "$PKG"; res "L'appli apparaît dans « Partager vers »" $?
# Verrouillage : activé avec le code du téléphone, redemandé à l'ouverture, contenu caché en attendant
devant() { adb shell dumpsys activity activities | grep -iE "ResumedActivity"; }
taper() { for i in 1 2 3 4 5 6; do devant | grep -q "$PKG/.MainActivity" || break; sleep 2; done; adb shell input text 1234; sleep 1; adb shell input keyevent 66; sleep 4; }
ui "window.AndroidBudget.verrou(true);'ok'" >/dev/null; sleep 2; ui "window.AndroidBudget.verrouille()" | grep -q false; res "Sans code sur le téléphone, pas de verrouillage" $?
adb shell locksettings set-pin 1234 >/dev/null; sleep 2
ui "location.hash='parametres';'ok'" >/dev/null; sleep 1; ui "document.querySelector('[data-a=verrou]').click();'ok'" >/dev/null; sleep 4; shot 5-verrou-demande; taper
ui "window.AndroidBudget.verrouille() && document.querySelector('[data-a=verrou]').checked" | grep -q true; res "Verrouillage activé avec le code" $?
adb shell am force-stop $PKG; sleep 2; adb shell am start -n $PKG/.MainActivity >/dev/null; sleep 14
devant | grep -q "$PKG/.MainActivity"; [ $? != 0 ]; res "Le code est demandé à l'ouverture" $?
adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1; adb shell cat /sdcard/v.xml | grep -q "12,50"; [ $? != 0 ]; res "Le budget reste caché avant le code" $?
taper; devant | grep -q "$PKG/.MainActivity"; res "Le bon code ouvre l'appli" $?
adb shell dumpsys window windows | grep -A12 "$PKG/" | grep -qE "SECURE"; res "Contenu caché dans les applis récentes" $?
PID=$(adb shell pidof $PKG | tr -d '\r'); adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null
ui "window.AndroidBudget.verrou(false);'ok'" >/dev/null; sleep 4; taper; ui "window.AndroidBudget.verrouille()" | grep -q false; res "Verrouillage désactivé avec le code" $?
adb shell locksettings clear --old 1234 >/dev/null; sleep 1
# L'APK publié s'installe par-dessus, garde les données et n'est plus lisible par câble
if [ -n "${2:-}" ]; then
  adb install -r "$2"; res "La version publiée s'installe par-dessus" $?
  adb shell run-as $PKG ls 2>&1 | grep -qi "not debuggable"; res "Données illisibles par câble USB" $?
  adb shell dumpsys package $PKG | grep -E "^ *(pkgF|f)lags=" | grep -q ALLOW_BACKUP; [ $? != 0 ]; res "Pas de copie sur le compte Google" $?
  for i in 1 2 3 4; do adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 14; adb shell pidof $PKG >/dev/null && break; done
  adb shell pidof $PKG >/dev/null; res "La version publiée démarre" $?
  for i in 1 2 3 4 5; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > $OUT/ecran.xml; grep -q "12,50" $OUT/ecran.xml && break; sleep 4; done
  grep -q "12,50" $OUT/ecran.xml; res "La version publiée retrouve la transaction de 12,50" $?
  shot 4-version-publiee
fi
adb logcat -d > $OUT/logcat.txt; grep -E "FATAL EXCEPTION" $OUT/logcat.txt > $OUT/plantages.txt
[ ! -s $OUT/plantages.txt ]; res "Aucun plantage" $?
echo "Résultat : $ok réussis, $ko échecs" | tee -a $OUT/rapport.txt; [ $ko = 0 ]
