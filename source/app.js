/* Budget Planner hors ligne : tout tient dans ce fichier et rien ne part sur internet. */
const SOURCE = ('<!DOCTYPE html>\n' + document.documentElement.outerHTML).replace(/^[\s\S]*?<\/head>/, h => h.replace(/<script[^>]*>[\s\S]*?<\/script>\n?/g, '')); // la page d'origine, pour en écrire une copie à jour
{
const APPLI = window.AndroidBudget, LIEU = APPLI ? "dans l'appli" : 'dans ce navigateur', DEPOT = 'almeldawy/zenbudget';
const C = Calculs, CLE = 'budget-planner-hors-ligne';
const TACTILE = !!APPLI || matchMedia('(pointer: coarse)').matches, ANNULER = TACTILE ? 'La flèche en haut annule.' : 'Ctrl+Z pour annuler.';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ech = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const auj = () => C.iso(new Date());
const fE = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }), fR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur = c => fE.format((c || 0) / 100).replace('-', '−'), rond = c => fR.format((c || 0) / 100).replace('-', '−'), pct = x => (x * 100).toFixed(1).replace('.', ',').replace('-', '−') + ' %';
const cm = c => c === null || c === undefined || c === '' ? '' : (c / 100).toFixed(2).replace('.', ',');
const M = (c, cl = '') => `<span class="${c < 0 ? 'neg ' : ''}${cl}">${c ? eur(c) : '<i class="zero">0 €</i>'}</span>`;
const fD = o => { const f = new Intl.DateTimeFormat('fr-FR', o); return d => f.format(C.date(d)); };
const jj = s => s.split('-').reverse().join('/'), jma = s => fD({ day: 'numeric', month: 'long', year: 'numeric' })(s).replace(/^1 /, '1er '), maj = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, u, d) => `${n} ${n > 1 ? d : u}`;
const ic = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = ICO;
const icCat = (nom, t) => `<span class="av t-${{ B: 'D', X: 'E' }[t] || t}">${ic(ICO['c_' + (t === 'T' ? 'vire' : t === 'E' || t === 'X' ? 'epargne' : DEVINE.find(d => d[0].test(sa(nom || '')))?.[1] || (t === 'R' ? 'argent' : 'autre'))])}</span>`;
const doux = () => window.Lib && !matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Chiffre qui défile (number-flow) ; le texte exact reste lisible par les lecteurs d'écran et la copie */
const nf = (k, v) => `<span class="nf"><number-flow data-nf="${k}" data-v="${v}" aria-hidden="true"></number-flow><span class="sr">${eur(v)}</span></span>`;
const dernier = {};
const TYPES = { R: 'Revenus', F: 'Factures', D: 'Dépenses', B: 'Remboursement', E: 'Épargnes', X: "Reprise d'épargne", T: 'Transfert de fonds' };
const CATDE = { R: 'R', F: 'F', D: 'D', B: 'FD', E: 'E', X: 'E', T: '' };
const TITRES = { R: 'Revenus', F: 'Factures', D: 'Dépenses', E: 'Épargnes' };
const STYLES = { fun: 'Rigolo', sobre: 'Sobre' }, rigolo = () => D.style === 'fun';
const COULEURS = { ocean: 'Océan', menthe: 'Menthe', corail: 'Corail', violet: 'Violet', graphite: 'Graphite' };
const ONGLETS = [['budget', 'Budget'], ['transactions', 'Transactions'], ['previsionnel', 'Prévisionnel'], ['epargnes', 'Épargnes'], ['credits', 'Crédits et dettes'], ['memo', 'Mémo'], ['parametres', 'Paramètres']];

/* ---------- Données : la version la plus récente entre ce fichier et le navigateur ---------- */
/* Tout ce qui vient d'un fichier ou du navigateur est relu champ par champ : rien d'inattendu n'arrive à l'écran, et un fichier abîmé est refusé avant de remplacer quoi que ce soit */
const REF = /^[\w-]{1,60}$/, JOUR = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ent = v => Number.isFinite(v) ? Math.round(v) : 0, entN = v => Number.isFinite(v) ? Math.round(v) : null, txt = v => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 500) : '', liste = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], ref = v => REF.test(v) ? String(v) : '';
const dico = (o, f0) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => REF.test(k) && k !== '__proto__').map(([k, v]) => [k, f0(v)]));
function anneeSure(y) {
  if (!y || !JOUR.test(y.debut) || !Array.isArray(y.cats) || !Array.isArray(y.ops) || !Array.isArray(y.comptes)) throw Error('année illisible');
  const cats = liste(y.cats).filter(c => ref(c.id) && 'RFDE'.includes(c.type) && c.type.length === 1).map(c => ({ id: ref(c.id), type: c.type, nom: txt(c.nom) || 'Sans nom', credit: !!c.credit })), comptes = liste(y.comptes).filter(c => ref(c.id)).map(c => ({ id: ref(c.id), nom: txt(c.nom) || 'Sans nom', epargne: !!c.epargne, solde: ent(c.solde) }));
  if (!comptes.length) throw Error('aucun compte'); const vus = new Set();
  return { debut: y.debut, avant: !!y.avant, cats, comptes, epargneDepart: liste(y.epargneDepart).map(e => ({ m: ent(e.m), c: ref(e.c), compte: ref(e.compte) })), memo: Array.from({ length: 12 }, (_, i) => liste(y.memo?.[i]).map(x => ({ ok: !!x.ok, t: txt(x.t), m: entN(x.m) }))), prevu: dico(y.prevu, l => Array.from({ length: 12 }, (_, i) => ent(l?.[i]))), soldesMois: Array.from({ length: 12 }, (_, i) => entN(y.soldesMois?.[i])),
    ops: liste(y.ops).filter(o => JOUR.test(o.d) && Object.hasOwn(TYPES, o.t)).map(o => { let id = ref(o.id); if (!id || vus.has(id)) id = nid(); vus.add(id); return { id, ok: !!o.ok, d: o.d, m: entN(o.m), t: o.t, c: ref(o.c), de: ref(o.de), vers: ref(o.vers), n: txt(o.n) }; }), objectifs: dico(y.objectifs, ent), credits: dico(y.credits, c => dico(c, v => Number.isFinite(v) ? v : 0)) };
}
function sures(x) {
  if (!x || x.v !== 1 || !x.annees) throw Error('format inconnu'); const annees = Object.fromEntries(Object.entries(x.annees).filter(([a]) => /^\d{4}$/.test(a)).map(([a, y]) => [a, anneeSure(y)])), l = Object.keys(annees);
  return { v: 1, enregistre: Math.min(ent(x.enregistre), Date.now()), base: ent(x.base), sale: Math.min(ent(x.sale), Date.now()), annee: annees[x.annee] ? String(x.annee) : l[0] || '', style: Object.hasOwn(STYLES, x.style) ? x.style : 'fun', couleur: Object.hasOwn(COULEURS, x.couleur) ? x.couleur : 'ocean', theme: ['auto', 'clair', 'sombre'].includes(x.theme) ? x.theme : 'auto', zeros: !!x.zeros, annees };
}
let D, local = true, lu = null; // lu : dernier contenu du navigateur vu par cette fenêtre
try { D = sures(JSON.parse($('#donnees').textContent)); } catch { D = { v: 1, enregistre: 0, annee: '', style: 'fun', couleur: 'ocean', theme: 'auto', zeros: false, annees: {} }; }
try { lu = localStorage.getItem(CLE); } catch { local = false; }
/* base : date du dernier fichier dont viennent ces données ; sale : depuis quand des changements ne sont dans aucun fichier (0 : aucun) */
let autre = null; // deux versions différentes : celle de ce fichier (D) et celle du navigateur (autre)
if (lu) try {
  const brut = JSON.parse(lu), x = sures(brut), plein = o => Object.keys(o.annees).length, fich = D.enregistre;
  if (!('sale' in brut)) x.sale = x.enregistre; // données d'une version qui ne le notait pas
  if (plein(x)) { if (!plein(D) || JSON.stringify(x.annees) === JSON.stringify(D.annees)) { const b = plein(D) ? fich : x.base; if (x.enregistre >= fich) D = x; D.base = b; if (b === fich && b) D.sale = 0; } else if (x.base === fich) D = x; else { D.base = fich; D.sale = 0; autre = x; } } else if (fich) D.base = fich;
} catch { try { localStorage.setItem(CLE + '-abime', lu); } catch { /* plein */ } } else if (D.enregistre) { D.base = D.enregistre; D.sale = 0; }
/* Première ouverture sans données : une année vide avec des catégories courantes */
function vierge() {
  const g = { R: ['Salaire', 'Allocations', 'Remboursements de santé', 'Autres revenus'], F: ['Loyer', 'Électricité', 'Assurances', 'Transports', 'Internet et téléphone', 'Courses', 'École'], D: ['Santé', 'Vêtements', 'Voiture', 'Maison', 'Restaurant', 'Cadeaux', 'Divers'], E: ['Imprévus', 'Projets'] }, an = String(new Date().getFullYear());
  D.annees[an] = { debut: `${an}-01-01`, avant: false, cats: Object.entries(g).flatMap(([type, l]) => l.map(nom => ({ id: nid(), type, nom, credit: false }))), comptes: [{ id: nid(), nom: 'Compte courant', epargne: false, solde: 0 }, { id: nid(), nom: 'Livret', epargne: true, solde: 0 }], epargneDepart: [], memo: Array.from({ length: 12 }, () => []), prevu: {}, soldesMois: Array(12).fill(null), ops: [], objectifs: {}, credits: {} }; D.annee = an; D.vierge = true;
}
if (!Object.keys(D.annees).length) vierge();
const COPIE = CLE + '-avant';
/* Avant de remplacer des données, la version précédente est mise de côté */
function mettreDeCote(x) { if (x.vierge || !Object.values(x.annees).some(y => y.ops.length || Object.keys(y.prevu).length)) return; try { localStorage.setItem(COPIE, JSON.stringify({ ...x, misDeCote: Date.now() })); } catch { /* plein : Annuler reste possible */ } }
function copie() { try { const t = localStorage.getItem(COPIE); return t ? JSON.parse(t).misDeCote || 1 : 0; } catch { return 0; } }
let heure = 0, poignee = null, passe = [], futur = [];
let Y, onglet = 'budget', mois = 0, f = { q: '', t: '', c: '', cp: '', etat: '' }, edite = null, saisie = null, brouillon = null, compteEp = '';
const photo = (...l) => JSON.stringify([D.annee, (l.length ? l : [D.annee]).map(a => [a, D.annees[a] ?? null]), !!D.vierge]);
const noter = (...l) => { passe.push(photo(...l)); if (passe.length > 60) passe.shift(); futur = []; };
let avantPhoto;
function garder(sali = true) { // sali : le contenu a changé, pas seulement l'affichage
  D.enregistre = Date.now(); if (sali) { D.sale ||= Date.now(); delete D.vierge; } const avant = local;
  try { const t = JSON.stringify(D); localStorage.setItem(CLE, t); lu = t; local = true; } catch { local = false; }
  if (!local && avant) avis(`La mémoire est pleine : vos changements ne sont plus gardés. ${APPLI ? 'Enregistrez le fichier tout de suite.' : 'Enregistrez le fichier avant de fermer.'}`);
  etatFichier();
}
function change(rendu = true) { // chaque modification peut être annulée
  const n = photo(); if (n !== avantPhoto) { delete D.vierge; passe.push(avantPhoto); if (passe.length > 60) passe.shift(); futur = []; avantPhoto = n; } garder(); if (rendu) rendre(); else boutons();
}
function voyager(de, vers) {
  if (!de.length) return; const [an, l, vide] = JSON.parse(de.pop()), avant = D.annee; vers.push(photo(...l.map(x => x[0]))); for (const [a, y] of l) if (y) D.annees[a] = y; else delete D.annees[a];
  if (edite) { edite = null; saisie = brouillon; } brouillon = null; ouvrirAnnee(D.annees[an] ? an : Object.keys(D.annees).sort().at(-1), false); if (D.annee !== avant) saisie = null; avantPhoto = photo(); garder(); if (vide) D.vierge = true; rendre();
}
/* Une autre fenêtre a enregistré : on reprend sa version, en restant sur la même année et sans toucher au champ en cours */
function relire() {
  if (autre) return;
  let t; try { t = localStorage.getItem(CLE); } catch { return; } if (!t || t === lu) return; lu = t; let x; try { x = sures(JSON.parse(t)); } catch { return; } if (x.enregistre <= D.enregistre || !Object.keys(x.annees).length) return;
  const an = D.annee, e = document.activeElement, tape = e?.dataset?.b && e.type === 'text' && e.value !== e.defaultValue ? e.value : null; D = x; delete D.vierge; if (D.annees[an]) D.annee = an; passe = []; futur = []; if (edite && !D.annees[D.annee].ops.some(o => o.id === edite)) { edite = null; saisie = brouillon; brouillon = null; }
  if (D.annee !== an) saisie = brouillon = edite = null; ouvrirAnnee(D.annee, false); avantPhoto = photo(); theme(); rendre(); if (tape !== null && document.activeElement?.dataset?.b) document.activeElement.value = tape;
}
addEventListener('storage', e => { if (e.key === CLE) relire(); }); addEventListener('focus', () => { relire(); nouveauJour(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { relire(); nouveauJour(); } });

/* ---------- Calculs d'une année ---------- */
const per = i => ({ debut: C.memeJour(Y.debut, i), fin: C.plusJours(C.memeJour(Y.debut, i + 1), -1) });
const cleMois = i => C.plusMois(Y.debut.slice(0, 7), i + (Y.avant && +Y.debut.slice(8) > 1 ? 1 : 0));
const nomMois = (i, long) => maj(fD(long ? { month: 'long', year: 'numeric' } : { month: 'long' })(cleMois(i) + '-01'));
const court = i => maj(fD({ month: 'short' })(cleMois(i) + '-01').replace('.', ''));
const finAn = () => per(11).fin, dansAn = o => o.d >= Y.debut && o.d <= finAn();
const opsDe = i => { if (i === 12) return Y.ops; const p = per(i); return Y.ops.filter(o => o.d >= p.debut && o.d <= p.fin); };
const cat = id => Y.cats.find(c => c.id === id), cpt = id => Y.comptes.find(c => c.id === id), nomC = id => id ? cpt(id)?.nom || '?' : 'Externe';
const soldeC = (id, test) => Y.ops.reduce((t, o) => test(o) ? t + C.effet(o, id) : t, cpt(id)?.solde || 0);
const reelC = id => soldeC(id, o => o.ok), avenirC = (id, i) => { const fin = i === 12 ? '9999' : per(i).fin; return soldeC(id, o => o.d <= fin); };
const prevuC = (id, i) => i === 12 ? (Y.prevu[id] || []).reduce((a, b) => a + (b || 0), 0) : Y.prevu[id]?.[i] || 0;
const totP = (t, i) => Y.cats.reduce((a, c) => c.type === t ? a + prevuC(c.id, i) : a, 0);
const totR = (r, t) => Y.cats.reduce((a, c) => c.type === t ? a + (r[c.id] || 0) : a, 0);
const epDepart = (c, cp) => Y.epargneDepart.reduce((a, e) => e.c === c && (!cp || e.compte === cp) ? a + e.m : a, 0);
const epCumul = (c, cp, test = o => o.ok) => Y.ops.reduce((a, o) => o.c !== c || !test(o) ? a : o.t === 'E' && (!cp || o.vers === cp) ? a + o.m : o.t === 'X' && (!cp || o.de === cp) ? a - o.m : a, 0);
function ouvrirAnnee(a, m = true) { D.annee = a; Y = D.annees[a]; if (m) { mois = 0; const t = auj(); for (let i = 0; i < 12; i++) if (per(i).debut <= t && t <= per(i).fin) mois = i; f = { q: '', t: '', c: '', cp: '', etat: '' }; compteEp = ''; } }

/* À l'ouverture et quand la date change : l'année et le mois d'aujourd'hui, s'ils existent */
let jourVu = auj();
function anneeDuJour() { const t = auj(), garde = D.annee; for (const a of Object.keys(D.annees).sort()) { Y = D.annees[a]; if (Y.debut <= t && t <= finAn()) return a; } return garde; }
function nouveauJour() { if (auj() === jourVu || edite || (saisie && (saisie.brut || saisie.n || saisie.c)) || $('#dlg').open || document.activeElement?.closest?.('#vue')) return; jourVu = auj(); saisie = null; ouvrirAnnee(anneeDuJour()); avantPhoto = photo(); neufVue = true; rendre(); }

/* ---------- Mouvement et graphiques ---------- */
const graphes = []; let neufVue = true, pav = null;
const DEFILE = !!window.CSS?.supports('width', 'mod(1px, 1px)'); // sinon les chiffres animés se chevauchent (Android ancien)
function chiffres() { $$('number-flow').forEach(e => { if (!DEFILE) { const t = document.createElement('span'); t.setAttribute('aria-hidden', 'true'); t.textContent = eur(+e.dataset.v); return e.replaceWith(t); } const k = e.dataset.nf, v = +e.dataset.v / 100; if (!e.update) { e.textContent = eur(v * 100); return; } e.locales = 'fr-FR'; e.format = { style: 'currency', currency: 'EUR' }; const a = dernier[k]; e.update(a ?? v); if (a !== undefined && a !== v) requestAnimationFrame(() => e.update(v)); dernier[k] = v; }); }
function pastille() {
  const a = $('.onglets [aria-current]'), p = $('.pastille'); if (!a || !p) return; const n = { x: a.offsetLeft, y: a.offsetTop }; Object.assign(p.style, { width: a.offsetWidth + 'px', height: a.offsetHeight + 'px', transform: `translate(${n.x}px, ${n.y}px)` });
  if (pav && doux() && (pav.y !== n.y || pav.x !== n.x)) Lib.animate(p, { x: [pav.x, n.x], y: [pav.y, n.y] }, { type: 'spring', stiffness: 460, damping: 36 }); pav = n;
}
function entree() {
  if (!doux()) return; const b = $$('#vue .bloc, #vue .defile').slice(0, 9); if (b.length) Lib.animate(b, { opacity: [0, 1], y: [14, 0] }, { duration: .38, ease: [.23, 1, .32, 1], delay: Lib.stagger(.035), onComplete: () => b.forEach(e => { e.style.transform = e.style.opacity = ''; }) });
  const j = $$('#vue .jg u, #vue .barre u, #vue .mini u'); if (j.length) Lib.animate(j, { scaleX: [0, 1] }, { duration: .6, ease: [.23, 1, .32, 1] });
}
const coul = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function graphe(el, option) { if (!el || !window.Lib || !el.clientWidth) return null; const g = Lib.echarts.init(el, null, { renderer: 'svg' }); g.setOption({ animation: doux() && neufVue, animationDuration: 700, animationEasing: 'cubicOut', textStyle: { fontFamily: 'Mona Sans, sans-serif', fontSize: 13 }, ...option }); graphes.push(g); return g; }
const bulle = () => ({ backgroundColor: coul('--encre'), borderWidth: 0, padding: [10, 14], textStyle: { color: coul('--carte'), fontFamily: 'Mona Sans, sans-serif', fontSize: 14 }, extraCssText: 'border-radius:12px;box-shadow:0 10px 30px rgb(10 15 30 / .22);max-width:340px;white-space:normal' });
/* courbe en aire : pts = [{ v, x, titre, detail }] */
function aire(el, pts, { couleur, clair, marche, pas }) {
  const min = Math.min(0, ...pts.map(p => p.v)), t = clair ? rigolo() ? '#1B1333' : 'rgba(255,255,255,.82)' : coul('--encre-2');
  return graphe(el, { grid: { left: 6, right: 10, top: 14, bottom: 26 }, tooltip: { trigger: 'axis', ...bulle(), axisPointer: { lineStyle: { color: t, type: 'solid' } }, formatter: a => { const p = pts[a[0].dataIndex]; return `<b>${ech(p.titre)}</b><br><span style="font-size:18px;font-weight:750">${eur(p.v)}</span>${p.detail ? `<br>${ech(p.detail)}` : ''}`; } },
    xAxis: { type: 'category', data: pts.map(p => p.x), boundaryGap: false, axisLine: { show: min < 0, lineStyle: { color: t } }, axisTick: { show: false }, axisLabel: { color: t, fontSize: 13, interval: pas || 'auto', alignMinLabel: 'left', alignMaxLabel: 'right' } }, yAxis: { type: 'value', show: false, min },
    series: [{ type: 'line', data: pts.map(p => p.v), step: marche ? 'end' : false, smooth: marche ? false : .35, smoothMonotone: 'x', symbol: 'circle', symbolSize: 9, showSymbol: pts.length < 3, itemStyle: { color: couleur, borderColor: clair ? couleur : coul('--carte'), borderWidth: 2 }, lineStyle: { width: rigolo() ? 4.5 : 3, color: couleur, cap: 'round', join: 'round' }, areaStyle: { color: new Lib.echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: (clair ? '#FFFFFF' : couleur) + (clair && rigolo() ? 'B0' : '55') }, { offset: 1, color: (clair ? '#FFFFFF' : couleur) + '00' }]) } }] });
}

