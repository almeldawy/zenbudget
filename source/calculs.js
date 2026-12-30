/* Fin de mois : calculs purs (aucun affichage). Tous les montants sont en centimes entiers. */
const Calculs = (() => {
  const TYPES = {
    R: { nom: 'Revenu', pluriel: 'Revenus', cat: 'R', signe: 1 },
    F: { nom: 'Facture', pluriel: 'Factures', cat: 'F', signe: -1 },
    D: { nom: 'Dépense', pluriel: 'Dépenses', cat: 'D', signe: -1 },
    E: { nom: 'Épargne', pluriel: 'Épargnes', cat: 'E', signe: 0 },
    B: { nom: 'Remboursement', pluriel: 'Remboursements', cat: 'FD', signe: 1 },
    X: { nom: "Reprise d'épargne", pluriel: "Reprises d'épargne", cat: 'E', signe: 0 },
    T: { nom: 'Virement entre comptes', pluriel: 'Virements', cat: '', signe: 0 },
  };
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const date = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
  const plusJours = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
  const plusMois = (cle, n) => { const [a, m] = cle.split('-').map(Number); const d = new Date(a, m - 1 + n, 1, 12); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
  /* même jour, n mois plus tard ; le 31 devient le dernier jour du mois s'il est plus court */
  const memeJour = (s, n) => { const [a, m, j] = s.split('-').map(Number); const fin = new Date(a, m + n, 0).getDate(); return iso(new Date(a, m - 1 + n, Math.min(j, fin), 12)); };

  /* Mois budgétaire : avec un départ le 26 « avant le 1er », janvier va du 26 décembre au 25 janvier. */
  const avance = S => S.avant && S.jour > 1;
  function bornes(S, cle) {
    const base = avance(S) ? plusMois(cle, -1) : cle;
    const debut = `${base}-${p2(S.jour)}`;
    return { debut, fin: plusJours(`${plusMois(base, 1)}-${p2(S.jour)}`, -1) };
  }
  function periodeDe(S, jour) {
    let cle = jour.slice(0, 7);
    if (Number(jour.slice(8)) < S.jour) cle = plusMois(cle, -1);
    return avance(S) ? plusMois(cle, 1) : cle;
  }

  const effet = (op, compte) => (op.vers === compte ? op.m : 0) - (op.de === compte ? op.m : 0);

  /* Solde d'un compte à la fin d'une journée. Le solde de départ est celui du matin de S.debut ;
     avant cette date, on remonte le temps en annulant les opérations. */
  function solde(S, compte, jour) {
    const c = S.comptes.find(x => x.id === compte); if (!c) return 0;
    let t = c.solde;
    if (jour >= S.debut) { for (const o of S.ops) if (o.d >= S.debut && o.d <= jour) t += effet(o, compte); }
    else { for (const o of S.ops) if (o.d > jour && o.d < S.debut) t -= effet(o, compte); }
    return t;
  }
  /* Ce que la banque affiche : seulement les opérations pointées. */
  function soldeBanque(S, compte) {
    const c = S.comptes.find(x => x.id === compte); if (!c) return 0;
    return S.ops.reduce((t, o) => o.ok && o.d >= S.debut ? t + effet(o, compte) : t, c.solde);
  }
  function courbe(S, compte, cle) {
    const { debut, fin } = bornes(S, cle), jours = [];
    let t = solde(S, compte, plusJours(debut, -1));
    const parJour = {};
    for (const o of S.ops) if (o.d >= debut && o.d <= fin) (parJour[o.d] ||= []).push(o);
    for (let d = debut; d <= fin; d = plusJours(d, 1)) {
      const ops = parJour[d] || [];
      for (const o of ops) t += effet(o, compte);
      jours.push({ d, solde: t, ops });
    }
    return jours;
  }
  const opsDe = (S, cle) => { const { debut, fin } = bornes(S, cle); return S.ops.filter(o => o.d >= debut && o.d <= fin); };

  /* Réel par catégorie : un remboursement réduit la dépense, une reprise réduit l'épargne. */
  function reel(ops) {
    const r = {};
    for (const o of ops) { if (!o.c || o.t === 'T') continue; r[o.c] = (r[o.c] || 0) + (o.t === 'B' || o.t === 'X' ? -o.m : o.m); }
    return r;
  }
  function totaux(S, valeurs) {
    const t = { R: 0, F: 0, D: 0, E: 0 };
    for (const c of S.cats) t[c.type] += valeurs[c.id] || 0;
    return t;
  }
  function epargnePar(S, cat) {
    let t = S.epargneDepart.reduce((a, e) => e.c === cat ? a + e.m : a, 0);
    for (const o of S.ops) if (o.ok && o.d >= S.debut && o.c === cat) t += o.t === 'E' ? o.m : o.t === 'X' ? -o.m : 0;
    return t;
  }

  /* « 12,50 », « 1 234.5 » ou « 65,38 + 120,49 » donnent des centimes ; null si illisible. */
  /* « 45,50 », « 12+3,5 », « 1 234,56 », « 1.234,56 » ; « 1.234 » vaut mille deux cent trente-quatre. Au-delà de dix millions : refusé. */
  function lireMontant(txt) {
    const s = String(txt).replace(/[\s\u00a0\u202f€]/g, '').replace(/−/g, '-'); if (!/^[+-]?[\d.,]+([+-][\d.,]+)*$/.test(s)) return null; let t = 0;
    for (const x of s.match(/[+-]?[\d.,]+/g)) { let v = x.replace(/^[+-]/, ''); if (/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(v)) v = v.replace(/\./g, ''); v = v.replace(',', '.'); if (!/^(\d+\.?\d*|\.\d+)$/.test(v)) return null; t += (x[0] === '-' ? -1 : 1) * Math.round(parseFloat(v) * 100); }
    return Math.abs(t) >= 1e9 ? null : t;
  }
  return { TYPES, iso, date, plusJours, plusMois, memeJour, bornes, periodeDe, solde, soldeBanque, courbe, opsDe, reel, totaux, epargnePar, lireMontant, effet };
})();
if (typeof module !== 'undefined') module.exports = Calculs;
