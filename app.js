// Écran de partie : accessoires et grille de score tirés des fiches
import { calculs, classer, lancer } from './calcul.js';
import { fiches } from './fiches.js';
import { langues } from './langues.js';

const CLE = 'ludokit-v1', ANCIENNE_CLE = 'table-de-jeu-v1';
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const $ = id => document.getElementById(id);
const el = (balise, props = {}, ...enfants) => {
  const n = Object.assign(document.createElement(balise), props);
  n.append(...enfants);
  return n;
};
const neuf = () => ({ langue: navigator.language?.startsWith('fr') ? 'fr' : 'en', jeu: 'yam', joueurs: [], scores: { yam: {}, 'color-words': {} }, grilleCW: 'A',
  des: { valeurs: [1, 1, 1, 1, 1], gardes: [false, false, false, false, false], lancers: 0 } });

let etat = neuf();

// Texte de l'écran dans la langue choisie ; {cle} est remplacé par la valeur fournie
const t = (cle, valeurs = {}) => langues[etat.langue][cle].replace(/\{(\w+)\}/g, (_, k) => valeurs[k]);
// Libellé bilingue d'une fiche
const lib = x => x[etat.langue];
let minuterie = null, finSablier = 0, restant = null, son = null;

const enregistrer = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible */ } };

const fiche = () => fiches[etat.jeu];
const accessoire = type => fiche().accessoires.find(a => a.type === type);

// Catégories affichées : la grille A ou B de Color Words en masque une
const categories = () => fiche().score.categories.filter(c =>
  !(etat.jeu === 'color-words' && c.id === (etat.grilleCW === 'A' ? 'etoiles' : 'cases')));

// Une case vide compte pour zéro dans le total provisoire
function saisiesPourCalcul() {
  const vides = Object.fromEntries(fiche().score.categories.filter(c => c.calcul !== 'bonus_seuil').map(c => [c.id, 0]));
  return Object.fromEntries(etat.joueurs.map((j, i) => {
    const s = { ...vides, ...etat.scores[etat.jeu][j] };
    if (etat.jeu === 'color-words') s[etat.grilleCW === 'A' ? 'etoiles' : 'cases'] = 0;
    return [String(i), s];
  }));
}

function majTotaux() {
  if (!etat.joueurs.length) { $('resultat').textContent = t('commencer'); return; }
  const saisies = saisiesPourCalcul();
  const lignes = classer(fiche(), saisies);
  for (const l of lignes) {
    $(`total-${l.joueur}`).textContent = l.total;
    for (const c of categories().filter(c => c.calcul === 'bonus_seuil'))
      $(`${c.id}-${l.joueur}`).textContent = calculs.bonus_seuil(c, saisies[l.joueur]);
  }
  // Les cases à cocher et les étoiles sont facultatives pour considérer la grille complète
  const obligatoires = categories().filter(c => c.calcul === 'points');
  const complete = etat.joueurs.every(j => obligatoires.every(c => Number.isInteger(etat.scores[etat.jeu][j]?.[c.id])));
  const gagnants = lignes.filter(l => l.gagnant).map(l => etat.joueurs[l.joueur]);
  $('resultat').textContent = !complete ? t('provisoire')
    : etat.joueurs.length === 1 ? t('scoreFinal', { n: lignes[0].total })
    : gagnants.length > 1 ? t('egalite', { noms: gagnants.join(', ') }) : t('victoire', { nom: gagnants[0] });
}

function noter(joueur, id, valeur) {
  const s = (etat.scores[etat.jeu][joueur] ??= {});
  if (valeur === null) delete s[id]; else s[id] = valeur;
  // Au Yam, inscrire une case termine le tour
  if (etat.jeu === 'yam' && valeur !== null) { razDes(); dessinerAccessoires(); }
  enregistrer(); majTotaux();
}

function caseSaisie(c, joueur) {
  const v = etat.scores[etat.jeu][joueur]?.[c.id];
  const etiquette = `${lib(c.libelle)}, ${joueur}`;
  if (c.valeurs) {
    const s = el('select', { ariaLabel: etiquette }, el('option', { value: '' }, '–'), ...c.valeurs.map(x => el('option', { value: x }, String(x))));
    s.value = v ?? '';
    s.addEventListener('change', () => noter(joueur, c.id, s.value === '' ? null : Number(s.value)));
    return s;
  }
  if (c.id === 'cases') {
    const b = el('input', { type: 'checkbox', checked: v === 1, ariaLabel: etiquette });
    b.addEventListener('change', () => noter(joueur, c.id, b.checked ? 1 : 0));
    return b;
  }
  const n = el('input', { type: 'number', min: 0, max: 99, step: 1, inputMode: 'numeric', value: v ?? '', ariaLabel: etiquette });
  n.addEventListener('input', () => {
    const x = Number(n.value);
    const valide = n.value !== '' && Number.isInteger(x) && x >= 0 && x <= 99;
    n.setAttribute('aria-invalid', String(n.value !== '' && !valide));
    noter(joueur, c.id, valide ? x : null);
  });
  return n;
}