/* ---------- Ossature ---------- */
function avis(t) { const a = $('#avis'); a.textContent = t; a.classList.add('vu'); clearTimeout(avis.m); avis.m = setTimeout(() => a.classList.remove('vu'), 3800); }
function etatFichier() {
  const e = $('#etat'); if (!e) return; const t = !local ? 'Plus rien n\'est gardé : enregistrez le fichier' : D.sale ? `Gardé ${LIEU}, pas encore dans un fichier` : heure ? `Fichier à jour, ${new Date(heure).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : D.base ? 'Fichier à jour' : 'Rien à enregistrer pour l\'instant';
  e.textContent = t; e.classList.toggle('afaire', !local || !!D.sale); const b = $('.pied .b'); b.classList.toggle('reste', !local || !!D.sale); b.setAttribute('aria-label', `Enregistrer. ${t}`); const s0 = $('#etat2'); if (s0) s0.textContent = t;
}
function boutons() { const a = $('[data-a=annuler]'), r = $('[data-a=refaire]'); if (a) { a.disabled = !passe.length; r.disabled = !futur.length; } etatFichier(); }
function theme() { setTimeout(() => graphes.length && rendre()); const s = D.theme === 'sombre' || (D.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = s ? 'dark' : 'light'; document.documentElement.dataset.couleur = D.couleur; document.documentElement.dataset.style = D.style; APPLI?.couleur(coul('--fond'), s); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
/* Redessiner pendant un appui ferait perdre le clic : on attend que le doigt ou la souris se relève */
let appui = false, attend = false, dessine = false; // dessine : un champ retiré de la page envoie encore sa valeur, à ignorer
document.addEventListener('pointerdown', () => { appui = true; }, true);
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => setTimeout(() => { appui = false; if (attend) bientot(); }), true);
function bientot() { const e = document.activeElement; attend = true; if (appui) return; if (e?.localName === 'select' && e.closest('#vue')) return e.addEventListener('blur', () => setTimeout(() => attend && bientot()), { once: true }); rendre(); }
/* Retrouve après le rendu l'élément qui avait le curseur */
function repere(e) { if (!e?.closest?.('#lat, #haut, #vue')) return null; const a = ['data-f', 'data-b', 'data-fi', 'data-l', 'data-a', 'data-q', 'data-v', 'href'].filter(n => e.hasAttribute(n)).map(n => `[${n}="${CSS.escape(e.getAttribute(n))}"]`).join(''), l = e.closest('tr[data-id]'); return a ? (l && !l.matches('.edit') ? `tr[data-id="${CSS.escape(l.dataset.id)}"] ` : '') + e.localName + a : null; }
function rendre() {
  attend = false; const y = scrollY, x = $('.defile')?.scrollLeft, act = repere(document.activeElement), pos = act && document.activeElement.selectionStart;
  $('#lat').innerHTML = `<div class="marque"><i>${rigolo() ? Fun.logo : ic(I.budget)}</i>Budget Planner</div><nav class="onglets" aria-label="Onglets"><span class="pastille"></span>${ONGLETS.map(([k, n]) => `<a href="#${k}" ${k === onglet ? 'aria-current="page"' : ''}>${ic(I[k])}${n}</a>`).join('')}</nav>
    <div class="pied"><p id="etat" role="status"></p><button class="b" data-a="enregistrer" title="Ctrl+S">${ic(I.save)}Enregistrer</button></div>`;
  $('#haut').innerHTML = `<nav class="annees" aria-label="Année">${Object.keys(D.annees).sort().map(a => `<button data-a="annee" data-v="${ech(a)}" aria-pressed="${a === D.annee}">${ech(a)}</button>`).join('')}</nav>
    <button class="cherche" data-a="palette" aria-label="Aller à, chercher">${ic(I.cherche)}<span>Aller à, chercher…</span><kbd>Ctrl K</kbd></button>
    <div class="outils"><button class="ib" data-a="annuler" title="Annuler (Ctrl+Z)" aria-label="Annuler">${ic(I.annuler)}</button><button class="ib" data-a="refaire" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${ic(I.refaire)}</button><button class="b" data-a="nouvelle">${ic(I.plus)}Transaction</button></div>`;
  graphes.splice(0).forEach(g => g.dispose());
  dessine = true; $('#vue').innerHTML = (D.vierge ? `<section class="bloc depart"><div><h2>Commencez par vos données</h2><p>Ce que vous ouvrez ici reste ${LIEU}. Rien n'est envoyé sur internet.</p></div><button class="b" data-a="ouvrirFichier">Ouvrir mon fichier .html</button><button class="b s" data-a="importer">Importer un classeur .xlsx</button><button class="b s" data-a="guide" data-v="0">Comment ça marche ?</button></section>` : '') + bandeau() + { parametres, memo, previsionnel, transactions, budget, epargnes, credits }[onglet](); dessine = false; boutons();
  for (const z of $$('.mois, .annees')) { const b = $('[aria-pressed=true]', z); if (b) z.scrollLeft = b.offsetLeft - z.offsetLeft - z.clientWidth / 2 + b.offsetWidth / 2; }
  chiffres(); pastille(); if (onglet === 'budget') { courbe(); flux(); } if (onglet === 'epargnes') evolution(); if (onglet === 'credits') desendetter();
  if (neufVue) { neufVue = false; entree(); }
  scrollTo(0, y); if (x && $('.defile')) $('.defile').scrollLeft = x;
  if (act) { const e = $(act); if (e) { e.focus({ preventScroll: true }); try { if (e.type === 'text' || e.type === 'search') e.setSelectionRange(pos, pos); } catch { /* champ sans curseur */ } } }
}
const choixMois = annuel => `<div class="mois${annuel ? '' : ''}" role="group" aria-label="Période">${Array.from({ length: annuel ? 13 : 12 }, (_, i) => `<button data-a="mois" data-v="${i}" aria-pressed="${mois === i}">${i === 12 ? 'Année' : court(i)}</button>`).join('')}</div>`;
const periode = i => i === 12 ? `Du ${jma(Y.debut)} au ${jma(finAn())}` : `Du ${jma(per(i).debut)} au ${jma(per(i).fin)}`;
const opt = (v, n, s) => `<option value="${ech(v)}" ${v === s ? 'selected' : ''}>${ech(n)}</option>`;
const optCats = (types, s, vide) => (vide ? opt('', vide, s) : '') + [...types].map(t => `<optgroup label="${TITRES[t]}">${Y.cats.filter(c => c.type === t).map(c => opt(c.id, c.nom, s)).join('')}</optgroup>`).join('');
const optCpt = (s, ext) => (ext ? opt('', ext, s) : '') + Y.comptes.map(c => opt(c.id, c.nom, s)).join('');
/* champ lié : data-b = chemin, data-k = nature */
const champ = (b, v, k = 'eur', plus = '') => `<input data-b="${ech(b)}" data-f="${ech(b)}" data-k="${k}" value="${ech(k === 'eur' ? cm(v) : v ?? '')}" ${k === 'eur' ? 'inputmode="decimal" class="num"' : ''} ${k === 'date' ? 'type="date"' : 'type="text"'} autocomplete="off" ${plus}>`;
const cocher = (b, v, nom) => `<input type="checkbox" data-b="${ech(b)}" data-f="${ech(b)}" data-k="bool" ${v ? 'checked' : ''} aria-label="${ech(nom)}">`;

