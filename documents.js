// La règle en PDF ajoutée par le joueur : gardée sur l'appareil, dans la base du navigateur, jamais envoyée
import { reduire } from './recherche.js';

const BASE = 'ludokit-documents', TABLE = 'regles';
export const TAILLE_MAX = 40 * 1024 * 1024;

function operation(mode, action) {
  return new Promise((ok, non) => {
    const demande = indexedDB.open(BASE, 1);
    demande.onupgradeneeded = () => demande.result.createObjectStore(TABLE);
    demande.onerror = () => non(demande.error);
    demande.onsuccess = () => {
      const base = demande.result, lot = base.transaction(TABLE, mode), requete = action(lot.objectStore(TABLE));
      lot.oncomplete = () => { base.close(); ok(requete.result); };
      lot.onabort = lot.onerror = () => { base.close(); non(lot.error); };
    };
  });
}

export const lireDocument = id => operation('readonly', t => t.get(id)).catch(() => undefined);
export const oublierDocument = id => operation('readwrite', t => t.delete(id)).catch(() => {});

export async function garderDocument(id, fichier) {
  if (fichier.size > TAILLE_MAX) throw new Error('lourd');
  // Un PDF commence toujours par ces quatre caractères
  if (await fichier.slice(0, 4).text() !== '%PDF') throw new Error('format');
  // Le navigateur est prié de ne pas effacer ces fichiers quand la place manque
  navigator.storage?.persist?.().catch(() => {});
  await operation('readwrite', t => t.put({ nom: fichier.name, contenu: new Blob([fichier], { type: 'application/pdf' }) }, id));
}

// Quelques noms courants que les sites rangent autrement
const AUTREMENT = { catan: 'catan-le-jeu-de-base', yam: 'yams', yahtzee: 'yams', 'mille-bornes': '1000-bornes' };

// Où trouver la règle : les PDF (1jour-1jeu, undecent), puis les pages écrites ; à défaut, la liste des règles
export function liensRegle(table, noms) {
  const cles = noms.map(n => reduire(n).replaceAll(' ', '-').replace(/^(le|la|les)-/, '')).flatMap(c => AUTREMENT[c] ? [c, AUTREMENT[c]] : [c]);
  const trouve = source => cles.find(c => Object.hasOwn(table[source] ?? {}, c));
  const page = trouve('pages'), pdf = trouve('pdf'), rdj = trouve('rdj'), rdjf = trouve('rdjf');
  const liens = [];
  if (page) liens.push({ cle: 'regleSurSite', url: `https://www.1jour-1jeu.com/${table.pages[page]}-${page}` });
  if (pdf) liens.push({ cle: 'regleUndecent', url: `https://undecent.fr/n0c-storage/rules/${table.pdf[pdf]}/${pdf}.pdf` });
  if (rdj) liens.push({ cle: 'regleRdj', url: `https://www.regles-de-jeux.com/${table.rdj[rdj]}/` });
  if (rdjf) liens.push({ cle: 'regleRdjf', url: `https://www.regledujeu.fr/${table.rdjf[rdjf]}/` });
  return liens.length ? liens : [{ cle: 'reglesDuSite', url: 'https://www.1jour-1jeu.com/regles' }, { cle: 'banqueUndecent', url: 'https://undecent.fr/banque-rules/' }];
}
