// Construit app/catalogue.json à partir de Wikidata (CC0)
// et des encadrés de Wikipédia en français, anglais et allemand (CC BY-SA, faits seuls), pour l'aide à la saisie du nom d'un jeu.
// À relancer de temps en temps : node outils/catalogue.mjs
import { writeFileSync } from 'node:fs';
import { lireInfobox, marques, accorder } from '../app/infobox.js';

const attendre = s => new Promise(r => setTimeout(r, s * 1000));
async function sparql(requete) {
  for (let essai = 1; ; essai++) {
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', body: new URLSearchParams({ format: 'json', query: requete }), headers: { 'User-Agent': 'client-generique/1.0', Accept: 'application/sparql-results+json' } });
    if (r.ok) try { return (await r.json()).results.bindings; } catch { /* réponse coupée : nouvel essai */ }
    if (essai === 4) throw new Error(`Wikidata : ${r.status}`);
    await attendre(Number(r.headers.get('retry-after')) || 20 * essai);
  }
}
const id = x => x.value.split('/').pop();

// Les jeux : ceux qui ont une référence BoardGameGeek, et les jeux de société, de cartes ou de dés
const ids = new Set();
for (const motif of ['?j wdt:P2339 []', '?j wdt:P31 wd:Q131436', '?j wdt:P31 wd:Q142714', '?j wdt:P31 wd:Q532716', '?j wdt:P31 wd:Q1272194', '?j wdt:P31 wd:Q788553']) {
  const l = await sparql(`SELECT ?j WHERE { ${motif} }`);
  l.forEach(x => ids.add(id(x.j)));
  console.log(motif, l.length);
}

const jeux = new Map();
const liste = [...ids].filter(x => /^Q\d+$/.test(x));
for (let i = 0; i < liste.length; i += 400) {
  const valeurs = liste.slice(i, i + 400).map(x => 'wd:' + x).join(' ');
  const l = await sparql(`SELECT ?j ?fr ?en ?mul ?min ?max ?date ?liens ?age ?duree ?unite WHERE { VALUES ?j { ${valeurs} }
    OPTIONAL { ?j rdfs:label ?fr FILTER(LANG(?fr) = "fr") } OPTIONAL { ?j rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { ?j rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
    OPTIONAL { ?j wdt:P1872 ?min } OPTIONAL { ?j wdt:P1873 ?max } OPTIONAL { ?j wdt:P577 ?date } OPTIONAL { ?j wikibase:sitelinks ?liens }
    OPTIONAL { ?j wdt:P2899 ?age } OPTIONAL { ?j p:P2047/psv:P2047 [ wikibase:quantityAmount ?duree; wikibase:quantityUnit ?unite ] } }`);
  for (const x of l) {
    const q = id(x.j), j = jeux.get(q) ?? { liens: 0 };
    j.fr ??= x.fr?.value ?? x.mul?.value; j.en ??= x.en?.value ?? x.mul?.value;
    if (x.min) j.min = Math.min(j.min ?? 99, Number(x.min.value));
    if (x.max) j.max = Math.max(j.max ?? 0, Number(x.max.value));
    const an = Number(x.date?.value.slice(0, 4));
    if (an) j.an = Math.min(j.an ?? 9999, an);
    if (x.age) j.age = Number(x.age.value);
    // Durées en minutes (Q7727) ou en heures (Q25235)
    if (x.duree && ['Q7727', 'Q25235'].includes(id(x.unite))) j.duree = Math.round(Number(x.duree.value) * (id(x.unite) === 'Q25235' ? 60 : 1));
    j.liens = Math.max(j.liens, Number(x.liens?.value ?? 0));
    jeux.set(q, j);
  }
  process.stdout.write('.');
}

// Les pages Wikipédia, par paquets de cinquante
async function wikipedia(langue, parametres) {
  for (let essai = 1; ; essai++) {
    const r = await fetch(`https://${langue}.wikipedia.org/w/api.php`, { method: 'POST', headers: { 'User-Agent': 'client-generique/1.0' }, body: new URLSearchParams(parametres) });
    if (r.ok) try { return await r.json(); } catch { /* « trop de requêtes » en texte : nouvel essai */ }
    if (essai === 6) throw new Error(`Wikipédia ${langue} : ${r.status}`);
    await attendre(Number(r.headers.get('retry-after')) || 15 * essai);
  }
}
for (const langue of ['fr', 'en', 'de']) {
  const titres = new Map();
  const tous = [...jeux.keys()];
  for (let i = 0; i < tous.length; i += 500) {
    const l = await sparql(`SELECT ?j ?titre WHERE { VALUES ?j { ${tous.slice(i, i + 500).map(x => 'wd:' + x).join(' ')} } ?a schema:about ?j; schema:isPartOf <https://${langue}.wikipedia.org/>; schema:name ?titre }`);
    l.forEach(x => titres.set(x.titre.value, id(x.j)));
  }
  const noms = [...titres.keys()];
  console.log(`\nWikipédia ${langue} : ${noms.length} pages`);
  for (let i = 0; i < noms.length; i += 50) {
    const base = { action: 'query', format: 'json', formatversion: '2', maxlag: '5', prop: 'revisions|categories', rvprop: 'content', rvslots: 'main', rvsection: '0', cllimit: 'max', titles: noms.slice(i, i + 50).join('|') };
    const pages = new Map();
    // La réponse peut être découpée : on suit la suite proposée
    for (let suite = {}; suite;) {
      const rep = await wikipedia(langue, { ...base, ...suite });
      for (const p of rep.query?.pages ?? []) {
        const c = pages.get(p.title) ?? { texte: '', categories: [] };
        c.texte ||= p.revisions?.[0].slots.main.content ?? '';
        c.categories.push(...(p.categories ?? []).map(x => x.title));
        pages.set(p.title, c);
      }
      suite = rep.continue;
    }
    for (const [titre, p] of pages) {
      const j = jeux.get(titres.get(titre));
      if (!j) continue;
      (j.wiki ??= []).push(lireInfobox(p.texte));
      j.marques = (j.marques ?? 0) | marques(p.categories);
    }
    process.stdout.write('.');
    await attendre(1);
  }
}
for (const j of jeux.values()) for (const cle of ['min', 'max', 'duree', 'age']) j[cle] = accorder([j[cle], ...(j.wiki ?? []).map(f => f[cle])]);

// Une ligne par jeu, les plus connus d'abord : [nom fr, nom en (0 si identique), min, max, année, durée en minutes, âge, marques]
const lignes = [...jeux.values()].filter(j => j.fr || j.en).sort((a, b) => b.liens - a.liens)
  .map(j => { const fr = j.fr ?? j.en, en = j.en ?? j.fr; return [fr, en === fr ? 0 : en, j.min ?? 0, j.max >= (j.min ?? 0) ? j.max : 0, j.an ?? 0, j.duree ?? 0, j.age ?? 0, j.marques ?? 0]; });
if (lignes.length < 3000) throw new Error(`Catalogue incomplet : ${lignes.length} jeux`);
writeFileSync(new URL('../app/catalogue.json', import.meta.url), '[\n' + lignes.map(l => JSON.stringify(l)).join(',\n') + '\n]\n');
console.log(`\n${lignes.length} jeux, ${lignes.filter(l => l[2] || l[3]).length} avec le nombre de joueurs, ${lignes.filter(l => l[5]).length} avec la durée, ${lignes.filter(l => l[6]).length} avec l’âge, ${lignes.filter(l => l[7] & 1).length} coopératifs`);