/* Messages qui restent en haut de page : mémoire pleine, mise à jour, sauvegarde ancienne, année à créer */
let maj1 = 0; const VUE = CLE + '-version-refusee', SEMAINE = 6048e5; let tard = 0;
function bandeau() {
  if (D.vierge) return ''; const b = (cl, t, x) => `<section class="bandeau ${cl}" role="status"><p>${t}</p><div>${x}</div></section>`, der = Object.keys(D.annees).sort().at(-1), Y0 = Y; Y = D.annees[der]; const fini = finAn() < auj(); Y = Y0; let h = '';
  if (!local) h += b('grave', '<b>La mémoire est pleine.</b> Vos derniers changements ne sont plus gardés ici. Enregistrez le fichier avant de fermer.', '<button class="b" data-a="enregistrer">Enregistrer</button>');
  else if (onglet === 'budget' && D.sale && Date.now() - D.sale > SEMAINE && Date.now() > tard) h += b('', `<b>Pas de copie depuis ${pl(Math.floor((Date.now() - D.sale) / 864e5), 'jour', 'jours')}.</b> Votre budget n'existe que ${LIEU}.`, '<button class="b" data-a="enregistrer">Enregistrer</button><button class="lien" data-a="plusTard">Plus tard</button>');
  if (onglet === 'budget' && fini) h += b('', `<b>L'année ${ech(der)} est terminée.</b> La suivante reprend vos catégories, votre prévisionnel et vos soldes.`, `<button class="b" data-a="nouvelleAnnee">Créer ${+der + 1}</button>`);
  if (onglet === 'budget' && maj1) h += b('', `<b>Version 1.${maj1} disponible.</b> Installez-la par-dessus celle-ci : vos données restent.`, '<button class="b" data-a="telechargerMaj">Télécharger</button><button class="lien" data-a="refuserMaj">Plus tard</button>');
  return h;
}

/* ---------- 1. Paramètres ---------- */
function parametres() {
  const ans = Object.keys(D.annees).sort(), prec = ans[ans.indexOf(D.annee) - 1];
  return `<header class="tete"><h1>Paramètres ${ech(D.annee)}</h1><nav class="sauts" aria-label="Aller à">${[["depart", "Date et comptes"], ["categories", "Catégories"], ["fichier", "Sauvegarde et affichage"]].map(([i, n]) => `<button data-a="saut" data-v="${i}">${n}</button>`).join("")}</nav></header><section class="bloc mode-emploi"><div class="g-perso">${Fun.bourse('content')}</div><div><h2>Comment ça marche ?</h2><p>Je t'explique tout en deux minutes, ou tu piques juste le sujet qui t'intéresse.</p><button class="b" data-a="guide" data-v="0">Lancer la visite</button><ul class="g-sujets">${guide(TACTILE).map((g, i) => i ? `<li><button data-a="guide" data-v="${i}">${g.n}</button></li>` : '').join('')}</ul></div></section><div class="grille duo pdep p3t" id="p-depart"><div class="pile"><section class="bloc d1"><h2>Date de départ</h2><p class="aide">Elle fixe le premier jour de chaque mois budgétaire.</p><label class="lg">Premier jour<span>${champ('debut', Y.debut, 'date')}</span></label>
      <label class="lg">Mon budget commence avant le 1er du mois${cocher('avant', Y.avant, 'Commence avant le 1er')}</label><p class="aide">${nomMois(0, true)} va du ${jma(per(0).debut)} au ${jma(per(0).fin)}.</p></section>
    <section class="bloc d3"><h2>Affectation des épargnes de départ</h2><table><thead><tr><th class="n">Montant</th><th>Catégorie</th><th>Sur le compte</th><th></th></tr></thead><tbody>${Y.epargneDepart.map((e, i) => `<tr><td class="n">${champ(`epargneDepart.${i}.m`, e.m, 'eur', 'aria-label="Montant"')}</td><td><select data-b="epargneDepart.${i}.c" aria-label="Catégorie">${optCats('E', e.c)}</select></td><td><select data-b="epargneDepart.${i}.compte" aria-label="Compte">${optCpt(e.compte)}</select></td><td>${suppr('affect', i, 'cette affectation')}</td></tr>`).join('')}</tbody></table>${Y.cats.some(c => c.type === 'E') ? `<button class="lien" data-a="plusAffect">${ic(I.plus)}Ajouter une affectation</button>` : ''}</section></div>
    <section class="bloc d2"><h2>Comptes bancaires</h2><table><thead><tr><th>Compte</th><th>Épargne</th><th class="n">Solde de départ</th><th></th></tr></thead><tbody>${Y.comptes.map((c, i) => `<tr><td>${champ(`comptes.${i}.nom`, c.nom, 'txt', 'aria-label="Nom du compte"')}</td><td>${cocher(`comptes.${i}.epargne`, c.epargne, `${c.nom} est un compte épargne`)}</td><td class="n">${champ(`comptes.${i}.solde`, c.solde, 'eur', `aria-label="Solde de départ, ${ech(c.nom)}"`)}</td><td>${suppr('compte', c.id, c.nom)}</td></tr>`).join('')}</tbody></table>
      <button class="lien" data-a="plusCompte">${ic(I.plus)}Ajouter un compte</button><p class="aide">Le premier compte est le compte courant principal.</p>${prec ? `<button class="b s" data-a="reporter">Reprendre les soldes de fin ${ech(prec)}</button>` : ''}</section></div>
    <h1 id="p-categories">Mes catégories de budget</h1><div class="grille cats2">${['R', 'E', 'F', 'D'].map(t => `<section class="bloc c-${t}"><h2>${TITRES[t]}</h2>${t === 'F' ? '<p class="aide">La case marque un crédit.</p>' : ''}<ul class="cats">${Y.cats.map((c, i) => c.type !== t ? '' : `<li>${t === 'F' ? cocher(`cats.${i}.credit`, c.credit, `${c.nom} est un crédit`) : ''}${champ(`cats.${i}.nom`, c.nom, 'txt', 'aria-label="Nom de la catégorie"')}${suppr('cat', c.id, c.nom)}</li>`).join('')}</ul><button class="lien" data-a="plusCat" data-v="${t}">${ic(I.plus)}Ajouter</button></section>`).join('')}</div>
    <h1 id="p-fichier">Sauvegarde et affichage</h1><div class="grille p3 egal"><section class="bloc"><h2>Sauvegarde</h2><p class="aide">Vos changements restent ${LIEU}. « Enregistrer le fichier » les écrit dans une copie du fichier, à garder ou à ouvrir sur un autre appareil.</p><p class="etat2" id="etat2"></p><button class="b" data-a="partager">Partager ma sauvegarde</button> <button class="b s" data-a="ouvrirFichier">Ouvrir un fichier .html</button> <button class="b s" data-a="csv">Exporter ${ech(D.annee)} en .csv</button><p class="aide">« Partager » envoie tout votre budget, par WhatsApp, Telegram ou mail. Le fichier n'est pas protégé par un code : choisissez bien le destinataire.</p>${copie() ? ` <button class="b s" data-a="reprendreCopie">Revenir à la version d'avant</button>` : ''}${window.APP_VERSION ? ` <button class="b s" data-a="version">Version 1.${+window.APP_VERSION}, chercher une mise à jour</button>` : ''}</section>
    <section class="bloc"><h2>Années</h2><p class="aide">Une nouvelle année reprend les catégories, le prévisionnel, le mémo et les soldes de fin de la dernière année.</p><button class="b s" data-a="nouvelleAnnee">Créer ${+ans.at(-1) + 1}</button> <button class="b s" data-a="importer">Importer un classeur .xlsx</button><p class="aide">L'import remplace l'année du classeur choisi.</p>${ans.length > 1 ? `<button class="b s danger" data-a="oterAnnee">Supprimer ${ech(D.annee)}</button>` : ''}</section>
    <section class="bloc"><h2>Couleur</h2><div class="teintes">${Object.entries(COULEURS).map(([k, n]) => `<button data-a="couleur" data-v="${k}" data-couleur="${k}" aria-pressed="${D.couleur === k}"><i></i>${rigolo() ? { ocean: 'Soleil', graphite: 'Blanc' }[k] || n : n}</button>`).join('')}</div>
      <label class="lg">Style<select data-a="style">${Object.entries(STYLES).map(([k, n]) => opt(k, n, D.style)).join('')}</select></label><label class="lg">Thème<select data-a="theme">${opt('auto', "Comme l'appareil", D.theme)}${opt('clair', 'Clair', D.theme)}${opt('sombre', 'Sombre', D.theme)}</select></label></section>${APPLI?.verrou ? `<section class="bloc"><h2>Verrouillage</h2><label class="lg">Demander l'empreinte ou le code du téléphone à l'ouverture<input type="checkbox" class="inter" data-a="verrou" ${APPLI.verrouille() ? 'checked' : ''}></label><p class="aide">L'appli se reverrouille après une minute en arrière-plan, et son contenu est caché dans la liste des applis récentes.</p></section>` : ''}</div>`;
}
const suppr = (quoi, id, nom) => `<button class="ib sup" data-a="supprimer" data-q="${quoi}" data-v="${ech(id)}" aria-label="Supprimer ${ech(nom)}" title="Supprimer">${ic(I.x)}</button>`;

/* ---------- 2. Mémo ---------- */
function memo() {
  return `<header class="tete"><h1>Mémo ${ech(D.annee)}</h1></header><p class="aide">Les dépenses annuelles ou exceptionnelles à ne pas oublier. Ces montants n'entrent pas dans les calculs.</p><div class="grille p4">${Y.memo.map((l, m) => { const t = l.reduce((a, x) => a + (x.m || 0), 0); return `<section class="bloc${m === mois ? ' ici' : ''}"><h2>${nomMois(m)}${t ? `<em>${eur(t)}</em>` : ''}</h2><ul class="cats">${l.map((x, i) => `<li class="${x.ok ? 'fait' : ''}">${cocher(`memo.${m}.${i}.ok`, x.ok, x.t)}${champ(`memo.${m}.${i}.t`, x.t, 'txt', 'aria-label="Description"')}${champ(`memo.${m}.${i}.m`, x.m, 'eur', 'placeholder="montant" aria-label="Montant"')}${suppr('memo', `${m}.${i}`, x.t)}</li>`).join('')}</ul><button class="lien" data-a="plusMemo" data-v="${m}">${ic(I.plus)}Ajouter</button></section>`; }).join('')}</div>`;
}

