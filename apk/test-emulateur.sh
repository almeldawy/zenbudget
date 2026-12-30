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
adb logcat -d > $OUT/logcat.txt; grep -E "FATAL EXCEPTION" $OUT/logcat.txt > $OUT/plantages.txt
[ ! -s $OUT/plantages.txt ]; res "Aucun plantage" $?
echo "Résultat : $ok réussis, $ko échecs" | tee -a $OUT/rapport.txt; [ $ko = 0 ]
