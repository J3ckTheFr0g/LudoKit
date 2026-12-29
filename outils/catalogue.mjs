// Construit app/catalogue.json à partir de Wikidata (CC0), pour l'aide à la saisie du nom d'un jeu.
// À relancer de temps en temps : node outils/catalogue.mjs
import { writeFileSync } from 'node:fs';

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
  const l = await sparql(`SELECT ?j ?fr ?en ?mul ?min ?max ?date ?liens WHERE { VALUES ?j { ${valeurs} }
    OPTIONAL { ?j rdfs:label ?fr FILTER(LANG(?fr) = "fr") } OPTIONAL { ?j rdfs:label ?en FILTER(LANG(?en) = "en") }
    OPTIONAL { ?j rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
    OPTIONAL { ?j wdt:P1872 ?min } OPTIONAL { ?j wdt:P1873 ?max } OPTIONAL { ?j wdt:P577 ?date } OPTIONAL { ?j wikibase:sitelinks ?liens } }`);
  for (const x of l) {
    const q = id(x.j), j = jeux.get(q) ?? { liens: 0 };
    j.fr ??= x.fr?.value ?? x.mul?.value; j.en ??= x.en?.value ?? x.mul?.value;
    if (x.min) j.min = Math.min(j.min ?? 99, Number(x.min.value));
    if (x.max) j.max = Math.max(j.max ?? 0, Number(x.max.value));
    const an = Number(x.date?.value.slice(0, 4));
    if (an) j.an = Math.min(j.an ?? 9999, an);
    j.liens = Math.max(j.liens, Number(x.liens?.value ?? 0));
    jeux.set(q, j);
  }
  process.stdout.write('.');
}

// Une ligne par jeu, les plus connus d'abord : [nom fr, nom en (0 si identique), min, max, année]
const lignes = [...jeux.values()].filter(j => j.fr || j.en).sort((a, b) => b.liens - a.liens)
  .map(j => { const fr = j.fr ?? j.en, en = j.en ?? j.fr; return [fr, en === fr ? 0 : en, j.min ?? 0, j.max ?? 0, j.an ?? 0]; });
if (lignes.length < 3000) throw new Error(`Catalogue incomplet : ${lignes.length} jeux`);
writeFileSync(new URL('../app/catalogue.json', import.meta.url), '[\n' + lignes.map(l => JSON.stringify(l)).join(',\n') + '\n]\n');
console.log(`\n${lignes.length} jeux, ${lignes.filter(l => l[2] || l[3]).length} avec le nombre de joueurs`);