/* ---------- 3. Prévisionnel ---------- */
function previsionnel() {
  const ms = [...Array(12).keys()], r = {}; for (const t of 'RFDE') r[t] = ms.map(m => totP(t, m));
  const depart = ms.map(m => Y.soldesMois[m] ?? 0), dispo = ms.map(m => depart[m] + r.R[m] - r.F[m] - r.D[m] - r.E[m]), S = a => a.reduce((x, y) => x + y, 0), ici = m => m === mois ? ' class="ici"' : '';
  const rang = (n, v, tot, aide) => `<tr class="tt"><th${aide ? ` title="${aide}"` : ''}>${n}</th>${v.map((x, m) => `<td${ici(m)}>${typeof x === 'string' ? x : M(x)}</td>`).join('')}<td>${tot}</td></tr>`;
  return `<header class="tete"><h1>Prévisionnel ${ech(D.annee)}</h1></header><p class="aide">${TACTILE ? 'Touchez un montant pour le changer. Le tableau défile vers la droite.' : "Entrée descend d'une ligne. Ctrl + Entrée recopie le montant jusqu'à la fin de l'année."}</p><div class="defile"><table class="prev"><thead><tr><th>Catégorie</th>${ms.map(m => `<th class="n${m === mois ? ' ici' : ''}">${nomMois(m)}</th>`).join('')}<th class="n">Total annuel</th></tr></thead><tbody>
    <tr><th>Solde de début de mois</th>${ms.map(m => `<td${ici(m)}>${champ(`soldesMois.${m}`, Y.soldesMois[m], 'eur', `data-g="s.${m}" placeholder="0,00" aria-label="Solde de début, ${nomMois(m)}"`)}</td>`).join('')}<td></td></tr>
    ${rang('Montant total disponible', dispo, '', 'Solde de début + revenus − factures − dépenses − épargnes')}${rang('Épargne de la période', r.E, M(S(r.E)))}${rang("Taux d'épargne", ms.map(m => r.R[m] ? pct(r.E[m] / r.R[m]) : '0 %'), S(r.R) ? pct(S(r.E) / S(r.R)) : '0 %')}
    ${['R', 'F', 'D', 'E'].map(t => `<tr class="sec t-${t}"><th>${TITRES[t]}</th>${r[t].map((x, m) => `<td${ici(m)}>${M(x)}</td>`).join('')}<td>${M(S(r[t]))}</td></tr>${Y.cats.filter(c => c.type === t).map(c => `<tr><th title="${ech(c.nom)}">${ech(c.nom)}</th>${ms.map(m => `<td${ici(m)}>${champ(`prevu.${c.id}.${m}`, Y.prevu[c.id]?.[m] || null, 'eur', `data-g="${c.id}.${m}" aria-label="${ech(c.nom)}, ${nomMois(m)}"`)}</td>`).join('')}<td>${M(prevuC(c.id, 12))}</td></tr>`).join('')}`).join('')}</tbody></table></div>`;
}