function dessinerGrille() {
  const table = $('grille');
  table.replaceChildren();
  if (etat.joueurs.length) {
    table.append(el('tr', {}, el('th'), ...etat.joueurs.map(j => el('th', {}, j))));
    for (const c of categories())
      table.append(el('tr', {}, el('th', {}, lib(c.libelle)), ...etat.joueurs.map((j, i) =>
        el('td', {}, c.calcul === 'bonus_seuil' ? el('span', { id: `${c.id}-${i}` }) : caseSaisie(c, j)))));
    table.append(el('tr', { className: 'total' }, el('th', {}, t('total')), ...etat.joueurs.map((_, i) => el('td', { id: `total-${i}` }))));
  }
  const options = $('options');
  options.replaceChildren();
  if (etat.jeu === 'color-words') {
    options.className = 'rangee';
    for (const g of ['A', 'B']) {
      const b = el('button', { type: 'button', ariaPressed: String(etat.grilleCW === g) }, t('grille', { g }));
      b.addEventListener('click', () => { etat.grilleCW = g; enregistrer(); dessinerGrille(); });
      options.append(b);
    }
  }
  majTotaux();
}

function razDes() { etat.des.gardes.fill(false); etat.des.lancers = 0; }

function dessinerDes(zone, acc) {
  const d = etat.des;
  const des = d.valeurs.map((v, i) => {
    const b = el('button', { type: 'button', className: 'de', ariaPressed: String(d.gardes[i]), disabled: !d.lancers,
      ariaLabel: t('de', { n: i + 1, v }) + (d.gardes[i] ? t('garde') : '') }, d.lancers ? FACES[v - 1] : '?');
    b.addEventListener('click', () => { d.gardes[i] = !d.gardes[i]; enregistrer(); dessinerAccessoires(); });
    return b;
  });
  const jet = el('button', { type: 'button', className: 'principal', disabled: d.lancers >= 3 },
    d.lancers >= 3 ? t('plusDeLancer') : t('lancer', { n: d.lancers + 1 }));
  jet.addEventListener('click', jeter);
  const suite = el('button', { type: 'button' }, t('tourSuivant'));
  suite.addEventListener('click', () => { razDes(); enregistrer(); dessinerAccessoires(); });
  zone.append(el('h2', {}, t('des')), el('div', { className: 'des' }, ...des), el('div', { className: 'rangee' }, jet, suite),
    el('p', {}, t('aideDes')));
  if (window.DeviceMotionEvent) {
    const b = el('button', { type: 'button', ariaPressed: String(secousse === 'active') },
      t(secousse === 'active' ? 'secousseActive' : 'secouer'));
    b.addEventListener('click', basculerSecousse);
    zone.append(b);
    if (secousse === 'indisponible') zone.append(el('p', { role: 'status' }, t('sansMouvement')));
  }
}

// Un lancer, déclenché par le bouton ou par une secousse
function jeter() {
  const d = etat.des, acc = accessoire('de');
  if (!acc || d.lancers >= 3) return;
  const tirage = lancer(acc);
  d.valeurs = d.valeurs.map((v, i) => d.gardes[i] ? v : tirage[i]);
  d.lancers++; enregistrer(); dessinerAccessoires();
}

let secousse = 'inactive', precedent = null, chocs = [], dernierJet = 0, recu = false;

// Deux variations brusques rapprochées font une secousse ; une pause évite les lancers en rafale
function mouvement(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  recu = true;
  const p = precedent;
  precedent = { x: a.x, y: a.y, z: a.z };
  if (!p || Math.abs(a.x - p.x) + Math.abs(a.y - p.y) + Math.abs(a.z - p.z) < 22) return;
  const t = Date.now();
  chocs = [...chocs.filter(x => t - x < 500), t];
  if (chocs.length < 2 || t - dernierJet < 1200) return;
  chocs = []; dernierJet = t;
  jeter();
}

function couperSecousse(motif) {
  removeEventListener('devicemotion', mouvement);
  secousse = motif; precedent = null; chocs = [];
  dessinerAccessoires();
}

async function basculerSecousse() {
  if (secousse === 'active') return couperSecousse('inactive');
  try {
    // Dans une page Claude, l'autorisation passe d'abord par l'hôte, qui peut recharger la page
    if (window.claude?.use) await (await window.claude.use('permissions'))?.request(['motion']);
    // iOS demande en plus son propre accord
    if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw new Error('refusé');
  } catch { return couperSecousse('indisponible'); }
  recu = false; secousse = 'active';
  addEventListener('devicemotion', mouvement);
  dessinerAccessoires();
  // Sans aucune mesure au bout d'une seconde et demie, le capteur est absent ou bloqué
  setTimeout(() => { if (secousse === 'active' && !recu) couperSecousse('indisponible'); }, 1500);
}

