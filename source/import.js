/* Lecture d'un export .xlsx de « The Budget Planner », entièrement sur l'appareil : le fichier n'est envoyé nulle part. */
const ImportPlanner = (() => {
  async function decompresser(octets) {
    const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(flux).arrayBuffer());
  }
  /* Petit lecteur de zip : on ne décompresse que les feuilles utiles. */
  function ouvrirZip(tampon) {
    const v = new DataView(tampon), u = new Uint8Array(tampon), entrees = {};
    let f = tampon.byteLength - 22;
    while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
    if (f < 0) throw new Error("Ce fichier n'est pas un classeur .xlsx.");
    let p = v.getUint32(f + 16, true);
    for (let i = v.getUint16(f + 10, true); i > 0; i--) {
      const nl = v.getUint16(p + 28, true);
      entrees[new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl))] = { methode: v.getUint16(p + 10, true), taille: v.getUint32(p + 20, true), pos: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return async nom => {
      const e = entrees[nom]; if (!e) return '';
      const d = e.pos + 30 + v.getUint16(e.pos + 26, true) + v.getUint16(e.pos + 28, true);
      const brut = u.subarray(d, d + e.taille);
      return new TextDecoder().decode(e.methode === 8 ? await decompresser(brut) : brut);
    };
  }
  const entites = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, c) => c[0] === '#' ? String.fromCodePoint(c[1].toLowerCase() === 'x' ? parseInt(c.slice(2), 16) : +c.slice(1)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[c] ?? m);
  const textes = x => entites([...x.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map(m => m[1]).join(''));

  /* Renvoie { numéroDeLigne: { B: valeur, C: valeur… } } pour les colonnes demandées. */
  function feuille(xml, chaines, colonnes) {
    const lignes = {}, veut = new Set(colonnes);
    for (const l of xml.matchAll(/<row [^>]*?r="(\d+)"[^>]*?>([\s\S]*?)<\/row>/g)) {
      const o = {}; let plein = false;
      for (const c of l[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if (!veut.has(c[1]) || !c[3]) continue;
        const v = /<v>([^<]*)<\/v>/.exec(c[3])?.[1], t = /t="(\w+)"/.exec(c[2])?.[1];
        const val = t === 's' ? chaines[+v] : t === 'inlineStr' ? textes(c[3]) : t === 'str' ? entites(v || '') : t === 'b' ? v === '1' : t === 'e' || v === undefined ? '' : Number(v);
        if (val !== '' && val !== undefined) { o[c[1]] = val; plein = true; }
      }
      if (plein) lignes[l[1]] = o;
    }
    return lignes;
  }
  const jourExcel = n => { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5); return d.toISOString().slice(0, 10); };
  const cents = n => typeof n === 'number' ? Math.round(n * 100) : 0;
  const texte = v => typeof v === 'string' ? v.trim() : v === undefined || typeof v === 'boolean' ? '' : String(v);
  const nu = s => texte(s).normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();

  async function lire(tampon) {
    const z = ouvrirZip(tampon);
    const classeur = await z('xl/workbook.xml'), liens = await z('xl/_rels/workbook.xml.rels');
    const cibles = {};
    for (const m of liens.matchAll(/<Relationship [^>]*>/g)) cibles[/ Id="([^"]+)"/.exec(m[0])[1]] = / Target="([^"]+)"/.exec(m[0])[1].replace(/^\/?(xl\/)?/, 'xl/');
    const feuilles = {};
    for (const m of classeur.matchAll(/<sheet [^>]*>/g)) feuilles[nu(entites(/ name="([^"]*)"/.exec(m[0])[1]))] = cibles[/ r:id="([^"]+)"/.exec(m[0])[1]];
    const chemins = ['PARAMETRES', 'PREVISIONNEL', 'TRANSACTIONS', 'EPARGNES', 'MEMO', 'CREDITSDETTES'].map(n => feuilles[n]);
    if (chemins.slice(0, 3).some(x => !x)) throw new Error('Les onglets « Paramètres », « Prévisionnel » et « Transactions » sont introuvables : ce n\'est pas un export du Budget Planner.');
    const chaines = [...(await z('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textes(m[1]));
    const [par, prev, trans, epar, mem, cred] = await Promise.all(chemins.map(async (c, i) => c ? feuille(await z(c), chaines, ['BDEGHIJLNOQRS', 'BDEFGHIJKLMNO', 'BCDEFGHI', 'BD', 'CDFJKMQRT', 'BCDEFHK'][i]) : {}));

    if (typeof par[3]?.I !== 'number') throw new Error('La date de départ est vide dans l\'onglet « Paramètres ».');
    const debut = jourExcel(par[3].I);
    const r = { debut, jour: Math.min(28, +debut.slice(8)), avant: par[4]?.G === true, comptes: [], cats: [], ops: [], prevu: [], objectifs: [], epargne: [], sansMontant: 0, illisibles: 0 };
    for (let i = 10; i <= 60; i++) {
      const l = par[i]; if (!l) continue;
      for (const [col, type] of [['B', 'R'], ['E', 'F'], ['G', 'D'], ['J', 'E']]) if (texte(l[col])) r.cats.push({ type, nom: texte(l[col]), credit: type === 'F' && l.D === true });
      if (texte(l.N)) r.comptes.push({ nom: texte(l.N), epargne: l.L === true, solde: cents(l.O) });
      if (typeof l.Q === 'number' && texte(l.R)) r.epargne.push({ m: cents(l.Q), cat: texte(l.R), compte: texte(l.S) });
    }
    let type = null;
    for (const n of Object.keys(prev).map(Number).sort((a, b) => a - b)) {
      const l = prev[n], titre = nu(l.D);
      if (/PREVISIONNEL/.test(titre) && n > 4) { type = { R: 'R', F: 'F', D: 'D', E: 'E' }[titre[0]] || null; continue; }
      if (!type || !r.cats.some(c => c.type === type && c.nom === texte(l.B))) continue; // ignore les lignes de total
      [...'DEFGHIJKLMNO'].forEach((c, mois) => { if (typeof l[c] === 'number' && l[c]) r.prevu.push({ type, nom: texte(l.B), mois, m: cents(l[c]) }); });
    }
    const TYPES = { REVENUS: 'R', FACTURES: 'F', DEPENSES: 'D', REMBOURSEMENT: 'B', EPARGNES: 'E', REPRISEDEPARGNE: 'X' };
    for (const n of Object.keys(trans).map(Number).sort((a, b) => a - b)) {
      const l = trans[n]; if (n < 5 || !texte(l.E)) continue;
      const t = TYPES[nu(l.E)] || (/^TRANSFERT/.test(nu(l.E)) ? 'T' : null);
      if (typeof l.D !== 'number') r.sansMontant++;
      if (!t || typeof l.C !== 'number') { r.illisibles++; continue; }
      r.ops.push({ d: jourExcel(l.C), m: typeof l.D === 'number' ? cents(l.D) : null, t, cat: texte(l.F), de: texte(l.G), vers: texte(l.H), n: texte(l.I), ok: l.B === true });
    }
    for (let i = 12; i <= 60; i++) if (epar[i] && texte(epar[i].B) && typeof epar[i].D === 'number') r.objectifs.push({ nom: texte(epar[i].B), m: cents(epar[i].D) });
    r.soldesMois = [...'DEFGHIJKLMNO'].map(c => typeof prev[5]?.[c] === 'number' ? cents(prev[5][c]) : null);
    r.memo = Array.from({ length: 12 }, (_, m) => { const l0 = 11 + 17 * Math.floor(m / 3), [a, b, c] = ['CDF', 'JKM', 'QRT'][m % 3], x = []; for (let i = l0; i < l0 + 11; i++) if (texte(mem[i]?.[b])) x.push({ ok: mem[i][a] === true, t: texte(mem[i][b]), m: mem[i][c] && typeof mem[i][c] === 'number' ? cents(mem[i][c]) : null }); return x; });
    r.credits = Object.values(cred).filter(l => r.cats.some(c => c.credit && c.nom === texte(l.B))).map(l => ({ nom: texte(l.B), capital: cents(l.C), interets: cents(l.D), duree: +l.E || 0, taux: +l.F || 0, mens: cents(l.H), deja: cents(l.K) }));
    return r;
  }

  /* Un classeur devient une année complète, indépendante des autres comme dans le planner. */
  function annee(f, id) {
    const cle = s => s.toLocaleLowerCase('fr'), y = { debut: f.debut, avant: f.avant, cats: f.cats.map(c => ({ id: id(), ...c })), comptes: f.comptes.map(c => ({ id: id(), ...c })), epargneDepart: [], memo: f.memo, prevu: {}, soldesMois: f.soldesMois.map((s, i) => i && !s ? null : s), ops: [], objectifs: {}, credits: {} };
    const cat = (types, nom) => { if (!nom) return ''; let c = y.cats.find(x => types.includes(x.type) && cle(x.nom) === cle(nom)); if (!c) y.cats.push(c = { id: id(), type: types[0], nom, credit: false }); return c.id; };
    const compte = nom => { if (!nom || cle(nom) === 'externe') return ''; let c = y.comptes.find(x => cle(x.nom) === cle(nom)); if (!c) y.comptes.push(c = { id: id(), nom, epargne: false, solde: 0 }); return c.id; };
    y.epargneDepart = f.epargne.map(e => ({ m: e.m, c: cat('E', e.cat), compte: compte(e.compte) }));
    for (const p of f.prevu) (y.prevu[cat(p.type, p.nom)] ||= Array(12).fill(0))[p.mois] = p.m;
    for (const o of f.objectifs) y.objectifs[cat('E', o.nom)] = o.m;
    for (const c of f.credits) { const { nom, ...reste } = c; y.credits[cat('F', nom)] = reste; }
    const T = { R: 'R', F: 'F', D: 'D', B: 'DF', E: 'E', X: 'E' };
    for (const o of f.ops) y.ops.push({ id: id(), ok: o.ok, d: o.d, m: o.m, t: o.t, c: o.t === 'T' ? '' : cat(T[o.t], o.cat), de: compte(o.de), vers: compte(o.vers), n: o.n });
    return y;
  }

  return { lire, annee };
})();
if (typeof module !== 'undefined') module.exports = ImportPlanner;