/* ---------- 4. Transactions ---------- */
const sa = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const neuve = () => { const p = mois < 12 ? per(mois) : { debut: Y.debut, fin: finAn() }, t = auj(); return { id: '', ok: false, d: t >= p.debut && t <= p.fin ? t : p.debut, m: null, t: 'D', c: '', de: Y.comptes[0]?.id || '', vers: '', n: '' }; };
function comptesPour(o) { // comptes habituels selon le type
  const cc = Y.comptes[0]?.id || '', nom = cat(o.c)?.nom, ep = (Y.comptes.find(c => c.epargne && c.nom === nom) || Y.comptes.find(c => c.epargne))?.id || '';
  [o.de, o.vers] = { R: ['', cc], B: ['', cc], F: [cc, ''], D: [cc, ''], E: [cc, ep], X: [ep, cc], T: [cc, ep] }[o.t];
}
const lireLigne = z => { const v = k => $(`[data-l=${k}]`, z), o = saisie; o.ok = v('ok').checked; o.d = v('d').value; const t = v('m').value.trim(); o.brut = t; o.m = t ? C.lireMontant(t) : null; o.faux = !!t && o.m === null; o.t = v('t').value; o.c = o.t === 'T' ? '' : v('c').value; o.de = v('de').value; o.vers = v('vers').value; o.n = v('n').value.trim(); return o; };
function ligneEdit(o, nouv) {
  return `<tr class="edit" data-id="${ech(o.id)}"><td><input type="checkbox" data-l="ok" ${o.ok ? 'checked' : ''} aria-label="Passée en banque"></td><td><input type="date" data-l="d" value="${o.d}" aria-label="Date"></td><td><input data-l="m" inputmode="decimal" class="num" value="${ech(o.brut ?? cm(o.m))}" placeholder="montant" aria-label="Montant" autocomplete="off"></td>
    <td><select data-l="t" aria-label="Type">${Object.entries(TYPES).map(([k, n]) => opt(k, n, o.t)).join('')}</select></td><td><select data-l="c" aria-label="Catégorie" ${o.t === 'T' ? 'disabled' : ''}>${o.t === 'T' ? opt('', '', '') : optCats(CATDE[o.t], o.c, 'Choisir')}</select></td>
    <td><select data-l="de" aria-label="Depuis">${optCpt(o.de, 'Externe')}</select></td><td><select data-l="vers" aria-label="Vers">${optCpt(o.vers, 'Externe')}</select></td><td><input data-l="n" value="${ech(o.n)}" placeholder="description" aria-label="Description" autocomplete="off"></td>
    <td class="act"><button class="b carre" data-a="valider" title="${nouv ? 'Ajouter' : 'Valider'} (Entrée)" aria-label="${nouv ? 'Ajouter' : 'Valider'}">${ic(nouv ? I.plus : I.ok)}</button>${nouv ? '' : `<button class="ib" data-a="fermerLigne" aria-label="Ne pas modifier" title="Échap">${ic(I.x)}</button>`}</td></tr>`;
}
function filtrees() {
  const q = sa(f.q.trim());
  return opsDe(mois).filter(o => (!f.t || o.t === f.t) && (!f.c || o.c === f.c) && (!f.cp || o.de === f.cp || o.vers === f.cp) && (!f.etat || (f.etat === 'vide' ? o.m === null : (f.etat === 'oui') === !!o.ok)) && (!q || sa(`${cat(o.c)?.nom || ''} ${o.n || ''} ${TYPES[o.t]} ${cm(o.m)} ${jj(o.d)}`).includes(q)))
    .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
function transactions() {
  if (!edite) saisie ||= neuve(); const l = filtrees(), hors = Y.ops.filter(o => !dansAn(o)).length;
  const s = l.reduce((a, o) => a + (o.m || 0) * ({ R: 1, B: 1, F: -1, D: -1 }[o.t] || 0), 0), vides = l.filter(o => o.m === null).length;
  return `<header class="tete"><h1>Transactions <small>${periode(mois)}</small></h1>${choixMois(true)}</header>
    <div class="filtres"><input type="search" data-fi="q" data-f="q" placeholder="Chercher un nom, un montant, une date" value="${ech(f.q)}" aria-label="Chercher"><select data-fi="t" aria-label="Type">${opt('', 'Tous les types', f.t)}${Object.entries(TYPES).map(([k, n]) => opt(k, n, f.t)).join('')}</select><select data-fi="c" aria-label="Catégorie">${optCats('RFDE', f.c, 'Toutes les catégories')}</select><select data-fi="cp" aria-label="Compte">${optCpt(f.cp, 'Tous les comptes')}</select>
    <select data-fi="etat" aria-label="État">${[['', 'Cochées ou non'], ['non', 'Pas encore passées'], ['oui', 'Passées en banque'], ['vide', 'Sans montant']].map(([v, n]) => opt(v, n, f.etat)).join('')}</select>${Object.values(f).some(Boolean) ? '<button class="b s" data-a="sansFiltre">Effacer</button>' : ''}</div>
    <p class="resume"><b>${pl(l.length, 'transaction', 'transactions')}</b>, entrées moins sorties ${M(s)}${vides ? `, <button class="lien" data-a="vides">${vides} sans montant</button>` : ''}${hors ? `. ${pl(hors, 'transaction a une date', 'transactions ont une date')} hors de l'année.` : ''}${mois < 12 && mois > 0 ? `<button class="b s" data-a="recopier">Recopier ${nomMois(mois - 1).toLowerCase()}</button>` : ''}</p>
    <div class="defile"><table class="tr"><thead><tr><th title="Passée en banque">OK</th><th>Date</th><th class="n">Montant</th><th>Type</th><th>Catégorie</th><th>Depuis</th><th>Vers</th><th>Description</th><th></th></tr></thead><tbody>${edite ? '' : ligneEdit(saisie, true)}
    ${l.map(o => o.id === edite ? ligneEdit(saisie) : `<tr data-id="${ech(o.id)}" class="${o.ok ? '' : 'attente'}${o.m === null ? ' vide' : ''}"><td><input type="checkbox" data-a="ok" ${o.ok ? 'checked' : ''} aria-label="${ech(cat(o.c)?.nom || TYPES[o.t])}, passée en banque"></td><td data-a="ligne">${jj(o.d)}</td><td data-a="ligne" class="n ${'RB'.includes(o.t) ? 'plus' : ''}">${o.m === null ? '<i class="afaire">à compléter</i>' : `<b>${eur(o.m)}</b>`}</td><td data-a="ligne"><span class="puce t-${{ B: 'D', X: 'E' }[o.t] || o.t}">${TYPES[o.t]}</span></td><td data-a="ligne"><span class="nom">${icCat(cat(o.c)?.nom, o.t)}<b>${ech(cat(o.c)?.nom || '')}</b></span></td><td data-a="ligne">${ech(nomC(o.de))}</td><td data-a="ligne">${ech(nomC(o.vers))}</td><td data-a="ligne">${ech(o.n)}</td><td class="act"><button class="ib mod" data-a="ligne" aria-label="Modifier" title="Modifier">${ic(I.modif)}</button>${suppr('op', o.id, 'la transaction')}</td></tr>`).join('')}</tbody></table></div>${l.length ? '' : '<p class="aide">Aucune transaction ici. Remplissez la première ligne du tableau pour en ajouter une.</p>'}`;
}

/* ---------- 5. Budget ---------- */
let dires = [], dire = 0; // ce que dit le porte-monnaie
function budget() {
  const lib = finAn() < auj() ? `en banque, fin ${ech(D.annee)}` : Y.debut > auj() ? `en banque, départ ${ech(D.annee)}` : "en banque aujourd'hui";
  const ops = opsDe(mois), r = C.reel(ops), R = {}, P = {}; for (const t of 'RFDE') { R[t] = totR(r, t); P[t] = totP(t, mois); }
  const cc = Y.comptes[0], act = cc ? reelC(cc.id) : 0, ven = cc ? avenirC(cc.id, mois) : 0, sorties = R.F + R.D, ben = R.R - sorties, parts = R.F + R.D + Math.max(0, R.E);
  const eff = ops.reduce((a, o) => o.t === 'E' ? a + o.m : a, 0), rep = ops.reduce((a, o) => o.t === 'X' ? a + o.m : a, 0);
  const encours = (mois === 12 ? finAn() : per(mois).fin) >= auj();
  const ecart = (t, p, x) => t === 'F' || t === 'D' ? p - x : x - p, bon = (t, p, x) => t === 'F' || t === 'D' ? x <= p : x >= p;
  const barre = (t, x, p) => { const m = Math.max(Math.abs(x), p, 1), trop = p > 0 && x > p && (t === 'F' || t === 'D'); return `<i><u class="t-${t}" style="width:${Math.max(0, trop ? p : x) / m * 100}%"></u>${trop ? `<u class="trop" style="width:${(x - p) / m * 100}%"></u>` : ''}</i>`; };
  const top = (t, g) => Y.cats.filter(c => t.includes(c.type) && g(c) > 0).sort((a, b) => g(b) - g(a))[0], tr = top('FD', c => prevuC(c.id, mois) > 0 ? (r[c.id] || 0) - prevuC(c.id, mois) : 0), gr = top('FD', c => r[c.id] || 0);
  const etat = { vide: !ops.length, ven, rev: R.R || P.R, ben, depasse: tr ? [tr.nom, (r[tr.id] || 0) - prevuC(tr.id, mois)] : null, gros: gr ? [gr.nom, r[gr.id]] : null }; dires = Fun.phrases(etat, eur); dire = 0;
  const tab = t => { const l = Y.cats.filter(c => c.type === t && (D.zeros || prevuC(c.id, mois) || r[c.id])); return `<section class="bloc detail o-${t}"><h2>${TITRES[t]}</h2><table><thead><tr><th>Catégorie</th><th class="n">Prévu</th><th class="n">Réel</th><th class="n">Écart</th></tr></thead><tbody><tr class="tt"><th>Total</th><td class="n">${M(P[t])}</td><td class="n">${M(R[t])}</td><td class="n">${M(ecart(t, P[t], R[t]))}</td></tr>${l.map(c => { const p = prevuC(c.id, mois), x = r[c.id] || 0; return `<tr><td><button class="nom" data-a="voirCat" data-v="${ech(c.id)}" title="Voir les transactions">${icCat(c.nom, t)}<span>${ech(c.nom)}<span class="mini">${barre(t, x, p)}</span></span></button></td><td class="n">${M(p)}</td><td class="n"><b>${M(x)}</b></td><td class="n">${M(ecart(t, p, x))}</td></tr>`; }).join('')}</tbody></table></section>`; };
  return `<header class="tete"><h1>${mois === 12 ? `Budget ${ech(D.annee)}` : nomMois(mois, true)} <small>${periode(mois)}</small></h1>${choixMois(true)}</header>
    <div class="grille tdb"><section class="bloc solde">${rigolo() ? `<div class="scene"><div><h2>${ech(cc?.nom || 'Compte')}</h2><strong class="geant" style="--n:${eur(act).length}">${nf('act', act)}</strong><p>${lib}</p></div><button class="mascotte" data-a="bourse" aria-label="Faire parler le porte-monnaie">${Fun.bourse(Fun.humeur(etat))}</button><p class="dit" aria-live="polite">${ech(dires[0])}</p></div>` : `<h2>${ech(cc?.nom || 'Compte')}</h2><strong class="geant">${nf('act', act)}</strong><p>${lib}</p>`}
      <dl><div><dt>Solde réel à venir</dt><dd>${nf('ven', ven)}</dd></div><div><dt>Encore en attente</dt><dd>${eur(ven - act)}</dd></div><div><dt>Factures et dépenses</dt><dd>${nf('sor', sorties)}</dd></div></dl><div id="courbe" class="gr" role="img" aria-label="Solde du compte jour par jour"></div></section>
    <section class="bloc bilan"><h2>Réel et prévu</h2>${['R', 'F', 'D', 'E'].map(t => `<div class="barre">${rigolo() ? Fun.copain(t, !P[t] || bon(t, P[t], R[t]) || (encours && 'RE'.includes(t))) : ''}<span>${TITRES[t]}</span><b>${nf('b' + t, R[t])}</b>${barre(t, R[t], P[t])}<small>${P[t] ? `prévu ${eur(P[t])}` : 'rien de prévu'}</small>${P[t] ? `<small class="${bon(t, P[t], R[t]) ? 'bon' : encours && 'RE'.includes(t) ? '' : 'neg'}">${bon(t, P[t], R[t]) ? 'dans le budget' : t === 'F' || t === 'D' ? `dépassé de ${eur(R[t] - P[t])}` : `${encours ? 'encore' : 'il manque'} ${eur(P[t] - R[t])}${encours ? ' à venir' : ''}`}</small>` : '<small></small>'}</div>`).join('')}
      <p class="cle ${ben < 0 ? 'perte' : ''}">${ic(ben < 0 ? I.bas : I.haut)}<strong>${nf('ben', ben)}</strong><span>${ben < 0 ? 'de perte' : 'de bénéfice'} sur la période</span></p></section></div>
    <section class="bloc"><h2>Où va l'argent</h2>${R.R > 0 || sorties > 0 ? `<div id="flux" class="gr" role="img" aria-label="Flux des revenus vers les factures, les dépenses et l'épargne ; les montants sont dans les tableaux"></div>` : '<p class="aide">Rien à montrer sur cette période : ajoutez des transactions.</p>'}</section>
    <div class="grille duo eg"><section class="bloc"><h2>Répartition et épargne</h2>${parts ? `<div class="part">${[['F', R.F], ['D', R.D], ['E', Math.max(0, R.E)]].map(([t, v]) => v > 0 ? `<i class="t-${t}" style="flex:${v}"></i>` : '').join('')}</div><ul class="leg">${[['F', R.F], ['D', R.D], ['E', Math.max(0, R.E)]].map(([t, v]) => `<li><i class="t-${t}"></i>${TITRES[t]}<b>${pct(v / parts)}</b></li>`).join('')}</ul>` : '<p class="aide">Rien à répartir sur cette période.</p>'}<p class="phrase"><b>${eur(Math.abs(R.E))}</b> ${R.E < 0 ? "repris sur l'épargne" : 'mis de côté'}${R.R ? `, soit ${pct(Math.abs(R.E) / R.R)} des revenus` : ''}. ${eur(eff)} d'effort d'épargne et ${eur(rep)} d'épargne utilisée.</p></section>
    <section class="bloc"><h2>Soldes des comptes</h2><table><thead><tr><th>Compte</th><th class="n">Réel</th><th class="n">À venir</th></tr></thead><tbody><tr class="tt"><th>Total</th><td class="n">${M(Y.comptes.reduce((a, c) => a + reelC(c.id), 0))}</td><td class="n">${M(Y.comptes.reduce((a, c) => a + avenirC(c.id, mois), 0))}</td></tr>${Y.comptes.map(c => `<tr><td>${ech(c.nom)}</td><td class="n"><b>${M(reelC(c.id))}</b></td><td class="n">${M(avenirC(c.id, mois))}</td></tr>`).join('')}</tbody></table></section></div>
    <div class="entre"><h1>Détail par catégorie</h1><label class="lg court"><input type="checkbox" class="inter" data-a="zeros" ${D.zeros ? 'checked' : ''}>Afficher les catégories à zéro</label></div>
    <div class="grille duo ordre">${tab('F')}<div class="pile">${tab('R')}${tab('D')}${tab('E')}</div></div>`;
}
function courbe() {
  const el = $('#courbe'), cc = Y.comptes[0]; if (!el || !cc) return; const p = mois === 12 ? { debut: Y.debut, fin: finAn() } : per(mois), par = {}; let s = cc.solde; for (const o of Y.ops) if (o.d < p.debut) s += C.effet(o, cc.id); else if (o.d <= p.fin) (par[o.d] ||= []).push(o);
  const pts = [], fc = fD({ day: 'numeric', month: 'short' }); for (let d = p.debut; d <= p.fin; d = C.plusJours(d, 1)) { const l = par[d] || []; for (const o of l) s += C.effet(o, cc.id); pts.push({ v: s, x: fc(d), titre: jma(d), detail: l.slice(0, 4).map(o => `${cat(o.c)?.nom || TYPES[o.t]} ${o.m === null ? 'à compléter' : eur(o.m)}`).join(', ') + (l.length > 4 ? '…' : '') }); }
  aire(el, pts, { couleur: rigolo() ? '#1B1333' : '#FFFFFF', clair: true, marche: mois < 12 });
}
/* Flux de l'argent (diagramme de Sankey d'ECharts) */
function flux() {
  const el = $('#flux'); if (!el) return; const r = C.reel(opsDe(mois)), n = [], l = [], id = {}, ajout = (nom, t, v, cat) => { const k = `${t}:${nom}`; if (!id[k]) { id[k] = 1; n.push({ name: k, nom, v, cat, itemStyle: { color: coul(`--t${t[0]}`) } }); } return k; }, lien = (a, b, v, t) => { if (v > 0) l.push({ source: a, target: b, value: v, lineStyle: { color: coul(`--t${t}`) } }); };
  const groupe = (t, max) => { const x = Y.cats.filter(c => c.type === t && r[c.id] > 0).map(c => ({ nom: c.nom, v: r[c.id], id: c.id })).sort((a, b) => b.v - a.v); if (x.length > max + 1) { const q = x.splice(max); x.push({ nom: `${q.length} autres`, v: q.reduce((a, c) => a + c.v, 0) }); } return x; };
  const S = x => x.reduce((a, c) => a + c.v, 0), G = { R: groupe('R', 6), F: groupe('F', 9), D: groupe('D', 7), E: groupe('E', 5) }, sortie = S(G.F) + S(G.D) + S(G.E), repris = Y.cats.reduce((a, c) => c.type === 'E' && r[c.id] < 0 ? a - r[c.id] : a, 0), entre = S(G.R) + repris, total = Math.max(entre, sortie), M0 = ajout('Argent du mois', 'R0', total);
  G.R.forEach(c => lien(ajout(c.nom, 'R', c.v, c.id), M0, c.v, 'R')); if (repris) lien(ajout("Repris sur l'épargne", 'E1', repris), M0, repris, 'E'); if (sortie > entre) lien(ajout('Puisé sur le solde', 'N1', sortie - entre), M0, sortie - entre, 'N');
  for (const t of 'FDE') { const v = S(G[t]); if (!v) continue; const k = ajout(TITRES[t], t + '0', v); lien(M0, k, v, t); G[t].forEach(c => lien(k, ajout(c.nom, t, c.v, c.id), c.v, t)); } if (entre > sortie) lien(M0, ajout('Reste', 'N2', entre - sortie), entre - sortie, 'N');
  const fin = Math.max(G.R.length, G.F.length + G.D.length + G.E.length + 1); el.style.height = Math.max(330, Math.min(820, fin * 36)) + 'px'; const par = Object.fromEntries(n.map(x => [x.name, x])), etroit = el.clientWidth < 800;
  const g = graphe(el, { tooltip: { trigger: 'item', ...bulle(), formatter: q => q.dataType === 'edge' ? `${ech(par[q.data.source].nom)} vers ${ech(par[q.data.target].nom)}<br><b>${eur(q.value)}</b>` : `<b>${ech(par[q.name].nom)}</b><br>${eur(par[q.name].v)}${entre ? `, ${pct(par[q.name].v / entre)} des entrées` : ''}` },
    series: [{ type: 'sankey', left: 4, right: etroit ? 150 : 250, top: 8, bottom: 8, nodeWidth: 14, nodeGap: 17, draggable: false, layoutIterations: 40, data: n, links: l, itemStyle: { borderWidth: 0, borderRadius: 4 }, lineStyle: { opacity: .24, curveness: .5 }, emphasis: { focus: 'adjacency', lineStyle: { opacity: .5 } }, label: { color: coul('--encre'), fontSize: 13.5, distance: 9, formatter: q => `{n|${par[q.name].nom}}  {v|${eur(par[q.name].v)}}`, rich: { n: { fontWeight: 600, color: coul('--encre'), fontSize: 13.5 }, v: { color: coul('--encre-2'), fontSize: 13.5 } } } }] });
  g?.on('click', q => { const c = par[q.name]?.cat; if (c) ACTIONS.voirCat({ dataset: { v: c } }); });
}

/* ---------- 6. Épargnes ---------- */
function epargnes() {
  const ce = Y.comptes.filter(c => c.epargne), l = Y.cats.map((c, i) => ({ c, i })).filter(x => x.c.type === 'E').map(({ c }) => { const d = epDepart(c.id, compteEp), k = epCumul(c.id, compteEp), o = Y.objectifs[c.id] || 0; return { c, d, k, t: d + k, o }; }), S = k => l.reduce((a, x) => a + x[k], 0);
  return `<header class="tete"><h1>Épargnes ${ech(D.annee)}</h1></header><div class="grille tdb"><section class="bloc solde ep-s">${rigolo() ? Fun.bocal(S('o') ? l.filter(x => x.o).reduce((a, x) => a + Math.min(x.o, Math.max(0, x.t)), 0) / S('o') : .5) : ''}<h2>En épargne</h2><strong class="geant">${nf('ep', ce.reduce((a, c) => a + reelC(c.id), 0))}</strong><p>${S('k') < 0 ? `${eur(-S('k'))} repris` : `${eur(S('k'))} épargnés`} cette année</p><div id="evo" class="gr" role="img" aria-label="Total de l'épargne à la fin de chaque mois"></div></section>
    <section class="bloc"><h2>Comptes épargne</h2><div class="cptes">${ce.map(c => { const v = reelC(c.id), t = ce.reduce((a, x) => a + Math.max(0, reelC(x.id)), 0) || 1; return `<div class="barre"><span>${ech(c.nom)}</span><b>${eur(v)}</b><i><u class="t-E" style="width:${Math.max(0, v) / t * 100}%"></u></i><small>${pct(Math.max(0, v) / t)} du total</small></div>`; }).join('') || '<p class="aide">Aucun compte épargne : cochez-les dans Paramètres.</p>'}</div></section></div>
    <div class="filtres"><label class="lg court">Compte<select data-a="compteEp">${optCpt(compteEp, 'Global')}</select></label></div>
    <div class="defile"><table class="ep"><thead><tr><th>Catégorie</th><th class="n">Solde de départ</th><th class="n">Objectif</th><th class="n">Cumul annuel</th><th class="n">Total en épargne</th><th class="n">Reste à épargner</th><th>Progression</th></tr></thead><tbody>${l.map(x => `<tr><th><span class="nom">${icCat(x.c.nom, 'E')}<span>${ech(x.c.nom)}</span></span></th><td class="n">${M(x.d)}</td><td class="n">${champ(`objectifs.${x.c.id}`, x.o || null, 'eur', `placeholder="aucun" aria-label="Objectif, ${ech(x.c.nom)}"`)}</td><td class="n">${M(x.k)}</td><td class="n"><b>${M(x.t)}</b></td><td class="n">${x.o ? M(Math.max(0, x.o - x.t)) : ''}</td><td>${x.o ? jauge(x.t / x.o) : ''}</td></tr>`).join('')}<tr class="tt"><th>Total</th><td class="n">${M(S('d'))}</td><td class="n">${M(S('o'))}</td><td class="n">${M(S('k'))}</td><td class="n">${M(S('t'))}</td><td></td><td></td></tr></tbody></table></div>`;
}
const jauge = p => `<span class="jg"><i><u style="width:${Math.max(0, Math.min(1, p)) * 100}%"></u></i>${Math.round(Math.max(0, p) * 100)} %</span>`;
function evolution() {
  const el = $('#evo'); if (!el) return; const cs = Y.cats.filter(c => c.type === 'E'), der = Math.max(-1, ...Array.from({ length: 12 }, (_, i) => opsDe(i).length || per(i).fin < auj() ? i : -1)), pts = [{ v: cs.reduce((a, c) => a + epDepart(c.id), 0), x: 'Départ', titre: 'Au départ' }, ...[...Array(der + 1).keys()].map(i => ({ v: cs.reduce((a, c) => a + epDepart(c.id) + epCumul(c.id, '', o => o.d <= per(i).fin), 0), x: court(i), titre: `Fin ${nomMois(i, true).toLowerCase()}` }))];
  if (pts.length < 2) pts.push({ ...pts[0], x: '' }); aire(el, pts, { couleur: rigolo() ? '#1B1333' : '#FFFFFF', clair: true });
}

/* ---------- 7. Crédits et dettes ---------- */
let detteDu = [];
function desendetter() { const el = $('#desen'); if (!el) return; const pts = [{ v: detteDu.reduce((a, d) => a + d.du, 0), x: 'Départ', titre: 'Au départ' }, ...Array.from({ length: 12 }, (_, i) => ({ v: detteDu.reduce((a, d) => a + Math.max(0, d.du - Y.ops.reduce((b, o) => o.c === d.id && o.d <= per(i).fin ? b + (o.t === 'B' ? -o.m : o.m) : b, 0)), 0), x: court(i), titre: `Fin ${nomMois(i, true).toLowerCase()}`, detail: 'reste dû' }))]; aire(el, pts, { couleur: coul('--tF') }); }
function credits() {
  const l = Y.cats.filter(c => c.type === 'F' && c.credit).map(c => { const x = Y.credits[c.id] || {}, total = (x.capital || 0) + (x.interets || 0), an = Y.ops.reduce((a, o) => o.c === c.id && o.ok ? a + (o.t === 'B' ? -o.m : o.m) : a, 0), fait = (x.deja || 0) + an; return { c, x, total, an, fait, du: Math.max(0, total - fait) }; });
  const mens = l.reduce((a, y) => a + (y.x.mens || 0), 0), du = l.reduce((a, y) => a + y.du, 0), rev = totP('R', 12) || totR(C.reel(Y.ops), 'R');
  detteDu = l.map(y => ({ id: y.c.id, du: Math.max(0, y.total - (y.x.deja || 0)) }));
  if (!l.length) return `<h1>Crédits et dettes ${ech(D.annee)}</h1><section class="bloc tranquille">${rigolo() ? Fun.bourse('riche') : ''}<div><p>${rigolo() ? 'Aucun crédit suivi. Léger comme une plume !' : 'Aucun crédit suivi.'} Pour en suivre un, ajoutez-le dans les factures de l'onglet Paramètres et cochez sa case.</p><p><a href="#parametres">Aller aux Paramètres</a></p></div></section>`;
  const b = (id, k, v, n = 'eur') => champ(`credits.${id}.${k}`, v || null, n, `aria-label="${k}"`);
  return `<h1>Crédits et dettes ${ech(D.annee)}</h1><div class="grille p3"><section class="bloc"><p class="cle"><strong>${eur(du)}</strong><span>de dettes restant dues</span></p></section><section class="bloc"><p class="cle"><strong>${eur(mens)}</strong><span>de mensualité totale</span></p></section><section class="bloc"><p class="cle"><strong>${rev ? pct(mens * 12 / rev) : '0 %'}</strong><span>de taux d'endettement, plafond recommandé 35 %</span></p></section></div><section class="bloc"><h2>Progression du désendettement</h2><div id="desen" class="gr" role="img" aria-label="Reste dû à la fin de chaque mois"></div></section>
    <div class="defile"><table class="ep"><thead><tr><th>Crédit ou dette</th><th class="n">Capital</th><th class="n">Intérêts</th><th class="n">Durée (mois)</th><th class="n">Taux (%)</th><th class="n">Total</th><th class="n">Mensualité</th><th class="n">Déjà remboursé</th><th class="n">Cumul annuel</th><th class="n">Reste dû</th><th>Progression</th></tr></thead><tbody>${l.map(({ c, x, total, an, fait, du }) => `<tr><th>${ech(c.nom)}</th><td>${b(c.id, 'capital', x.capital)}</td><td>${b(c.id, 'interets', x.interets)}</td><td>${b(c.id, 'duree', x.duree, 'nb')}</td><td>${b(c.id, 'taux', x.taux, 'nb')}</td><td class="n">${M(total)}</td><td>${b(c.id, 'mens', x.mens)}</td><td>${b(c.id, 'deja', x.deja)}</td><td class="n">${M(an)}</td><td class="n">${M(du)}</td><td>${total ? jauge(fait / total) : ''}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- Saisie ---------- */
function ecrire(e) {
  const k = e.dataset.k || 'txt', ch = e.dataset.b.split('.'); let v = k === 'bool' ? e.checked : e.value.trim();
  if (k === 'eur') { v = v === '' ? null : C.lireMontant(v); if (v === null && e.value.trim()) { avis('Montant illisible. Exemple : 45,50'); e.classList.add('faux'); return false; } if (v === null && /\.(solde)$|^epargneDepart/.test(e.dataset.b)) v = 0; }
  if (k === 'nb') v = parseFloat(v.replace(',', '.')) || 0;
  if (k === 'date' && !/^\d{4}-\d\d-\d\d$/.test(v)) return false;
  if (k === 'txt' && !v && /\.nom$/.test(e.dataset.b)) { avis('Le nom ne peut pas être vide.'); rendre(); return false; }
  let o = Y; for (let i = 0; i < ch.length - 1; i++) o = o[ch[i]] ??= ch[0] === 'prevu' ? Array(12).fill(0) : {};
  const d = ch.at(-1); if (ch[0] === 'prevu') v = v || 0; if (ch[0] === 'objectifs' && !v) delete o[d]; else o[d] = v; return true;
}
function valider() {
  const z = $('tr.edit'), o = lireLigne(z), faute = (t, k) => { avis(t); $(`[data-l=${k}]`, z).focus(); };
  const p = defaut(o); if (p) return faute(...p);
  const nouv = !edite; if (nouv) Y.ops.push({ ...propre(o), id: nid() }); else Object.assign(Y.ops.find(x => x.id === edite), propre(o));
  if (nouv) saisie = { ...neuve(), d: o.d, t: o.t, de: o.de, vers: o.vers }; else finEdit(); change(); if (nouv) { $('tr.edit [data-l=m]').focus(); avis(rigolo() ? `${Fun.mot(o.t)} ${o.m ? eur(o.m) + ' ajoutés.' : 'Ajouté, il manque le montant.'}` : 'Transaction ajoutée'); if (rigolo() && o.m) { const b = $('tr.edit [data-a=valider]').getBoundingClientRect(); Fun.lancer(o.t, b.left + b.width / 2, b.top + b.height / 2); } }
}
const cocherOp = t => { if (rigolo() && t.checked) { const b = t.getBoundingClientRect(); Fun.tampon(b.right, b.top + b.height / 2); } Y.ops.find(o => o.id === t.closest('tr').dataset.id).ok = t.checked; change(false); setTimeout(bientot); };
const finEdit = () => { edite = null; saisie = brouillon; brouillon = null; };
const fermerLigne = () => { finEdit(); rendre(); };
const defaut = o => !/^\d{4}-/.test(o.d) ? ['Choisissez une date.', 'd'] : o.faux ? ['Montant illisible. Exemple : 45,50', 'm'] : o.m !== null && o.m < 0 ? ['Écrivez un montant positif : le type indique le sens.', 'm'] : o.t !== 'T' && !cat(o.c) ? ['Choisissez une catégorie.', 'c'] : o.de === o.vers ? ['Choisissez deux comptes différents.', 'vers'] : o.d < Y.debut || o.d > finAn() ? [`Cette date n'est pas dans l'année : ${periode(12).toLowerCase()}.`, 'd'] : null;
const propre = ({ brut, faux, dTouche, ...o }) => o;
/* On quitte une ligne en cours de modification : elle est gardée si elle est correcte */
function quitterLigne() {
  if (!edite) return; const o = saisie, i = Y.ops.findIndex(x => x.id === edite), neuf = propre(o), f0 = i >= 0 && JSON.stringify(neuf) !== JSON.stringify(propre(Y.ops[i])) || o.faux; finEdit(); if (!f0) return;
  const p = defaut(o); if (p) return avis(`Modification non gardée. ${p[0]}`); Y.ops[i] = neuf; change(false); avis('Modification gardée. ' + ANNULER);
}
/* La nouvelle ligne suit le mois affiché, sauf si sa date a été choisie */
const suivre = () => { if (saisie && !edite && !saisie.dTouche) saisie.d = neuve().d; };

/* ---------- Fichier ---------- */
function page() { const j = JSON.stringify({ ...D, base: D.enregistre, sale: 0 }).replace(/</g, '\\u003c'), a = SOURCE.indexOf('>', SOURCE.indexOf('id="donnees"')) + 1; return SOURCE.slice(0, a) + j + SOURCE.slice(SOURCE.indexOf('</' + 'script>', a)); }
function telecharger(nom, type, t) { if (APPLI) return APPLI.enregistrer(nom, type, t); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type })); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/* Le fichier contient les données telles qu'elles étaient à l'instant t */
function ecritLe(t) { D.base = t; if (D.enregistre === t) D.sale = 0; heure = Date.now(); try { const x = JSON.stringify(D); localStorage.setItem(CLE, x); lu = x; } catch { /* plein */ } if ($('.bandeau')) rendre(); etatFichier(); }
/* Chrome crée le fichier vide, puis le remplit, et peut bloquer cette écriture sans prévenir (contrôle de sécurité des .html) : on relit la taille, et sinon on passe par les téléchargements */
const BLOQUE = CLE + '-ecriture-bloquee', bloque = () => { try { return !!localStorage.getItem(BLOQUE); } catch { return false; } };
async function enregistrer() {
  if (document.activeElement?.dataset?.b) document.activeElement.blur(); const nom = 'Budget Planner hors ligne.html';
  if (APPLI) { const t = D.enregistre; window.apresEnregistrement = ok => { if (ok) ecritLe(t); }; return telecharger(nom, 'text/html', page()); }
  let m = 'Nouvelle copie dans vos téléchargements';
  if (window.showSaveFilePicker && !bloque()) {
    if (!poignee) try { poignee = await showSaveFilePicker({ suggestedName: nom, types: [{ description: 'Page HTML', accept: { 'text/html': ['.html'] } }] }); } catch (e) { if (e.name === 'AbortError') return; }
    if (poignee) try {
      const t = D.enregistre, x = new Blob([page()], { type: 'text/html' }), w = await poignee.createWritable(); await w.write(x); await w.close();
      if ((await poignee.getFile()).size !== x.size) throw Error('fichier incomplet'); ecritLe(t); return avis('Fichier enregistré');
    } catch (e) {
      try { if (!(await poignee.getFile()).size) await poignee.remove?.(); } catch { /* le fichier vide reste, sans gravité */ }
      poignee = null; if (e.name !== 'NotAllowedError') try { localStorage.setItem(BLOQUE, 1); } catch { /* plein */ } m = 'Le navigateur a bloqué ce fichier. Une copie complète est dans vos téléchargements.';
    }
  }
  const t = D.enregistre; telecharger(nom, 'text/html', page()); ecritLe(t); avis(m);
}
/* Partage : le menu du téléphone propose WhatsApp, Telegram, un mail… Le fichier partagé est le même que celui d'« Enregistrer » */
async function partager() {
  if (document.activeElement?.dataset?.b) document.activeElement.blur(); const nom = `Budget Planner ${auj()}.html`, t = page();
  if (APPLI?.partager) return APPLI.partager(nom, t);
  const x = new File([t], nom, { type: 'text/html' });
  if (navigator.canShare?.({ files: [x] })) try { return await navigator.share({ files: [x], title: 'Budget Planner' }); } catch (e) { if (e.name === 'AbortError') return; }
  telecharger(nom, 'text/html', t); avis('Copie dans vos téléchargements : joignez-la à votre message WhatsApp ou Telegram.');
}
function importer() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx'; i.multiple = true;
  i.onchange = async () => { const lus = []; try { for (const x of i.files) { const a = ImportPlanner.annee(await ImportPlanner.lire(await x.arrayBuffer()), nid); lus.push([C.plusMois(a.debut.slice(0, 7), a.avant && +a.debut.slice(8) > 1 ? 1 : 0).slice(0, 4), anneeSure(a)]); } } catch (e) { return avis(`Import impossible. ${e.message}`); }
    const deja = lus.map(l => l[0]).filter(a => D.annees[a] && !D.vierge), faire = () => { noter(...new Set([...Object.keys(D.annees), ...lus.map(l => l[0])])); if (deja.length) mettreDeCote(D); saisie = brouillon = edite = null; lus.sort((a, b) => a[0] < b[0] ? -1 : 1); for (const [a, y] of lus) D.annees[a] = y; if (D.vierge) { for (const a of Object.keys(D.annees)) if (!lus.some(l => l[0] === a)) delete D.annees[a]; delete D.vierge; } const an = String(new Date().getFullYear()); ouvrirAnnee(lus.some(l => l[0] === D.annee) ? D.annee : lus.some(l => l[0] === an) ? an : lus[0][0]); avantPhoto = photo(); garder(); location.hash = 'budget'; rendre(); avis(`Année ${lus.map(l => l[0]).join(', ')} importée`); };
    deja.length ? demander(`Remplacer ${deja.join(', ')} ?`, 'Ce qui a été saisi ici pour ces années sera remplacé par le classeur.', 'Remplacer', faire) : faire(); };
  i.click();
}
/* Ouvre un fichier « Budget Planner hors ligne.html » et reprend son contenu */
function ouvrirFichier() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.html,text/html';
  i.onchange = async () => reprendre(await i.files[0].text());
  i.click();
}
/* Contenu d'un fichier choisi ici, ou reçu d'une autre appli */
function reprendre(t) {
  if (!t.trim()) return avis("Ce fichier est vide (0 octet) : il ne contient aucune donnée. Rien n'a changé.");
  let x; try { const a = t.indexOf('>', t.indexOf('id="donnees"')) + 1; x = sures(JSON.parse(t.slice(a, t.indexOf('</' + 'script>', a)))); if (!Object.keys(x.annees).length) throw 0; } catch { return avis("Ce fichier n'est pas un Budget Planner rempli, ou il est abîmé. Rien n'a changé."); }
    const faire = () => { noter(...new Set([...Object.keys(D.annees), ...Object.keys(x.annees)])); mettreDeCote(D); saisie = brouillon = edite = null; D = x; D.base = x.enregistre; D.sale = 0; ouvrirAnnee(anneeDuJour()); avantPhoto = photo(); garder(false); theme(); location.hash = 'budget'; rendre(); avis('Vos données sont chargées'); };
    D.vierge ? faire() : demander(`Remplacer les données affichées ?`, "Tout ce qui est affiché ici sera remplacé par le contenu du fichier. La version actuelle sera mise de côté dans Paramètres.", 'Remplacer', faire);
}
/* Fichier envoyé à l'appli depuis WhatsApp, Telegram ou le gestionnaire de fichiers */
window.fichierRecu = () => { const t = APPLI?.recu?.(); if (!t) return; if ($('#dlg').open) $('#dlg').close(); reprendre(t); };
function demander(t, p, b, faire) { const d = $('#dlg'); d.className = ''; d.onmousedown = null; d.innerHTML = `<h2>${ech(t)}</h2><p>${ech(p)}</p><div><button class="b s" data-r="0">Annuler</button><button class="b" data-r="1">${ech(b)}</button></div>`; d.onclick = e => { const r = e.target.dataset?.r; if (r) { d.close(); if (r === '1') faire(); } }; d.showModal(); }
const quand = t => t > 1 ? new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'date inconnue';
/* Ce fichier et le navigateur n'ont pas le même contenu : c'est à la personne de choisir, et l'autre version est mise de côté */
function choisirVersion() {
  const d = $('#dlg'), x = autre, n = o => pl(Object.values(o.annees).reduce((a, y) => a + y.ops.length, 0), 'transaction', 'transactions'), rec = x.enregistre > D.base; d.className = 'choix'; d.onmousedown = null; d.onkeydown = null; d.oncancel = e => e.preventDefault();
  d.innerHTML = `<h2>Quelle version voulez-vous ouvrir ?</h2><p>Ce fichier et ce navigateur ne contiennent pas la même chose. L'autre version sera mise de côté, dans Paramètres.</p><div><button class="b s" data-r="f"><b>Ce fichier</b><small>enregistré le ${quand(D.base)}, ${n(D)}${rec ? '' : ', plus récent'}</small></button><button class="b s" data-r="n"><b>Ce navigateur</b><small>modifié le ${quand(x.enregistre)}, ${n(x)}${rec ? ', plus récent' : ''}</small></button></div>`;
  d.onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; d.close(); d.oncancel = null; autre = null; const f = D; if (r === 'n') { mettreDeCote(f); D = x; D.base = f.base; D.sale ||= Date.now(); } else mettreDeCote(x); ouvrirAnnee(anneeDuJour()); avantPhoto = photo(); garder(false); theme(); neufVue = true; rendre(); }; d.showModal();
}
/* soldes de fin d'une année, à reporter au départ de la suivante */
function reporter(de, vers) {
  const Y0 = Y; Y = de; const rang = (l, c) => l.filter(x => x.nom === c.nom && x.type === c.type).indexOf(c), jumeau = (l, l0, c) => l.find(x => x.id === c.id && x.nom === c.nom) || l.filter(x => x.nom === c.nom && x.type === c.type)[rang(l0, c)], s = de.comptes.map(c => [c, soldeC(c.id, () => true)]), e = []; for (const c of de.cats.filter(c => c.type === 'E')) for (const k of de.comptes) { const v = epDepart(c.id, k.id) + epCumul(c.id, k.id, () => true); if (v) e.push([c, k, v]); } Y = Y0;
  for (const [n, v] of s) { const c = jumeau(vers.comptes, de.comptes, n); if (c) c.solde = v; } vers.epargneDepart = e.map(([n, k, m]) => ({ m, c: jumeau(vers.cats, de.cats, n)?.id, compte: jumeau(vers.comptes, de.comptes, k)?.id })).filter(x => x.c && x.compte); if (vers.comptes[0]) vers.soldesMois[0] = vers.comptes[0].solde;
}