function biper() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* vibration refusée */ }
  if (!son) return;
  const o = son.createOscillator();
  o.frequency.value = 880; o.connect(son.destination); o.start(); o.stop(son.currentTime + .6);
}

function arreter() { clearInterval(minuterie); minuterie = null; }

function dessinerSablier(zone, acc) {
  const total = acc.secondes * 1000;
  restant ??= total;
  const temps = el('div', { className: 'temps', role: 'timer' });
  const barre = el('progress', { max: total });
  const marche = el('button', { type: 'button', className: 'principal' });
  const raz = el('button', { type: 'button' }, t('retourner'));
  const afficher = () => {
    const s = Math.ceil(restant / 1000);
    temps.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    temps.classList.toggle('fini', restant === 0);
    barre.value = restant;
    marche.textContent = t(minuterie ? 'pause' : 'demarrer');
    marche.disabled = restant === 0;
  };
  // Le temps se mesure sur l'horloge : il reste juste si l'écran passe en arrière-plan
  const battre = () => {
    restant = Math.max(0, finSablier - Date.now());
    if (!restant) { arreter(); biper(); }
    afficher();
  };
  const demarrer = () => { finSablier = Date.now() + restant; minuterie = setInterval(battre, 200); };
  marche.addEventListener('click', () => {
    if (minuterie) { restant = Math.max(0, finSablier - Date.now()); arreter(); }
    else { try { son ??= new AudioContext(); son.resume(); } catch { /* son indisponible */ } demarrer(); }
    afficher();
  });
  raz.addEventListener('click', () => { arreter(); restant = total; afficher(); });
  zone.append(el('h2', {}, t('sablier', { n: acc.secondes })), temps, barre, el('div', { className: 'rangee' }, marche, raz));
  afficher();
}

function dessinerAccessoires() {
  const zone = $('accessoires');
  zone.replaceChildren();
  const de = accessoire('de'), sablier = accessoire('sablier');
  if (de) dessinerDes(zone, de);
  if (sablier) dessinerSablier(zone, sablier);
}

function dessiner() {
  const nav = $('jeux');
  nav.replaceChildren(...['yam', 'color-words'].map(id => {
    const nom = lib(fiches[id].affichage);
    const b = el('button', { type: 'button', ariaPressed: String(etat.jeu === id) }, nom);
    b.addEventListener('click', () => { arreter(); restant = null; etat.jeu = id; enregistrer(); dessiner(); });
    return b;
  }));
  $('joueurs').replaceChildren(...etat.joueurs.map(j => {
    const b = el('button', { type: 'button', ariaLabel: t('retirer', { nom: j }) }, `${j} ✕`);
    b.addEventListener('click', () => confirmer(b, t('confirmerRetrait'), () => {
      etat.joueurs = etat.joueurs.filter(x => x !== j);
      for (const s of Object.values(etat.scores)) delete s[j];
      enregistrer(); dessiner();
    }));
    return el('li', {}, b);
  }));
  $('note').textContent = `${t(`note_${etat.jeu}`)} ${t('sansLien')}`;
  traduirePage();
  dessinerAccessoires();
  dessinerGrille();
}

// Textes fixes de la page et choix de la langue
function traduirePage() {
  document.documentElement.lang = etat.langue;
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  $('nom').placeholder = t('prenom');
  $('nom').ariaLabel = t('prenomJoueur');
  $('langues').ariaLabel = t('langue');
  $('langues').replaceChildren(...Object.keys(langues).map(code => {
    const b = el('button', { type: 'button', lang: code, ariaPressed: String(etat.langue === code) }, code.toUpperCase());
    b.addEventListener('click', () => { etat.langue = code; enregistrer(); dessiner(); });
    return b;
  }));
}

// Les boîtes de dialogue sont évitées : un second appui confirme
function confirmer(bouton, question, action) {
  if (bouton.dataset.arme) return action();
  const texte = bouton.textContent;
  bouton.dataset.arme = '1'; bouton.textContent = question;
  setTimeout(() => { delete bouton.dataset.arme; bouton.textContent = texte; }, 3000);
}

$('ajout').addEventListener('submit', e => {
  e.preventDefault();
  const nom = $('nom').value.trim();
  // Noms réservés écartés : ils servent de clés dans les scores enregistrés
  if (!nom || etat.joueurs.includes(nom) || nom in {} || etat.joueurs.length >= 6) return;
  etat.joueurs.push(nom); $('nom').value = '';
  enregistrer(); dessiner();
});
$('effacer').addEventListener('click', e => confirmer(e.currentTarget, t('confirmerEffacement'), () => {
  etat.scores[etat.jeu] = {}; razDes(); enregistrer(); dessiner();
  $('effacer').textContent = t('effacer'); delete $('effacer').dataset.arme;
}));

try { etat = { ...etat, ...JSON.parse(localStorage.getItem(CLE) ?? localStorage.getItem(ANCIENNE_CLE)) }; } catch { /* première visite */ }
dessiner();
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]'))
  navigator.serviceWorker.register('sw.js').catch(() => {});