/* Palette de recherche : tout atteindre au clavier */
function palette() {
  const d = $('#dlg'), base = [...ONGLETS.map(([k, n]) => ({ n, s: 'Onglet', i: I[k], f: () => { location.hash = k; } })), ...Array.from({ length: 13 }, (_, i) => ({ n: i === 12 ? `Année ${D.annee}` : nomMois(i, true), s: 'Budget de la période', i: I.previsionnel, f: () => { quitterLigne(); mois = i; suivre(); if (onglet === 'budget') { neufVue = true; rendre(); } else location.hash = 'budget'; } })), ...Object.keys(D.annees).map(a => ({ n: `Ouvrir ${a}`, s: 'Année', i: I.previsionnel, f: () => ACTIONS.annee({ dataset: { v: a } }) })), ...Y.cats.map(c => ({ n: c.nom, s: `Transactions, ${TITRES[c.type].toLowerCase()}`, c, f: () => { mois = 12; ACTIONS.voirCat({ dataset: { v: c.id } }); } })), { n: 'Ajouter une transaction', s: 'Action', i: I.plus, f: () => ACTIONS.nouvelle() }, { n: 'Enregistrer le fichier', s: 'Action', i: I.save, f: enregistrer }, { n: 'Partager ma sauvegarde', s: 'Action', i: I.save, f: partager }, { n: 'Comment ça marche ?', s: 'Aide', i: I.cherche, f: () => ouvrirGuide() }];
  let l = [], k = 0; d.className = 'pal'; d.onclick = null; d.innerHTML = `<div class="champ-p">${ic(I.cherche)}<input id="pq" type="text" placeholder="Un onglet, un mois, une catégorie" aria-label="Chercher" autocomplete="off"></div><ul role="listbox"></ul>`;
  const voir = () => { const q = sa($('#pq').value.trim()); l = base.filter(x => sa(x.n + ' ' + x.s).includes(q)).slice(0, 60); k = Math.min(k, Math.max(0, l.length - 1)); $('ul', d).innerHTML = l.map((x, i) => `<li role="option" aria-selected="${i === k}" data-i="${i}">${x.c ? icCat(x.c.nom, x.c.type) : `<span class="av">${ic(x.i)}</span>`}<b>${ech(x.n)}</b><small>${ech(x.s)}</small></li>`).join('') || '<li class="rien">Rien ne correspond.</li>'; $('[aria-selected=true]', d)?.scrollIntoView({ block: 'nearest' }); };
  const aller = i => { const x = l[i]; if (!x) return; d.close(); x.f(); };
  $('#pq').oninput = () => { k = 0; voir(); }; $('#pq').onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % (l.length || 1); voir(); } if (e.key === 'Enter') { e.preventDefault(); aller(k); } };
  $('ul', d).onclick = e => { const x = e.target.closest('[data-i]'); if (x) aller(+x.dataset.i); }; d.onmousedown = e => { if (e.target === d) d.close(); }; d.showModal(); voir(); $('#pq').focus();
}
/* Mode d'emploi pas à pas */
function ouvrirGuide(k = 0) {
  const d = $('#dlg'), G = guide(TACTILE); d.className = 'guide'; d.onmousedown = e => { if (e.target === d) d.close(); };
  const voir = () => { const g = G[k]; d.innerHTML = `<button class="ib fermer" data-pas="x" aria-label="Fermer le guide">${ic(I.x)}</button><div class="g-perso">${Fun.bourse(g.h)}</div><div class="g-txt" tabindex="-1"><p class="g-n">${k + 1} sur ${G.length}</p><h2>${g.t}</h2>${g.p ? `<p>${g.p}</p>` : ''}${g.types ? `<ul class="g-types">${g.types.map(([t, n, x]) => `<li>${Fun.copain(t, true)}<span><b>${n}</b> ${x}</span></li>`).join('')}</ul>` : ''}<ul class="g-l">${g.l.map(x => `<li>${x}</li>`).join('')}</ul>${g.va && g.va !== onglet ? `<button class="lien" data-pas="va">Voir l'onglet ${ONGLETS.find(o => o[0] === g.va)[1]}</button>` : ''}</div>
    <div class="g-pied"><button class="b s" data-pas="-1" ${k ? '' : 'disabled'}>Précédent</button><span class="g-pts" aria-hidden="true">${G.map((_, i) => `<i class="${i === k ? 'ici' : ''}"></i>`).join('')}</span><button class="b" data-pas="1">${k === G.length - 1 ? "C'est parti !" : 'Suivant'}</button></div>`; $('.g-txt', d).focus({ preventScroll: true }); d.scrollTop = 0; };
  d.onclick = e => { const g = e.target.closest('[data-pas]')?.dataset.pas; if (!g) return; if (g === 'x') return d.close(); if (g === 'va') { d.close(); location.hash = G[k].va; return; } if (k + +g >= G.length) return d.close(); k += +g; voir(); };
  d.onkeydown = e => { if (d.className !== 'guide') return; if (e.key === 'ArrowRight' && k < G.length - 1) { k++; voir(); } if (e.key === 'ArrowLeft' && k) { k--; voir(); } }; d.showModal(); voir();
}
const ACTIONS = {
  saut: b => $('#p-' + b.dataset.v).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
  partager, plusTard: () => { tard = Date.now() + 864e5; rendre(); }, telechargerMaj: () => { location.href = `https://github.com/${DEPOT}/releases/latest/download/Budget-Planner.apk`; }, refuserMaj: () => { try { localStorage.setItem(VUE, maj1); } catch { /* plein */ } maj1 = 0; rendre(); },
  reprendreCopie: () => { let x; try { x = sures(JSON.parse(localStorage.getItem(COPIE))); } catch { return avis('La version précédente est illisible.'); } demander("Revenir à la version d'avant ?", `Elle a été mise de côté le ${quand(copie())}. Ce qui est affiché maintenant prendra sa place, vous pourrez donc revenir en arrière.`, 'Revenir', () => { noter(...new Set([...Object.keys(D.annees), ...Object.keys(x.annees)])); mettreDeCote(D); saisie = brouillon = edite = null; D = x; D.sale = Date.now(); ouvrirAnnee(anneeDuJour()); avantPhoto = photo(); garder(); theme(); location.hash = 'budget'; rendre(); avis('Version précédente reprise'); }); },
  guide: b => ouvrirGuide(+b.dataset.v || 0),
  bourse: b => { dire = (dire + 1) % dires.length; $('.dit').textContent = dires[dire]; b.classList.remove('ouf'); void b.offsetWidth; b.classList.add('ouf'); if (dire === 0 && Fun && !$('.h-dodo')) { const q = b.getBoundingClientRect(); Fun.lancer('R', q.left + q.width / 2, q.top + 20); } },
  palette, nouvelle: () => { const f0 = () => $('tr.edit [data-l=m]')?.focus(); quitterLigne(); if (onglet === 'transactions') { rendre(); f0(); } else { location.hash = 'transactions'; setTimeout(f0, 60); } },
  annee: b => {
    quitterLigne(); neufVue = true; const v = saisie && (saisie.brut || saisie.n || saisie.c) ? { ...saisie, nom: cat(saisie.c)?.nom } : null; ouvrirAnnee(b.dataset.v); saisie = null;
    if (v) { saisie = { ...neuve(), brut: v.brut, m: v.m, faux: v.faux, n: v.n, t: v.t, c: Y.cats.find(c => c.nom === v.nom && CATDE[v.t].includes(c.type))?.id || '' }; comptesPour(saisie); } avantPhoto = photo(); garder(false); rendre();
  }, mois: b => { quitterLigne(); mois = +b.dataset.v; suivre(); neufVue = onglet === 'budget'; rendre(); },
  annuler: () => voyager(passe, futur), refaire: () => voyager(futur, passe), enregistrer, importer, valider, fermerLigne, ouvrirFichier,
  couleur: b => { D.couleur = b.dataset.v; theme(); garder(false); rendre(); },
  plusCompte: () => { Y.comptes.push({ id: nid(), nom: 'Nouveau compte', epargne: false, solde: 0 }); change(); }, plusAffect: () => { Y.epargneDepart.push({ m: 0, c: Y.cats.find(c => c.type === 'E').id, compte: (Y.comptes.find(c => c.epargne) || Y.comptes[0]).id }); change(); },
  plusCat: b => { Y.cats.push({ id: nid(), type: b.dataset.v, nom: 'Nouvelle catégorie', credit: false }); change(); const e = $(`[data-b="cats.${Y.cats.length - 1}.nom"]`); e.focus(); e.select(); },
  plusMemo: b => { const l = Y.memo[b.dataset.v]; l.push({ ok: false, t: '', m: null }); change(); $(`[data-b="memo.${b.dataset.v}.${l.length - 1}.t"]`).focus(); },
  supprimer: b => {
    const { q, v } = b.dataset, faire = () => { change(); avis('Supprimé. ' + ANNULER); };
    if (q === 'op') { Y.ops = Y.ops.filter(o => o.id !== v); return faire(); } if (q === 'affect') { Y.epargneDepart.splice(+v, 1); return faire(); } if (q === 'memo') { const [m, i] = v.split('.'); Y.memo[m].splice(+i, 1); return faire(); }
    const n = Y.ops.filter(o => q === 'cat' ? o.c === v : o.de === v || o.vers === v).length + (Y.epargneDepart.some(e => e.c === v || e.compte === v) ? 1 : 0); if (n) return avis(`Impossible : ${q === 'cat' ? 'cette catégorie' : 'ce compte'} sert encore ${pl(n, 'fois', 'fois')}.`);
    if (q === 'cat') { Y.cats = Y.cats.filter(c => c.id !== v); delete Y.prevu[v]; delete Y.objectifs[v]; delete Y.credits[v]; } else { if (Y.comptes.length < 2) return avis('Gardez au moins un compte.'); Y.comptes = Y.comptes.filter(c => c.id !== v); } faire();
  },
  ligne: b => { const id = b.closest('tr').dataset.id; quitterLigne(); brouillon = saisie; edite = id; saisie = { ...Y.ops.find(o => o.id === edite) }; rendre(); $('tr.edit [data-l=m]').focus(); },
  voirCat: b => { f = { q: '', t: '', c: b.dataset.v, cp: '', etat: '' }; location.hash = 'transactions'; }, sansFiltre: () => { f = { q: '', t: '', c: '', cp: '', etat: '' }; rendre(); }, vides: () => { f.etat = 'vide'; rendre(); },
  recopier: () => { const l = opsDe(mois - 1).filter(o => o.t !== 'X'), p = per(mois); demander(`Recopier ${pl(l.length, 'transaction', 'transactions')} ?`, `Les transactions de ${nomMois(mois - 1).toLowerCase()} sont ajoutées aux mêmes jours de ${nomMois(mois).toLowerCase()}, sans être cochées.`, 'Recopier', () => { for (const o of l) { let d = C.memeJour(o.d, 1); if (d > p.fin) d = p.fin; if (d < p.debut) d = p.debut; Y.ops.push({ ...o, id: nid(), d, ok: false }); } change(); avis('Mois recopié. ' + ANNULER); }); },
  reporter: () => { const ans = Object.keys(D.annees).sort(), a = ans[ans.indexOf(D.annee) - 1]; demander(`Reprendre les soldes de fin ${a} ?`, `Les soldes de départ de ${D.annee} seront remplacés par ceux de ${a}, toutes transactions comprises.`, 'Reprendre', () => { reporter(D.annees[a], Y); change(); avis('Soldes repris. ' + ANNULER); }); },
  nouvelleAnnee: () => { const ans = Object.keys(D.annees).sort(), a = ans.at(-1), n = String(+a + 1), y = JSON.parse(JSON.stringify(D.annees[a])); y.debut = C.memeJour(y.debut, 12); y.ops = []; y.soldesMois = Array(12).fill(null); y.memo.flat().forEach(x => { x.ok = false; }); noter(n); D.annees[n] = y; reporter(D.annees[a], y); saisie = brouillon = null; ouvrirAnnee(n); avantPhoto = photo(); garder(); rendre(); avis(`Année ${n} créée`); },
  oterAnnee: () => { const a = D.annee, n = Y.ops.length; demander(`Supprimer l'année ${a} ?`, `${n ? `${pl(n, 'transaction', 'transactions')}, ses` : 'Ses'} catégories, son prévisionnel et son mémo disparaissent. Les autres années ne changent pas.`, 'Supprimer', () => { noter(a); delete D.annees[a]; saisie = brouillon = null; ouvrirAnnee(Object.keys(D.annees).sort().at(-1)); avantPhoto = photo(); garder(); rendre(); avis(`Année ${a} supprimée. ` + ANNULER); }); },
  csv: () => { const q = s => `"${String(s).replace(/"/g, '""').replace(/^([=+@-])/, "'$1")}"`; window.apresEnregistrement = null; telecharger(`Budget ${D.annee}.csv`, 'text/csv', '\ufeff' + ['Passée;Date;Montant;Type;Catégorie;Depuis;Vers;Description', ...[...Y.ops].sort((a, b) => a.d < b.d ? -1 : 1).map(o => [o.ok ? 'oui' : 'non', jj(o.d), cm(o.m), q(TYPES[o.t]), q(cat(o.c)?.nom || ''), q(nomC(o.de)), q(nomC(o.vers)), q(o.n || '')].join(';'))].join('\r\n')); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && ACTIONS[b.dataset.a]) ACTIONS[b.dataset.a](b); });
let tq;
document.addEventListener('input', e => { const d = e.target.dataset; if (d.fi === 'q') { f.q = e.target.value; clearTimeout(tq); tq = setTimeout(() => { if (onglet === 'transactions') rendre(); }, 160); } else if (d.l) lireLigne(e.target.closest('tr')); });
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.b) { if (ecrire(t)) { change(false); setTimeout(bientot); } } else if (d.fi && d.fi !== 'q') { f[d.fi] = t.value; rendre(); }
  else if (d.a === 'ok') cocherOp(t); else if (d.a === 'zeros') { D.zeros = t.checked; garder(false); rendre(); } else if (d.a === 'style') { D.style = t.value; theme(); garder(false); neufVue = true; rendre(); } else if (d.a === 'theme') { D.theme = t.value; theme(); garder(false); } else if (d.a === 'verrou') APPLI.verrou(t.checked); else if (d.a === 'compteEp') { compteEp = t.value; rendre(); }
  else if (d.l && !dessine) { const o = lireLigne(t.closest('tr')); if (d.l === 'd') o.dTouche = true; if (d.l === 't') { if (!CATDE[o.t].includes(cat(o.c)?.type)) o.c = ''; comptesPour(o); } else if (d.l === 'c' && 'EX'.includes(o.t)) comptesPour(o); if ('tc'.includes(d.l)) rendre(); }
});
document.addEventListener('keydown', e => {
  const t = e.target, d = t.dataset || {}, ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('#dlg').open) palette(); return; }
  if (autre) return;
  if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); return enregistrer(); }
  if (ctrl && !d.l && !(d.b && t.value !== t.defaultValue) && d.fi !== 'q') { if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); return voyager(passe, futur); } if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) { e.preventDefault(); return voyager(futur, passe); } }
  if (d.l && e.key === 'Enter' && t.tagName !== 'BUTTON') { e.preventDefault(); return valider(); } if (d.l && e.key === 'Escape' && edite) return fermerLigne();
  if (d.g && e.key === 'Enter') {
    e.preventDefault(); const [id, m] = d.g.split('.'); if (!ecrire(t)) return;
    if (ctrl) { for (let i = +m; i < 12; i++) if (id === 's') Y.soldesMois[i] = Y.soldesMois[m]; else Y.prevu[id][i] = Y.prevu[id][m]; avis('Recopié jusqu\'à la fin de l\'année'); }
    t.defaultValue = t.value; const col = $$(`[data-g$=".${m}"]`), k = col[col.indexOf(t) + (ctrl ? 0 : e.shiftKey ? -1 : 1)]?.dataset.g || d.g; change(); const n = $(`[data-g="${k}"]`); n.focus(); n.select();
  } else if (d.b && e.key === 'Enter') t.blur(); else if (d.b && e.key === 'Escape') { t.value = t.defaultValue; t.blur(); }
});
document.addEventListener('focusin', e => { if (e.target.dataset?.g) e.target.select(); });
function route() { const h = location.hash.slice(1); onglet = ONGLETS.some(o => o[0] === h) ? h : 'budget'; if (mois === 12 && (onglet === 'memo' || onglet === 'previsionnel')) mois = 0; quitterLigne(); suivre(); neufVue = true; rendre(); scrollTo(0, 0); }
addEventListener('hashchange', route); let mr; addEventListener('resize', () => { clearTimeout(mr); mr = setTimeout(() => { graphes.forEach(g => g.resize()); pastille(); }, 120); });
if (!D.annees[D.annee]) D.annee = Object.keys(D.annees)[0]; ouvrirAnnee(anneeDuJour()); avantPhoto = photo(); theme(); route(); if (autre) choisirVersion();
window.apresVerrou = (on, m) => { if (m) avis(m); if (onglet === 'parametres') rendre(); };
/* Application Android : bouton retour et mises à jour */
window.retourAndroid = () => { const d = $('#dlg'); if (d.open) { if (!autre) d.close(); return true; } if (edite) { quitterLigne(); rendre(); return true; } if (onglet !== 'budget') { location.hash = 'budget'; return true; } return false; };
async function version(manuel) {
  if (!window.APP_VERSION) return;
  try { const r = await (await fetch(`https://api.github.com/repos/${DEPOT}/releases/latest`)).json(), v = +(/version 1\.(\d+)/.exec(r.name) || [])[1]; if (v > window.APP_VERSION) { if (manuel) return demander(`Version 1.${v} disponible`, "Installez-la par-dessus celle-ci : vos données restent dans l'appli.", 'Télécharger', ACTIONS.telechargerMaj); let non = 0; try { non = +localStorage.getItem(VUE) || 0; } catch { /* rien */ } if (v > non) { maj1 = v; if (onglet === 'budget' && !$('#dlg').open) bientot(); } } else if (manuel) avis('Vous avez la dernière version.'); }
  catch { if (manuel) avis('Vérification impossible sans connexion.'); }
}
ACTIONS.version = () => version(true); version(); window.fichierRecu();
if (!APPLI && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
