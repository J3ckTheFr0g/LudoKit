// Trois écrans : choix du jeu, joueurs, partie (volets règles, score et outils)
import { calculs, classer, lancer, auHasard, tetesDeBoeuf, lisible } from './calcul.js';
import { fiches } from './fiches.js';
import { langues } from './langues.js';
import { creerFiche, migrer, PALETTE } from './perso.js';
import { DESSINS } from './avatars.js';
import { creerSablier, animerDe } from './animations.js';
import { feterVictoire } from './victoire.js';
import { lireDocument, garderDocument, oublierDocument, liensRegle } from './documents.js';
import { troisCouleurs } from './couleurs.js';
import { preparer, chercher, reduire } from './recherche.js';
import { chercherEnLigne } from './enligne.js';
import { reglageConnu } from './reglages.js';
import { chercherRegles } from './regles.js';

const CLE = 'ludokit-v1', ANCIENNE_CLE = 'table-de-jeu-v1';
const FOURNIS = ['yam', 'color-words', '6-qui-prend', '7-wonders', 'aventuriers-du-rail', 'catan-duel', 'memoire-44', 'pandemie'];
const OUTILS = ['de', 'sablier', 'premier_joueur', 'compte_cartes'];
// Cases occupées par les points d'un dé, sur une grille de 3 sur 3
const POINTS = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

const $ = id => document.getElementById(id);
const el = (balise, props = {}, ...enfants) => {
  const n = Object.assign(document.createElement(balise), props);
  n.append(...enfants);
  return n;
};
const bouton = (texte, action, props = {}) => {
  const b = el('button', { type: 'button', ...props }, texte);
  b.addEventListener('click', () => action(b));
  return b;
};
const neuf = () => ({ nouvelle: false, vue: 'grandes', avatars: {}, perso: {}, apparences: {}, nbManches: {}, fins: {}, victoires: {}, masques: [], desJeux: {}, langue: navigator.language?.startsWith('fr') ? 'fr' : 'en', jeu: 'yam', joueurs: [], profils: [], cible: 'accueil',
  scores: { yam: {}, 'color-words': {}, '6-qui-prend': {} }, grilleCW: 'A',
  des: { valeurs: [1, 1, 1, 1, 1], gardes: [false, false, false, false, false], lancers: 0 } });

let etat = neuf();
let minuterie = null, finSablier = 0, restant = null, son = null, afficherSablier = () => {};
let secousse = 'inactive', precedent = null, chocs = [], dernierJet = 0, recu = false, premier = null;
let volet = 'score', profondeur = 0;
// Cartes saisies en attente d'inscription
let cartes = [], pourQui = null, messageCartes = '';

// Texte de l'écran dans la langue choisie ; {cle} est remplacé par la valeur fournie
const t = (cle, valeurs = {}) => langues[etat.langue][cle].replace(/\{(\w+)\}/g, (_, k) => valeurs[k]);
const lib = x => x[etat.langue];
const enregistrer = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible */ } };
const trouver = id => fiches[id] ?? etat.perso[id];
// Un jeu fourni peut être masqué de la ludothèque, puis réaffiché
const listeJeux = () => [...FOURNIS.filter(id => !etat.masques.includes(id)), ...Object.keys(etat.perso)];
const fiche = () => trouver(etat.jeu);
const accessoire = type => type === 'de' ? desDuJeu() : fiche().accessoires.find(a => a.type === type);
const aDesOutils = () => OUTILS.some(type => accessoire(type));
// Les dés de la fiche, ou ceux réglés par le joueur pour ce jeu ; aucun dé si la quantité est nulle
function desDuJeu() {
  const origine = fiche().accessoires.find(a => a.type === 'de'), choix = etat.desJeux[etat.jeu];
  if (!choix) return origine;
  if (!choix.quantite) return undefined;
  // Même nombre de faces : les faces d'origine (symboles compris) sont gardées
  const faces = origine?.faces.length === choix.faces ? origine.faces : Array.from({ length: choix.faces }, (_, i) => i + 1);
  return { ...origine, type: 'de', quantite: choix.quantite, faces };
}
// Les dés repartent à zéro quand le jeu, leur nombre ou leurs faces changent
function preparerDes() {
  const acc = desDuJeu(), d = etat.des;
  if (acc && (d.jeu !== etat.jeu || d.valeurs.length !== acc.quantite || d.valeurs.some(v => !acc.faces.includes(v))))
    etat.des = { jeu: etat.jeu, valeurs: Array(acc.quantite).fill(acc.faces[0]), gardes: Array(acc.quantite).fill(false), lancers: 0 };
}
function reglerDes(choix) {
  if (choix) etat.desJeux[etat.jeu] = choix; else delete etat.desJeux[etat.jeu];
  preparerDes(); enregistrer();
}

// ---------- Navigation : l'adresse porte l'écran, le bouton retour du téléphone fonctionne ----------
const ecranCourant = () => ['choix', 'joueurs', 'partie', 'nouveau', 'apparence', 'profils'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'jeux';
const aller = nom => { profondeur++; location.hash = nom; };
function reculer() {
  if (profondeur > 0) { profondeur--; history.back(); }
  else location.hash = ecranCourant() === 'partie' ? 'joueurs' : '';
}

function afficher() {
  if (!trouver(etat.jeu)) etat.jeu = 'yam';
  if (etat.cible !== ACCUEIL && !trouver(etat.cible)) etat.cible = ACCUEIL;
  let ecran = ecranCourant();
  if (ecran === 'partie' && !effectifValide()) ecran = 'joueurs';
  if (ecran === 'choix' && !enCours(etat.jeu)) ecran = 'jeux';
  for (const nom of ['jeux', 'choix', 'joueurs', 'partie', 'nouveau', 'apparence', 'profils']) $(`ecran-${nom}`).hidden = nom !== ecran;
  habiller(ecran === 'nouveau' ? null : ecran === 'jeux' || ecran === 'profils' ? ACCUEIL : ecran === 'apparence' ? etat.cible : etat.jeu);
  if (ecran !== 'partie') { arreterSablier(); restant = null; couperSecousse('inactive'); }
  traduirePage();
  if (ecran === 'jeux') dessinerJeux();
  else if (ecran === 'choix') dessinerChoix();
  else if (ecran === 'joueurs') dessinerJoueurs();
  else if (ecran === 'nouveau') dessinerNouveau();
  else if (ecran === 'apparence') dessinerApparence();
  else if (ecran === 'profils') dessinerProfils();
  else dessinerPartie();
}

function traduirePage() {
  document.documentElement.lang = etat.langue;
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  for (const n of document.querySelectorAll('.retour')) n.ariaLabel = t('retour');
  $('nom').placeholder = t('prenom');
  $('nom').ariaLabel = t('prenomJoueur');
  $('nom-profil').placeholder = t('prenom');
  $('nom-profil').ariaLabel = t('prenomJoueur');
  $('cherche-jeu').placeholder = t('chercherJeu');
  $('cherche-jeu').ariaLabel = t('chercherJeu');
  $('langues').ariaLabel = t('langue');
  $('langues').replaceChildren(...Object.keys(langues).map(code =>
    bouton(code.toUpperCase(), () => { etat.langue = code; enregistrer(); afficher(); }, { lang: code, ariaPressed: String(etat.langue === code) })));
}

// ---------- Apparence : couleurs et image de fond, pour chaque jeu et pour l'accueil ----------
const ACCUEIL = 'accueil';
// Les images sont rangées à part : elles pèsent bien plus lourd que le reste
const cleFond = id => `ludokit-fond-${id}`;
const lireFond = id => { try { return localStorage.getItem(cleFond(id)); } catch { return null; } };
const couleursDe = id => etat.apparences[id]?.couleurs ?? trouver(id)?.couleurs ?? PALETTE;

// Les trois couleurs : la première porte le texte, ajustée pour chaque thème
function colorer(noeud, id) {
  const [c1, c2, c3] = couleursDe(id);
  for (const [nom, valeur] of Object.entries({ '--a-clair': lisible(c1, '#ffffff'), '--a-sombre': lisible(c1, '#1c1e3d'), '--c1': c1, '--c2': c2, '--c3': c3 }))
    noeud.style.setProperty(nom, valeur);
}

// Habille l'écran entier ; sans cible, ou pour un accueil non personnalisé, le style de base reste
function habiller(id) {
  const corps = document.body, choix = id && etat.apparences[id];
  corps.removeAttribute('style'); corps.classList.remove('habille'); delete corps.dataset.jeu;
  if (!id || id === ACCUEIL && !choix) return;
  corps.dataset.jeu = id; colorer(corps, id);
  const image = choix?.fond ? lireFond(id) : null;
  if (image?.startsWith('data:image/jpeg;base64,')) { corps.style.setProperty('--image', `url("${image}")`); corps.classList.add('habille'); }
}

// Le jeu en cours de réglage est gardé : il survit à un rechargement
const ouvrirApparence = id => { etat.cible = id; enregistrer(); $('etat-image').textContent = ''; aller('apparence'); };

function dessinerApparence() {
  const cible = etat.cible;
  $('titre-apparence').textContent = cible === ACCUEIL ? t('apparenceAccueil') : t('apparenceDe', { jeu: lib(trouver(cible).affichage) });
  couleursDe(cible).forEach((c, i) => { $(`c${i + 1}`).value = c; $(`c${i + 1}`).ariaLabel = t('couleurN', { n: i + 1 }); });
  const fond = !!etat.apparences[cible]?.fond;
  $('a-usage').replaceChildren(...(lireFond(cible) ? [[true, 'enFond'], [false, 'couleursSeules']].map(([v, cle]) =>
    bouton(t(cle), () => regler({ fond: v }), { ariaPressed: String(fond === v) })) : []));
}

function regler(changement) {
  const cible = etat.cible;
  etat.apparences[cible] = { couleurs: couleursDe(cible), fond: false, ...etat.apparences[cible], ...changement };
  enregistrer(); habiller(cible); dessinerApparence();
}

function oublierApparence(id) {
  delete etat.apparences[id];
  try { localStorage.removeItem(cleFond(id)); } catch { /* stockage indisponible */ }
}

const reduireImage = (image, cote) => {
  const k = Math.min(1, cote / Math.max(image.width, image.height));
  const toile = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
  toile.getContext('2d', { willReadFrequently: true }).drawImage(image, 0, 0, toile.width, toile.height);
  return toile;
};

// L'image reste sur l'appareil, réduite pour tenir dans le stockage
async function reprendreImage(champ) {
  const fichier = champ.files[0], id = etat.cible;
  champ.value = '';
  if (!fichier) return;
  try {
    const image = await createImageBitmap(fichier), petite = reduireImage(image, 400);
    const couleurs = troisCouleurs(petite.getContext('2d').getImageData(0, 0, petite.width, petite.height));
    if (couleurs.length !== 3) throw new Error('image vide');
    let gardee = true;
    try { localStorage.setItem(cleFond(id), reduireImage(image, 1000).toDataURL('image/jpeg', .75)); } catch { gardee = false; }
    if (etat.cible !== id) return;
    regler({ couleurs, fond: gardee });
    $('etat-image').textContent = t(gardee ? 'imageReprise' : 'imageTropLourde');
  } catch { $('etat-image').textContent = t('imageIllisible'); }
}

// ---------- Écran 1 : le jeu ----------
const face = v => el('span', { className: 'face' }, ...POINTS[v - 1].map(p => {
  const i = el('i');
  i.style.gridArea = `${Math.ceil(p / 3)} / ${(p - 1) % 3 + 1}`;
  return i;
}));

// Les autres jeux portent leur initiale sur une carte
const EMBLEMES_DESSINES = ['yam', '6-qui-prend', 'color-words'];
function embleme(id) {
  const e = el('span', { className: 'embleme', ariaHidden: 'true' });
  if (etat.perso[id] || !EMBLEMES_DESSINES.includes(id)) e.append(el('i', { className: 'carte' }, [...lib(trouver(id).affichage)][0].toUpperCase()));
  else if (id === 'yam') e.append(face(5));
  else if (id === '6-qui-prend') e.append(el('i', { className: 'carte' }, '55'));
  else e.append(...['#4aa3ff', '#ffd23f', '#ff5c5c'].map(c => { const i = el('i', { className: 'tuile' }); i.style.background = c; return i; }));
  return e;
}

function choisirJeu(id) {
  if (id !== etat.jeu) { restant = null; premier = null; cartes = []; messageCartes = ''; }
  etat.jeu = id; volet = 'score';
  etat.scores[id] ??= {};
  preparerDes();
  // Une partie commencée se reprend ou se remplace ; sinon on choisit directement les joueurs
  if (enCours(id)) { enregistrer(); aller('choix'); }
  else { nouvellePartie(); enregistrer(); aller('joueurs'); }
}

// ---------- Parties : chaque jeu garde la sienne, avec ses joueurs ----------
const enCours = id => !!etat.parties[id]?.length && Object.keys(etat.scores[id] ?? {}).length > 0;
// Personne à la table ; les anciens points ne sont effacés qu'à l'ouverture de la nouvelle feuille
function nouvellePartie() { etat.joueurs = []; etat.nouvelle = true; }
function reprendrePartie() { etat.joueurs = [...etat.parties[etat.jeu]]; etat.nouvelle = false; volet = 'score'; }

function ouvrirFeuille() {
  if (etat.nouvelle) {
    etat.scores[etat.jeu] = {}; etat.nouvelle = false;
    cartes = []; messageCartes = ''; premier = null; restant = null; razDes();
  }
  etat.parties[etat.jeu] = [...etat.joueurs];
  enregistrer(); volet = 'score'; aller('partie');
}

function dessinerChoix() {
  $('titre-choix').textContent = lib(fiche().affichage);
  const reprise = bouton(t('reprendrePartie'), () => {
    reprendrePartie(); enregistrer(); history.replaceState(null, '', '#joueurs'); aller('partie');
  }, { className: 'plein large' });
  const table = el('div', { className: 'rangee centre' }, ...etat.parties[etat.jeu].map(j => el('span', { className: 'attable' }, avatar(j), j)));
  $('choix').replaceChildren(reprise, table, bouton(t('nouvellePartie'), () => { nouvellePartie(); enregistrer(); aller('joueurs'); }, { className: 'large' }));
}

const VUES = ['grandes', 'liste', 'grille'];
// Les jeux dont le nom, dans une langue ou l'autre, contient tous les mots cherchés
function jeuxCherches() {
  const mots = reduire($('cherche-jeu').value).split(' ').filter(Boolean);
  return listeJeux().filter(id => {
    const noms = reduire(Object.values(trouver(id).affichage).join(' '));
    return mots.every(m => noms.includes(m));
  });
}

function dessinerJeux() {
  const ids = jeuxCherches(), saisie = $('cherche-jeu').value.trim();
  $('liste-jeux').className = `pile vue-${etat.vue}`;
  $('vues').ariaLabel = t('vue');
  $('vues').replaceChildren(...VUES.map(v => bouton(t(`vue_${v}`), () => { etat.vue = v; enregistrer(); dessinerJeux(); }, { ariaPressed: String(etat.vue === v) })));
  // Un jeu absent de la ludothèque peut être ajouté sans ressaisir son nom
  $('aucun-jeu').replaceChildren(...(ids.length || !saisie ? [] : [el('p', {}, t('aucunJeu')), bouton(t('ajouterNomme', { nom: saisie }), () => {
    ouvrirFormulaire(); $('j-nom').value = saisie.slice(0, 40); proposer();
  }, { className: 'plein' })]));
  $('liste-jeux').replaceChildren(...ids.map(id =>
    bouton('', () => choisirJeu(id), { className: `boite ${id}` })).map((b, i) => {
    const id = ids[i];
    colorer(b, id);
    b.append(embleme(id), el('span', {}, el('strong', {}, lib(trouver(id).affichage)), el('span', {}, etat.perso[id] ? t('resume_perso', trouver(id).joueurs) : t(`resume_${id}`))));
    return b;
  }));
  $('masques').hidden = !etat.masques.length;
  $('masques').replaceChildren(el('summary', {}, t('jeuxMasques', { n: etat.masques.length })), ...etat.masques.filter(trouver).map(id =>
    bouton(t('reafficher', { jeu: lib(trouver(id).affichage) }), () => { etat.masques = etat.masques.filter(x => x !== id); enregistrer(); dessinerJeux(); })));
  $('reprise').replaceChildren(...(enCours(etat.jeu) && !etat.masques.includes(etat.jeu) ? [bouton(t('reprendre', { jeu: lib(fiche().affichage) }),
    () => { reprendrePartie(); enregistrer(); aller('partie'); }, { className: 'large' })] : []));
}

// ---------- Écran 2 : les joueurs et leurs profils ----------
function ajouterJoueur(nom) {
  // Noms réservés écartés : ils servent de clés dans les scores enregistrés
  if (!nom || etat.joueurs.includes(nom) || nom in {} || etat.joueurs.length >= fiche().joueurs.max) return false;
  etat.joueurs.push(nom); enregistrer(); dessinerJoueurs();
  return true;
}

function dessinerJoueurs() {
  $('titre-joueurs').textContent = lib(fiche().affichage);
  $('joueurs').replaceChildren(...etat.joueurs.map(j => {
    const connu = etat.profils.includes(j);
    const rond = bouton('', () => {
      if (!etat.profils.includes(j)) etat.profils.push(j);
      enregistrer(); ouvrirProfils(j);
    }, { className: 'bouton-avatar', ariaLabel: t('changerAvatar', { nom: j }) });
    rond.append(avatar(j));
    return el('li', {}, rond, el('b', {}, j),
      bouton(t(connu ? 'memorise' : 'memoriser'), () => {
        etat.profils = connu ? etat.profils.filter(x => x !== j) : [...etat.profils, j];
        enregistrer(); dessinerJoueurs();
      }, { ariaPressed: String(connu), ariaLabel: t(connu ? 'oublier' : 'memoriserNom', { nom: j }) }),
      bouton('✕', b => confirmer(b, t('confirmerRetrait'), () => {
        etat.joueurs = etat.joueurs.filter(x => x !== j);
        enregistrer(); dessinerJoueurs();
      }), { ariaLabel: t('retirer', { nom: j }) }));
  }));
  const libres = etat.profils.filter(p => !etat.joueurs.includes(p));
  $('profils').replaceChildren(...(libres.length ? [el('h2', {}, t('profils')), ...libres.map(p => el('span', { className: 'profil' },
    ((b) => { b.prepend(avatar(p)); return b; })(bouton(`+ ${p}`, () => ajouterJoueur(p), { ariaLabel: t('ajouterNom', { nom: p }) })),
    bouton('✕', b => confirmer(b, t('confirmerRetrait'), () => {
      etat.profils = etat.profils.filter(x => x !== p); enregistrer(); dessinerJoueurs();
    }), { ariaLabel: t('oublier', { nom: p }) })))] : []));
  $('gestion').replaceChildren(bouton(t('apparence'), () => ouvrirApparence(etat.jeu)),
    ...(accessoire('de') ? [] : [bouton(t('ajouterDes'), () => {
      const origine = fiche().accessoires.find(a => a.type === 'de');
      reglerDes({ quantite: origine?.quantite ?? 2, faces: origine?.faces.length ?? 6 }); dessinerJoueurs();
    })]),
    ...(fiche().perso ? [] : [bouton(t('masquerJeu'), () => { etat.masques.push(etat.jeu); enregistrer(); reculer(); })]),
    ...(fiche().perso ? [
    bouton(t('modifierJeu'), () => ouvrirFormulaire(etat.jeu)),
    bouton(t('supprimerJeu'), b => confirmer(b, t('confirmerRetrait'), () => {
      delete etat.perso[etat.jeu]; delete etat.scores[etat.jeu]; delete etat.parties[etat.jeu]; delete etat.nbManches[etat.jeu]; delete etat.fins[etat.jeu]; delete etat.victoires[etat.jeu]; delete etat.desJeux[etat.jeu]; oublierRegles(etat.jeu); oublierDocument(etat.jeu); oublierApparence(etat.jeu); etat.jeu = 'yam'; enregistrer(); reculer();
    }))] : []));
  $('commencer').disabled = !effectifValide();
  $('effectif').textContent = etat.joueurs.length && !effectifValide() ? t('tropDeJoueurs', { jeu: lib(fiche().affichage), ...fiche().joueurs }) : '';
}

const effectifValide = () => etat.joueurs.length >= fiche().joueurs.min && etat.joueurs.length <= fiche().joueurs.max;

// ---------- Joueurs mémorisés et avatars ----------
// Un dessin de la série, une image choisie, ou à défaut l'initiale
const dessin = d => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg)}`;
function avatar(nom) {
  const a = etat.avatars[nom], d = DESSINS.find(x => `av:${x.id}` === a);
  if (d || a?.startsWith('data:image/jpeg;base64,')) return el('img', { className: 'avatar', src: d ? dessin(d) : a, alt: '' });
  return el('span', { className: 'avatar initiale', ariaHidden: 'true' }, [...nom][0].toUpperCase());
}
let choixOuvert = null;

const nomLibre = nom => !!nom && !(nom in {}) && !etat.profils.includes(nom) && !etat.joueurs.includes(nom);

// Le nom sert de clé : scores, joueurs de la partie et avatar suivent
function renommer(ancien, nouveau) {
  const changer = x => x === ancien ? nouveau : x;
  etat.profils = etat.profils.map(changer);
  etat.joueurs = etat.joueurs.map(changer);
  for (const id of Object.keys(etat.parties)) etat.parties[id] = etat.parties[id].map(changer);
  for (const objet of [etat.avatars, ...Object.values(etat.scores)])
    if (ancien in objet) { objet[nouveau] = objet[ancien]; delete objet[ancien]; }
  if (choixOuvert === ancien) choixOuvert = nouveau;
}

function choisirAvatar(nom, valeur) {
  if (valeur) etat.avatars[nom] = valeur; else delete etat.avatars[nom];
  choixOuvert = null; enregistrer(); dessinerProfils();
}

// Photo ou image : carré central réduit, gardé sur l'appareil
async function avatarDepuisImage(nom, champ) {
  const fichier = champ.files[0];
  champ.value = '';
  if (!fichier) return;
  try {
    const image = await createImageBitmap(fichier), c = Math.min(image.width, image.height);
    const toile = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
    toile.getContext('2d').drawImage(image, (image.width - c) / 2, (image.height - c) / 2, c, c, 0, 0, 128, 128);
    choisirAvatar(nom, toile.toDataURL('image/jpeg', .8));
  } catch { $('etat-profil').textContent = t('imageIllisible'); }
}

function choixAvatar(nom) {
  const fichier = (libelle, capture) => {
    const champ = el('input', { type: 'file', accept: 'image/*' });
    if (capture) champ.setAttribute('capture', capture);
    champ.addEventListener('change', () => avatarDepuisImage(nom, champ));
    return el('label', { className: 'fichier' }, el('span', {}, libelle), champ);
  };
  return el('div', { className: 'choix-avatar' },
    el('div', { className: 'rangee centre' }, ...DESSINS.map(d => {
      const b = bouton('', () => choisirAvatar(nom, `av:${d.id}`), { className: 'dessin', ariaLabel: d[etat.langue], title: d[etat.langue], ariaPressed: String(etat.avatars[nom] === `av:${d.id}`) });
      b.append(el('img', { src: dessin(d), alt: '' }));
      return b;
    })),
    fichier(t('prendrePhoto'), 'user'), fichier(t('choisirImage')),
    bouton(t('sansAvatar'), () => choisirAvatar(nom, null)));
}

const ouvrirProfils = (nom = null) => { choixOuvert = nom; $('etat-profil').textContent = ''; aller('profils'); };

function dessinerProfils() {
  $('liste-profils').replaceChildren(...etat.profils.map(nom => {
    const champ = el('input', { className: 'nom', value: nom, maxLength: 14, ariaLabel: t('renommer', { nom }) });
    champ.addEventListener('change', () => {
      const nouveau = champ.value.trim();
      $('etat-profil').textContent = '';
      if (nouveau === nom) return;
      if (nomLibre(nouveau)) { renommer(nom, nouveau); enregistrer(); }
      else $('etat-profil').textContent = t('nomPris');
      dessinerProfils();
    });
    return el('li', {},
      el('div', { className: 'ligne' },
        bouton('', () => { choixOuvert = choixOuvert === nom ? null : nom; dessinerProfils(); }, { className: 'bouton-avatar', ariaLabel: t('changerAvatar', { nom }), ariaExpanded: String(choixOuvert === nom) }),
        champ,
        bouton('✕', b => confirmer(b, t('confirmerRetrait'), () => {
          etat.profils = etat.profils.filter(x => x !== nom); delete etat.avatars[nom]; enregistrer(); dessinerProfils();
        }), { ariaLabel: t('oublier', { nom }) })),
      ...(choixOuvert === nom ? [choixAvatar(nom)] : []));
  }));
  [...$('liste-profils').querySelectorAll('.bouton-avatar')].forEach((b, i) => b.append(avatar(etat.profils[i])));
  if (!etat.profils.length) $('liste-profils').replaceChildren(el('li', {}, t('aucunProfil')));
}

// ---------- Ajouter ou modifier un jeu ----------
const CHAMPS = ['nom', 'min', 'max', 'type', 'victoire', 'manches', 'seuil', 'categories', 'nbDes', 'faces', 'secondes', 'notes'];
const COCHES = ['des', 'sablier', 'premier'];
let edite = null;

// ---------- Aide à la saisie du nom ----------
// Le catalogue n'est lu qu'à la première ouverture du formulaire
let catalogue = null;
const chargerCatalogue = () => catalogue ??= (globalThis.LIGNES_CATALOGUE ? Promise.resolve(globalThis.LIGNES_CATALOGUE) : fetch('catalogue.json').then(r => r.json()))
  .then(preparer).catch(() => { catalogue = null; return []; });

function montrerPropositions(liste, enLigne = '') {
  const lignes = liste.map(j => {
    const joueurs = j.min && j.max ? t('nJoueurs', { n: j.min === j.max ? j.min : `${j.min}–${j.max}` }) : '';
    const li = el('li', { role: 'option' }, bouton(j.nom, () => reprendreJeu(j)));
    li.firstChild.append(el('small', {}, [j.an || '', joueurs, j.duree ? `${j.duree} min` : '', j.age ? `${j.age}+` : ''].filter(Boolean).join(' · ')));
    return li;
  });
  // Rien d'envoyé sans cet appui : le nom ne part vers les sources qu'à la demande
  if (enLigne) {
    const li = el('li', { role: 'option' }, bouton(t('chercherEnLigne'), () => interroger(enLigne), { className: 'en-ligne' }));
    li.firstChild.append(el('small', {}, 'Wikidata · Wikipédia'));
    lignes.push(li);
  }
  $('j-propositions').replaceChildren(...lignes);
  $('j-propositions').hidden = !lignes.length;
  $('j-nom').setAttribute('aria-expanded', String(!!lignes.length));
}

async function interroger(saisie) {
  montrerPropositions([]);
  $('etat-nom').textContent = t('rechercheEnCours');
  let liste = null;
  try { liste = await chercherEnLigne(saisie, etat.langue); } catch { /* pas de réseau, ou sources muettes */ }
  // Le nom a pu changer pendant l'attente
  if ($('j-nom').value.trim() !== saisie) return;
  $('etat-nom').textContent = t(!liste ? 'horsLigne' : liste.length ? 'choisissezResultat' : 'introuvable');
  montrerPropositions(liste ?? [], liste ? '' : saisie);
}

async function proposer() {
  $('etat-nom').textContent = '';
  const saisie = $('j-nom').value, tous = await chargerCatalogue();
  // La frappe a pu continuer pendant la lecture
  if ($('j-nom').value !== saisie) return;
  const liste = chercher(tous, saisie, etat.langue), nom = saisie.trim();
  // La recherche en direct n'est proposée que si le catalogue n'a pas ce nom exact
  montrerPropositions(liste, reduire(nom).length >= 3 && !liste.some(j => reduire(j.nom) === reduire(nom)) ? nom : '');
}

// Le catalogue ne dit pas comment compter les points, hormis pour les jeux coopératifs
function reprendreJeu(j) {
  $('j-nom').value = j.nom.slice(0, 40);
  const connu = j.min && j.max;
  $('j-min').value = connu ? Math.min(20, j.min) : 2;
  $('j-max').value = connu ? Math.min(20, j.max) : 6;
  // Un choix précédent ne doit pas laisser son mode coopératif ou ses dés
  if (j.cooperatif) $('j-type').value = 'cooperatif';
  else if ($('j-type').value === 'cooperatif') $('j-type').value = 'manches';
  $('j-des').checked = j.des;
  ajusterFormulaire(); montrerPropositions([]);
  $('etat-nom').textContent = t(connu ? 'jeuTrouve' : 'jeuSansJoueurs');
  appliquerRegle();
}

// Fin de partie et sens de la victoire d'un jeu connu : préremplis, et modifiables
function appliquerRegle() {
  const connu = reglageConnu($('j-nom').value);
  if (!connu) return;
  $('j-type').value = 'manches';
  $('j-victoire').value = connu.victoire;
  $('j-seuil').value = connu.fin ?? '';
  ajusterFormulaire();
  $('etat-nom').textContent = t('regleConnue');
}

// N'affiche que les réglages utiles au choix en cours
function ajusterFormulaire() {
  const type = $('j-type').value;
  $('l-victoire').hidden = type === 'cooperatif';
  $('l-seuil').hidden = $('l-manches').hidden = type !== 'manches';
  $('l-categories').hidden = type !== 'categories';
  $('l-des').hidden = !$('j-des').checked;
  $('l-secondes').hidden = !$('j-sablier').checked;
}

function ouvrirFormulaire(id = null) {
  edite = id;
  $('fiche-perso').reset();
  const v = id ? etat.perso[id].saisie : null;
  if (v) {
    for (const c of CHAMPS) if (v[c] !== undefined) $(`j-${c}`).value = v[c];
    for (const c of COCHES) $(`j-${c}`).checked = !!v[c];
  }
  $('erreur-perso').textContent = '';
  $('etat-nom').textContent = ''; montrerPropositions([]); chargerCatalogue();
  ajusterFormulaire(); aller('nouveau');
}

function dessinerNouveau() {
  $('titre-nouveau').textContent = t(edite ? 'modifierJeu' : 'ajouterJeu');
  ajusterFormulaire();
}

function enregistrerJeu(e) {
  e.preventDefault();
  const v = Object.fromEntries([...CHAMPS.map(c => [c, $(`j-${c}`).value]), ...COCHES.map(c => [c, $(`j-${c}`).checked])]);
  v.couleurs = etat.perso[edite]?.couleurs ?? PALETTE;
  // Les valeurs du formulaire font foi : la règle connue n'est plus réappliquée
  v.regleVue = true;
  const id = edite ?? `p-${Date.now().toString(36)}`;
  let nouvelle;
  try { nouvelle = creerFiche(id, v); } catch { $('erreur-perso').textContent = t('nomManquant'); $('j-nom').focus(); return; }
  // Un changement de type de score rend les anciens points illisibles
  // Seuil, sens de victoire ou nombre de manches ne touchent pas aux points saisis
  const forme = x => JSON.stringify([x.mode, !!x.manches, x.categories]);
  if (edite && forme(etat.perso[id].score) !== forme(nouvelle.score)) etat.scores[id] = {};
  // La fiche fait de nouveau foi pour le nombre de manches
  delete etat.nbManches[id]; delete etat.fins[id]; delete etat.victoires[id];
  etat.perso[id] = nouvelle; etat.scores[id] ??= {};
  // Un jeu neuf commence sans personne à la table
  if (!edite) nouvellePartie();
  etat.jeu = id; etat.des.jeu = null; edite = null;
  delete etat.desJeux[id]; preparerDes();
  restant = null; enregistrer();
  // Le formulaire laisse sa place aux joueurs : le retour ramène à la liste
  history.replaceState(null, '', '#joueurs'); afficher();
}

// ---------- Écran 3 : la partie ----------
const volets = () => aDesOutils() ? ['regles', 'score', 'outils'] : ['regles', 'score'];

function montrerVolet(nom, doux = true) {
  volet = nom;
  const zone = $('volets');
  zone.scrollTo?.({ left: volets().indexOf(nom) * zone.clientWidth, behavior: doux ? 'smooth' : 'instant' });
  majOnglets();
}

function majOnglets() {
  for (const b of $('onglets').children) b.ariaCurrent = String(b.dataset.volet === volet);
}

function dessinerPartie() {
  $('titre-partie').textContent = lib(fiche().affichage);
  if (!volets().includes(volet)) volet = 'score';
  // Sans outil, le volet disparaît : il n'y a plus rien à faire glisser de ce côté
  $('volet-outils').hidden = !aDesOutils();
  $('onglets').replaceChildren(...volets().map(nom => bouton(t(nom === 'outils' && accessoire('compte_cartes') ? 'volet_cartes' : `volet_${nom}`), () => montrerVolet(nom), { id: `onglet-${nom}` })));
  for (const b of $('onglets').children) b.dataset.volet = b.id.slice('onglet-'.length);
  dessinerRegles();
  dessinerMonPdf();
  dessinerGrille();
  dessinerOutils();
  montrerVolet(volet, false);
}

// ---------- La règle en PDF, ajoutée une fois et lisible hors ligne ----------
let liensRegles = null, adressePdf = null;
const chargerLiens = () => liensRegles ??= fetch('liens-regles.json').then(r => r.json()).catch(() => { liensRegles = null; return {}; });

async function ajouterPdf(id, champ) {
  const fichier = champ.files[0];
  champ.value = '';
  if (!fichier) return;
  let message = '';
  try { await garderDocument(id, fichier); }
  catch (e) { message = e.message === 'format' ? 'pdfIllisible' : e.message === 'lourd' ? 'pdfTropLourd' : 'pdfSansPlace'; }
  if (etat.jeu === id) dessinerMonPdf(message);
}

async function dessinerMonPdf(message = '') {
  const id = etat.jeu, noms = Object.values(fiche().affichage);
  const [garde, liens] = await Promise.all([lireDocument(id), chargerLiens()]);
  if (etat.jeu !== id) return;
  if (adressePdf) URL.revokeObjectURL(adressePdf);
  adressePdf = garde ? URL.createObjectURL(garde.contenu) : null;
  const sources = liensRegle(liens, noms).map(l => el('p', {}, el('a', { href: l.url, target: '_blank', rel: 'noopener' }, t(l.cle))));
  const contenu = [el('h2', {}, t('maRegle'))];
  if (garde) {
    const fichier = new File([garde.contenu], garde.nom, { type: 'application/pdf' });
    contenu.push(el('p', {}, `${garde.nom} · ${Math.max(.1, garde.contenu.size / 1048576).toFixed(1)} Mo`),
      el('div', { className: 'rangee' },
        el('a', { className: 'bouton plein', href: adressePdf, target: '_blank', rel: 'noopener' }, t('ouvrirPdf')),
        // Autre voie quand le téléphone n'affiche pas le fichier : la feuille de partage
        ...(navigator.canShare?.({ files: [fichier] }) ? [bouton(t('partagerPdf'), () => navigator.share({ files: [fichier] }).catch(() => {}))] : []),
        bouton(t('retirerPdf'), b => confirmer(b, t('confirmerRetrait'), async () => { await oublierDocument(id); dessinerMonPdf(); }))));
  } else {
    const champ = el('input', { type: 'file', accept: 'application/pdf,.pdf', id: 'choisir-pdf' });
    champ.addEventListener('change', () => ajouterPdf(id, champ));
    contenu.push(el('label', { className: 'fichier' }, el('span', {}, t('ajouterPdf')), champ), el('p', {}, t('aidePdf')));
  }
  contenu.push(...sources, ...(message ? [el('p', { role: 'alert' }, t(message))] : []));
  $('mon-pdf').replaceChildren(...contenu);
}

// Les articles sont gardés sur l'appareil, pour servir hors ligne
const cleRegles = id => `ludokit-regles-${id}`;
const reglesGardees = id => { try { return JSON.parse(localStorage.getItem(cleRegles(id))); } catch { return null; } };
const oublierRegles = id => { try { localStorage.removeItem(cleRegles(id)); } catch { /* stockage indisponible */ } };
// Recherches de cette visite : en cours, sans résultat ou en panne
const recherches = {};

async function lireRegles(id, nom, cle) {
  recherches[cle] = 'rechercheRegles';
  dessinerRegles();
  let trouve = null;
  try { trouve = await chercherRegles(nom, etat.langue); recherches[cle] = trouve ? '' : 'sansArticle'; }
  catch { recherches[cle] = 'horsLigne'; }
  if (trouve) try { localStorage.setItem(cleRegles(id), JSON.stringify({ ...trouve, nom })); } catch { /* stockage plein */ }
  if (etat.jeu === id && ecranCourant() === 'partie') dessinerRegles();
}

function dessinerRegles() {
  const article = (titre, texte) => el('article', {}, el('h3', {}, titre), el('p', {}, texte));
  const notes = lib(fiche().resume).map(r => article(r.titre, r.texte));
  if (!fiche().perso && notes.length) {
    $('regles').replaceChildren(...notes);
    $('note').textContent = `${t(`note_${etat.jeu}`)} ${t('sansLien')}`;
    return;
  }
  const id = etat.jeu, nom = fiche().saisie?.nom ?? lib(fiche().affichage), cle = `${id}|${nom}|${etat.langue}`;
  const gardees = reglesGardees(id), bonnes = gardees?.nom === nom ? gardees : null;
  if (!bonnes && recherches[cle] === undefined) { lireRegles(id, nom, cle); return; }
  const pied = bonnes
    ? [el('p', { className: 'source' }, el('a', { href: bonnes.url, target: '_blank', rel: 'noopener' }, t('sourceRegles', { titre: bonnes.titre })))]
    : [el('p', { role: 'status' }, t(recherches[cle] || 'sansArticle')),
      ...(recherches[cle] === 'rechercheRegles' ? [] : [bouton(t('reessayer'), () => { delete recherches[cle]; dessinerRegles(); })])];
  $('regles').replaceChildren(...notes, ...(bonnes?.sections ?? []).map(x => article(x.titre, x.texte)), ...pied);
  $('note').textContent = notes.length ? t('note_perso') : '';
}

// Catégories affichées : la grille A ou B de Color Words en masque une
const categories = () => fiche().score.categories.filter(c =>
  !(etat.jeu === 'color-words' && c.id === (etat.grilleCW === 'A' ? 'etoiles' : 'cases')));

// Lignes de la feuille : une case par saisie demandée, et les lignes calculées
const CALCULEES = ['bonus_seuil', 'series'];
function lignesFeuille() {
  const ligne = (c, id, texte, plus = {}) => ({ ...c, id, libelle: { [etat.langue]: texte }, max: 999, ...plus });
  const lignes = categories().flatMap(c => {
    if (c.calcul === 'bareme') return Object.entries(c.points).map(([n, p]) => ligne(c, `${c.id}_${n}`, t('routeDe', { n, p }), { calcul: 'points' }));
    if (c.calcul === 'series') return [...c.symboles.map(s => ligne(c, s, t(`symbole_${s}`), { calcul: 'points' })), c];
    // Une prime unique se coche
    return [c.id === 'plus_long' ? { ...c, libelle: { fr: 'Chemin le plus long', en: 'Longest path' }, coche: true } : c];
  });
  const departage = fiche().score.departage;
  if (departage && !lignes.some(l => l.id === departage)) lignes.push(ligne({}, departage, t(`departage_${departage}`), { calcul: 'departage' }));
  return lignes;
}
const casesASaisir = () => lignesFeuille().filter(l => !CALCULEES.includes(l.calcul));
// Les cases à cocher, le départage et les étoiles de Color Words sont facultatifs pour juger la grille complète
const obligatoires = () => casesASaisir().filter(l => !l.coche && l.id !== 'cases' && l.calcul !== 'departage' && !(etat.jeu === 'color-words' && l.calcul === 'multiple'));
const grilleComplete = () => etat.joueurs.every(j => obligatoires().every(c => Number.isInteger(etat.scores[etat.jeu][j]?.[c.id])));

// Une case vide compte pour zéro dans le total provisoire
function saisiesPourCalcul() {
  const vides = Object.fromEntries(casesASaisir().map(c => [c.id, 0]));
  return Object.fromEntries(etat.joueurs.map((j, i) => {
    const s = { ...vides, ...etat.scores[etat.jeu][j] };
    if (etat.jeu === 'color-words') s[etat.grilleCW === 'A' ? 'etoiles' : 'cases'] = 0;
    return [String(i), s];
  }));
}

function majTotaux() {
  const saisies = saisiesPourCalcul();
  const lignes = classer(fiche(), saisies);
  for (const l of lignes) {
    $(`total-${l.joueur}`).textContent = l.total;
    for (const c of categories().filter(c => c.calcul === 'bonus_seuil')) {
      const somme = c.sur.reduce((n, x) => n + saisies[l.joueur][x], 0);
      $(`${c.id}-${l.joueur}`).replaceChildren(String(calculs.bonus_seuil(c, saisies[l.joueur])), el('small', {}, `${somme}/${c.seuil}`));
    }
  }
  for (const l of lignes)
    for (const c of categories().filter(c => c.calcul === 'series')) $(`${c.id}-${l.joueur}`).textContent = calculs.series(c, saisies[l.joueur]);
  const complete = grilleComplete();
  proposerZerosGrille(complete);
  const gagnants = lignes.filter(l => l.gagnant).map(l => etat.joueurs[l.joueur]);
  $('resultat').textContent = !complete ? t('provisoire')
    : etat.joueurs.length === 1 ? t('scoreFinal', { n: lignes[0].total })
    : gagnants.length > 1 ? t('egalite', { noms: gagnants.join(', ') }) : t('victoire', { nom: gagnants[0] });
  montrerBoutonFete();
}

// Sur les feuilles à barème, beaucoup de cases restent vides : un appui les met à zéro
function proposerZerosGrille(complete) {
  const utile = !complete && categories().some(c => ['bareme', 'series', 'quotient'].includes(c.calcul) || c.id === 'villes') &&
    etat.joueurs.some(j => Object.keys(etat.scores[etat.jeu][j] ?? {}).length);
  $('suite').replaceChildren(...(utile ? [bouton(t('completerGrille'), () => {
    for (const j of etat.joueurs) {
      const s = (etat.scores[etat.jeu][j] ??= {});
      for (const c of obligatoires()) s[c.id] ??= 0;
    }
    enregistrer(); dessinerGrille(); etaitFinie = false; verifierVictoire();
  })] : []));
}

function noter(joueur, id, valeur) {
  const s = (etat.scores[etat.jeu][joueur] ??= {});
  if (valeur === null) delete s[id]; else s[id] = valeur;
  // Au Yam, inscrire une case termine le tour
  if (etat.jeu === 'yam' && valeur !== null) { razDes(); dessinerOutils(); }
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
  if (c.id === 'cases' || c.coche) {
    const b = el('input', { type: 'checkbox', checked: v === 1, ariaLabel: etiquette });
    b.addEventListener('change', () => noter(joueur, c.id, b.checked ? 1 : 0));
    return b;
  }
  const [bas, haut] = c.libre ? [-99999, 99999] : [0, c.max ?? 999];
  const n = el('input', { type: 'number', min: bas, max: haut, step: 1, inputMode: c.libre ? 'text' : 'numeric', value: v ?? '', ariaLabel: etiquette });
  n.addEventListener('input', () => {
    const x = Number(n.value);
    const valide = n.value !== '' && Number.isInteger(x) && x >= bas && x <= haut;
    n.ariaInvalid = String(n.value !== '' && !valide);
    noter(joueur, c.id, valide ? x : null);
  });
  return n;
}

const manches = j => etat.scores[etat.jeu][j]?.m ?? [];
// Première manche à laquelle il manque au moins un score
function mancheCourante() {
  let n = 0;
  while (etat.joueurs.every(j => Number.isInteger(manches(j)[n]))) n++;
  return n;
}
const totalManches = j => manches(j).reduce((a, v) => a + (v ?? 0), 0);
// Nombre de manches prévu : celui choisi pendant la partie, sinon celui de la fiche ; 0 s'il est libre
const prevues = () => etat.nbManches[etat.jeu] ?? fiche().score.nbManches ?? 0;
// Lignes déjà remplies, même en partie
const remplies = () => Math.max(0, ...etat.joueurs.map(j => manches(j).findLastIndex(v => Number.isInteger(v)) + 1));
// { valeur, depasse } : la partie s'arrête quand un total atteint la valeur, ou la dépasse
function finPrevue() {
  const choisie = etat.fins[etat.jeu], fin = fiche().score.fin;
  if (choisie !== undefined) return choisie ? { valeur: choisie, depasse: false } : null;
  if (fin?.total_depasse) return { valeur: fin.total_depasse, depasse: true };
  if (fin?.total_atteint) return { valeur: fin.total_atteint, depasse: false };
  const connue = fiche().perso && reglageConnu(fiche().saisie.nom)?.finSelonJoueurs?.[etat.joueurs.length];
  return connue ? { valeur: connue, depasse: false } : null;
}
const sensVictoire = () => etat.victoires[etat.jeu] ?? fiche().score.victoire;
const partieFinie = () => {
  const n = mancheCourante(), total = prevues();
  if (total && n >= total) return true;
  const fin = finPrevue();
  return !!fin && n > 0 && etat.joueurs.every(j => !Number.isInteger(manches(j)[n])) && etat.joueurs.some(j => totalManches(j) >= fin.valeur + (fin.depasse ? 1 : 0));
};

function noterManche(joueur, n, valeur) {
  const s = (etat.scores[etat.jeu][joueur] ??= {});
  s.m ??= [];
  s.m[n] = valeur;
  enregistrer(); majManches();
}

function ligneManche(n) {
  return el('tr', { className: 'manche' }, el('th', {}, t('manche', { n: n + 1 })), ...etat.joueurs.map(j => {
    const [bas, haut] = fiche().perso ? [-99999, 99999] : [0, 171];
    const champ = el('input', { type: 'number', min: bas, max: haut, inputMode: fiche().perso ? 'text' : 'numeric', value: manches(j)[n] ?? '', ariaLabel: `${t('manche', { n: n + 1 })}, ${j}` });
    champ.addEventListener('input', () => {
      const x = Number(champ.value);
      noterManche(j, n, champ.value !== '' && Number.isInteger(x) && x >= bas && x <= haut ? x : null);
    });
    return el('td', {}, champ);
  }));
}

function majManches() {
  const corps = $('grille').tBodies[0], n = mancheCourante(), fini = partieFinie();
  // Ajouter sans reconstruire : le champ en cours de saisie garde le clavier
  const total = prevues(), voulues = total ? Math.max(total, remplies()) : fini ? 0 : n + 1;
  while (corps.querySelectorAll('tr.manche').length < voulues) ajouterLigne();
  proposerZeros(n);
  const totaux = etat.joueurs.map(totalManches);
  totaux.forEach((v, i) => { $(`total-${i}`).textContent = v; });
  const meilleur = sensVictoire() === 'min' ? Math.min(...totaux) : Math.max(...totaux);
  const gagnants = etat.joueurs.filter((_, i) => totaux[i] === meilleur), fin = finPrevue();
  const enTete = t('enTete', { noms: gagnants.join(', ') });
  // Avancement, score qui met fin à la partie et joueur en tête
  const cours = [total ? t('mancheSur', { n: n + 1, total }) : t('manche', { n: n + 1 }), fin ? t(fin.depasse ? 'finDepassee' : 'finAtteinte', { seuil: fin.valeur }) : '', n ? enTete : ''].filter(Boolean).join(' · ');
  $('resultat').textContent = !fini ? cours
    : gagnants.length > 1 ? t('egalite', { noms: gagnants.join(', ') }) : t('victoire', { nom: gagnants[0] });
  montrerBoutonFete();
}

// Quand une partie seulement de la manche est saisie, les cases vides peuvent recevoir 0 d'un appui
function proposerZeros(n) {
  const vides = etat.joueurs.filter(j => !Number.isInteger(manches(j)[n]));
  const entamee = vides.length && vides.length < etat.joueurs.length;
  const completer = bouton(t('completer'), () => {
    // Les champs déjà affichés reçoivent la valeur, puis les totaux sont refaits
    const champs = $('grille').tBodies[0].querySelectorAll('tr.manche')[n].querySelectorAll('input');
    for (const j of vides) { champs[etat.joueurs.indexOf(j)].value = 0; noterManche(j, n, 0); }
    verifierVictoire();
  });
  // Ajouter une ligne : un nombre fixé augmente d'un, un nombre libre gagne une ligne vide
  const ajouter = bouton(t('ajouterManche'), () => {
    if (prevues()) reglerManches($('grille').querySelectorAll('tr.manche').length + 1);
    else ajouterLigne();
  }, { id: 'ajouter-manche' });
  const atteint = finPrevue() && partieFinie() && !(prevues() && n >= prevues());
  $('suite').replaceChildren(...(entamee ? [completer] : []), ...(atteint ? [] : [ajouter]));
}

function ajouterLigne() {
  const corps = $('grille').tBodies[0];
  corps.insertBefore(ligneManche(corps.querySelectorAll('tr.manche').length), corps.lastChild);
}

function reglerManches(valeur) {
  // Vide ou nul : le nombre redevient libre
  etat.nbManches[etat.jeu] = Number.isInteger(valeur) && valeur > 0 ? Math.min(50, valeur) : 0;
  enregistrer(); dessinerGrille();
}

function dessinerManches() {
  const lignes = remplies();
  $('grille').replaceChildren(
    el('thead', {}, el('tr', {}, el('th'), ...etat.joueurs.map(j => el('th', {}, ...(etat.avatars[j] ? [avatar(j)] : []), j)))),
    el('tbody', {}, ...Array.from({ length: lignes }, (_, n) => ligneManche(n)),
      el('tr', { className: 'total' }, el('th', {}, t('total')), ...etat.joueurs.map((_, i) => el('td', { id: `total-${i}` })))));
  const champ = el('input', { id: 'nb-manches', type: 'number', inputMode: 'numeric', min: 1, max: 50, value: prevues() || '', placeholder: t('libre') });
  champ.addEventListener('change', () => reglerManches(Number(champ.value)));
  $('options').className = 'rangee';
  const fin = finPrevue();
  const champFin = el('input', { id: 'fin-partie', type: 'number', inputMode: 'numeric', min: 1, value: fin?.valeur ?? '', placeholder: t('libre') });
  champFin.addEventListener('change', () => {
    const v = Number(champFin.value);
    etat.fins[etat.jeu] = Number.isInteger(v) && v > 0 ? v : 0; enregistrer(); dessinerGrille();
  });
  const sens = bouton(t(sensVictoire() === 'min' ? 'gagneBas' : 'gagneHaut'), () => {
    etat.victoires[etat.jeu] = sensVictoire() === 'min' ? 'max' : 'min'; enregistrer(); dessinerGrille();
  }, { id: 'sens' });
  $('options').replaceChildren(el('label', { className: 'nb-manches' }, t('nombreManchesCourt'), champ),
    el('label', { className: 'nb-manches' }, t(fin?.depasse ? 'finAuDela' : 'finA'), champFin), sens);
  majManches();
}

// ---------- Victoire ----------
// Du premier au dernier ; les ex æquo partagent leur rang (1, 2, 2, 4). lignes : déjà triées, avec de quoi les comparer
const ranger = lignes => lignes.map(l => ({ nom: l.nom, total: l.total, rang: 1 + lignes.findIndex(x => x.total === l.total && x.departage === l.departage) }));

// { gagnants, titre, detail, classement } quand on peut désigner un vainqueur ; termine indique si la partie est finie d'elle-même
let etaitFinie = false;

function resultatFinal() {
  const joueurs = etat.joueurs, score = fiche().score;
  if (!joueurs.length) return null;
  let gagnants, detail, termine, classement = [];
  if (score.mode === 'cooperatif') {
    if (etat.scores[etat.jeu].issue !== 'victoire') return null;
    [gagnants, detail, termine] = [[...joueurs], t('fin_victoire'), true];
  } else if (score.manches) {
    if (!remplies()) return null;
    const totaux = joueurs.map(totalManches);
    const meilleur = sensVictoire() === 'min' ? Math.min(...totaux) : Math.max(...totaux);
    [gagnants, detail, termine] = [joueurs.filter((_, i) => totaux[i] === meilleur), t('points', { n: meilleur }), partieFinie()];
    const sens = sensVictoire() === 'min' ? 1 : -1;
    classement = ranger(joueurs.map((nom, i) => ({ nom, total: totaux[i] })).sort((a, b) => sens * (a.total - b.total)));
  } else {
    if (!joueurs.some(j => Object.keys(etat.scores[etat.jeu][j] ?? {}).length)) return null;
    const lignes = classer(fiche(), saisiesPourCalcul()), premiers = lignes.filter(l => l.gagnant);
    [gagnants, detail] = [premiers.map(l => joueurs[l.joueur]), t('points', { n: premiers[0].total })];
    classement = ranger(lignes.map(l => ({ nom: joueurs[l.joueur], total: l.total, departage: l.departage })));
    termine = obligatoires().length > 0 && grilleComplete();
  }
  const titre = t(score.mode !== 'cooperatif' && gagnants.length > 1 ? 'feteEgalite' : 'feteVictoire');
  return { gagnants, titre, detail, termine, classement };
}

function feter(r) {
  try { son ??= new AudioContext(); son.resume(); } catch { /* son indisponible */ }
  carillon([523, 659, 784, 1047]);
  try { navigator.vibrate?.([120, 80, 120, 80, 300]); } catch { /* vibration refusée */ }
  feterVictoire({ titre: r.titre, detail: r.detail, fermer: t('fermer'), joueurs: r.gagnants.map(nom => ({ nom, avatar: avatar(nom) })),
    // Inutile seul ou quand tout le monde est premier
    classement: r.classement.some(l => l.rang > 1) ? r.classement.map(l => ({ ...l, avatar: avatar(l.nom), total: t('points', { n: l.total }) })) : [], titreClassement: t('classement') });
}

// Le bouton reste proposé pour les jeux sans fin prévue, et pour revoir l'annonce
function montrerBoutonFete() { $('feter').hidden = !resultatFinal(); }

// Après une saisie validée : l'annonce part seule quand la partie vient de se terminer
function verifierVictoire() {
  const r = resultatFinal(), finie = !!r?.termine;
  if (finie && !etaitFinie) feter(r);
  etaitFinie = finie;
}

function dessinerCooperatif() {
  const issue = etat.scores[etat.jeu].issue;
  $('grille').replaceChildren();
  $('options').className = 'rangee';
  $('options').replaceChildren(...['victoire', 'defaite'].map(v => bouton(t(`coop_${v}`), () => {
    etat.scores[etat.jeu].issue = v; enregistrer(); dessinerCooperatif();
    if (v === 'victoire') feter(resultatFinal());
  }, { ariaPressed: String(issue === v), className: 'large' })));
  $('resultat').textContent = issue ? t(`fin_${issue}`) : t('aideCoop');
  montrerBoutonFete();
}

function dessinerGrille() {
  $('suite').replaceChildren();
  etaitFinie = !!resultatFinal()?.termine;
  document.querySelector('.feuille').hidden = fiche().score.mode === 'cooperatif';
  if (fiche().score.mode === 'cooperatif') return dessinerCooperatif();
  if (fiche().score.manches) return dessinerManches();
  $('grille').replaceChildren(
    el('thead', {}, el('tr', {}, el('th'), ...etat.joueurs.map(j => el('th', {}, ...(etat.avatars[j] ? [avatar(j)] : []), j)))),
    el('tbody', {},
      ...lignesFeuille().map(c => el('tr', { className: CALCULEES.includes(c.calcul) ? 'bonus' : '' }, el('th', {}, lib(c.libelle)),
        ...etat.joueurs.map((j, i) => el('td', {}, CALCULEES.includes(c.calcul) ? el('span', { id: `${c.id}-${i}` }) : caseSaisie(c, j))))),
      el('tr', { className: 'total' }, el('th', {}, t('total')), ...etat.joueurs.map((_, i) => el('td', { id: `total-${i}` })))));
  $('options').className = 'rangee';
  $('options').replaceChildren(...(etat.jeu !== 'color-words' ? [] : ['A', 'B'].map(g =>
    bouton(t('grille', { g }), () => { etat.grilleCW = g; enregistrer(); dessinerGrille(); }, { ariaPressed: String(etat.grilleCW === g) }))));
  majTotaux();
}

// ---------- Outils ----------
function razDes() { etat.des.gardes.fill(false); etat.des.lancers = 0; }

function outilDes() {
  preparerDes();
  const d = etat.des, acc = accessoire('de'), limite = acc.lancers ?? Infinity;
  const des = d.valeurs.map((v, i) => bouton('', () => { d.gardes[i] = !d.gardes[i]; enregistrer(); dessinerOutils(); },
    { className: 'de', ariaPressed: String(d.gardes[i]), disabled: !d.lancers, ariaLabel: t('de', { n: i + 1, v: typeof v === 'string' ? t(`face_${v}`) : v }) + (d.gardes[i] ? t('garde') : '') }));
  des.forEach((b, i) => { b.dataset.valeur = d.valeurs[i]; b.append(faceDe(acc, d.valeurs[i])); });
  const zone = el('div', { className: 'outil' }, el('h2', {}, t('des')), el('div', { className: 'des' }, ...des),
    el('div', { className: 'rangee' },
      bouton(d.lancers >= limite ? t('plusDeLancer') : limite === Infinity ? t('lancerLibre') : t('lancer', { n: d.lancers + 1 }), jeter, { id: 'jet', className: 'plein', disabled: d.lancers >= limite }),
      bouton(t('tourSuivant'), () => { razDes(); enregistrer(); dessinerOutils(); })),
    el('p', {}, t('aideDes')), reglageDes(acc));
  if (window.DeviceMotionEvent) {
    zone.append(el('p', {}, bouton(t(secousse === 'active' ? 'secousseActive' : 'secouer'), basculerSecousse,
      { id: 'secousse', ariaPressed: String(secousse === 'active') })));
    if (secousse === 'indisponible') zone.append(el('p', { role: 'status' }, t('sansMouvement')));
  }
  return zone;
}

// Nombre de dés et nombre de faces, propres à ce jeu
function reglageDes(acc) {
  const liste = (id, valeurs, choisie) => {
    const s = el('select', { id }, ...[...new Set([...valeurs, choisie])].sort((a, b) => a - b).map(v => el('option', { value: v }, String(v))));
    s.value = choisie;
    return s;
  };
  const nombre = liste('nb-des', Array.from({ length: 10 }, (_, i) => i + 1), acc.quantite);
  const faces = liste('nb-faces', [2, 3, 4, 5, 6, 8, 10, 12, 20, 24, 30, 100], acc.faces.length);
  for (const s of [nombre, faces]) s.addEventListener('change', () => {
    reglerDes({ quantite: Number(nombre.value), faces: Number(faces.value) }); dessinerOutils();
  });
  // Sans dés, le volet des outils peut disparaître : la page entière est redessinée
  const retirer = bouton(t('retirerDes'), () => { reglerDes({ quantite: 0, faces: acc.faces.length }); dessinerPartie(); });
  const origine = etat.desJeux[etat.jeu] && fiche().accessoires.some(a => a.type === 'de') ? [bouton(t('desOrigine'), () => { reglerDes(null); dessinerOutils(); })] : [];
  return el('div', { className: 'rangee reglage-des' }, el('label', {}, t('nbDes'), nombre), el('label', {}, t('nbFaces'), faces), ...origine, retirer);
}

// Un lancer, déclenché par le bouton ou par une secousse
function jeter() {
  const d = etat.des, acc = accessoire('de');
  if (!acc || d.lancers >= (acc.lancers ?? Infinity)) return;
  const tirage = lancer(acc);
  d.valeurs = d.valeurs.map((v, i) => d.gardes[i] ? v : tirage[i]);
  d.lancers++; enregistrer(); dessinerOutils();
  // Seuls les dés libres roulent : les dés gardés restent posés
  document.querySelectorAll('#volet-outils .de').forEach((b, i) => {
    if (!d.gardes[i]) animerDe(b, { faces: acc.faces, delai: i * 40, rendre: v => faceDe(acc, v) });
  });
}
// Des points jusqu'à 6 faces, un nombre au-delà
const faceDe = (acc, v) => typeof v === 'string' ? el('span', { className: 'face symbole' }, t(`face_${v}`))
  : acc.faces.length <= 6 ? face(v) : el('span', { className: 'face chiffre' }, String(v));

// Deux variations brusques rapprochées font une secousse ; une pause évite les lancers en rafale
function mouvement(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  recu = true;
  const p = precedent;
  precedent = { x: a.x, y: a.y, z: a.z };
  if (!p || Math.abs(a.x - p.x) + Math.abs(a.y - p.y) + Math.abs(a.z - p.z) < 22) return;
  const maintenant = Date.now();
  chocs = [...chocs.filter(x => maintenant - x < 500), maintenant];
  if (chocs.length < 2 || maintenant - dernierJet < 1200 || volet !== 'outils') return;
  chocs = []; dernierJet = maintenant;
  jeter();
}

function couperSecousse(motif) {
  removeEventListener('devicemotion', mouvement);
  secousse = motif; precedent = null; chocs = [];
}

async function basculerSecousse() {
  if (secousse === 'active') { couperSecousse('inactive'); return dessinerOutils(); }
  try {
    // Dans une page Claude, l'autorisation passe d'abord par l'hôte, qui peut recharger la page
    if (window.claude?.use) await (await window.claude.use('permissions'))?.request(['motion']);
    // iOS demande en plus son propre accord
    if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw new Error('refusé');
  } catch { couperSecousse('indisponible'); return dessinerOutils(); }
  recu = false; secousse = 'active';
  addEventListener('devicemotion', mouvement);
  dessinerOutils();
  // Sans aucune mesure au bout d'une seconde et demie, le capteur est absent ou bloqué
  setTimeout(() => { if (secousse === 'active' && !recu) { couperSecousse('indisponible'); dessinerOutils(); } }, 1500);
}

// Notes rondes, qui montent et s'éteignent en douceur
function carillon(notes) {
  if (!son) return;
  notes.forEach((frequence, i) => {
    const o = son.createOscillator(), volume = son.createGain(), depart = son.currentTime + i * .28;
    o.type = 'sine'; o.frequency.value = frequence;
    volume.gain.setValueAtTime(.0001, depart);
    volume.gain.exponentialRampToValueAtTime(.16, depart + .06);
    volume.gain.exponentialRampToValueAtTime(.0001, depart + 1.3);
    o.connect(volume); volume.connect(son.destination); o.start(depart); o.stop(depart + 1.35);
  });
}

function biper() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* vibration refusée */ }
  if (!son) return;
  const o = son.createOscillator();
  o.frequency.value = 880; o.connect(son.destination); o.start(); o.stop(son.currentTime + .6);
}

function arreterSablier() { clearInterval(minuterie); minuterie = null; }

// Le temps se mesure sur l'horloge : il reste juste si l'écran passe en arrière-plan
function battre() {
  const avant = restant, total = (accessoire('sablier')?.secondes ?? 0) * 1000;
  restant = Math.max(0, finSablier - Date.now());
  const franchi = seuil => avant > seuil && restant <= seuil && restant > 0;
  if (!restant) { arreterSablier(); biper(); }
  // Une note à la moitié, deux à dix secondes ; sur un sablier très court, seul le dernier rappel sonne
  else if (total > 10000 && franchi(10000)) carillon([659, 784]);
  else if (total > 20000 && franchi(total / 2)) carillon([523]);
  afficherSablier();
}

function outilSablier(acc) {
  const total = acc.secondes * 1000;
  restant ??= total;
  const temps = el('div', { className: 'temps', role: 'timer' });
  const verre = creerSablier();
  const marche = bouton('', () => {
    if (minuterie) { restant = Math.max(0, finSablier - Date.now()); arreterSablier(); }
    else {
      try { son ??= new AudioContext(); son.resume(); } catch { /* son indisponible */ }
      finSablier = Date.now() + restant; minuterie = setInterval(battre, 200);
    }
    afficherSablier();
  }, { id: 'marche', className: 'plein' });
  afficherSablier = () => {
    const s = Math.ceil(restant / 1000);
    temps.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    verre.maj(restant / total, !!minuterie);
    temps.classList.toggle('fini', restant === 0);
    marche.textContent = t(minuterie ? 'pause' : 'demarrer');
    marche.disabled = restant === 0;
  };
  afficherSablier();
  return el('div', { className: 'outil' }, el('h2', {}, t('sablier', { n: acc.secondes })), verre.noeud, temps,
    el('div', { className: 'rangee' }, marche, bouton(t('retourner'), () => { arreterSablier(); restant = total; afficherSablier(); verre.retourner(); })));
}

function outilPremier() {
  return el('div', { className: 'outil' }, el('h2', {}, t('premier')),
    ...(etat.joueurs.includes(premier) ? [el('div', { className: 'tire', role: 'status' }, premier)] : []),
    bouton(t('tirer'), () => { premier = etat.joueurs[auHasard(etat.joueurs.length)]; dessinerOutils(); }, { id: 'tirer' }));
}

function ajouterCartes(numeros) {
  cartes = [...new Set([...cartes, ...numeros])].sort((a, b) => a - b);
}

function outilCartes(acc) {
  if (!etat.joueurs.includes(pourQui)) pourQui = etat.joueurs[0];
  const choix = el('select', { id: 'pour-qui' }, ...etat.joueurs.map(j => el('option', { value: j }, j)));
  choix.value = pourQui;
  choix.addEventListener('change', () => { pourQui = choix.value; cartes = []; messageCartes = ''; dessinerOutils(); });
  const numero = el('input', { type: 'number', min: 1, max: acc.max, inputMode: 'numeric', id: 'numero', placeholder: t('numero'), ariaLabel: t('numero') });
  const saisie = el('form', { className: 'rangee' }, numero, el('button', {}, t('ajouterCarte')));
  saisie.addEventListener('submit', e => {
    e.preventDefault();
    const n = Number(numero.value);
    if (!Number.isInteger(n) || n < 1 || n > acc.max) return;
    ajouterCartes([n]); messageCartes = ''; dessinerOutils(); $('numero').focus();
  });
  const tetes = cartes.reduce((a, n) => a + tetesDeBoeuf(n), 0), manche = mancheCourante();
  return el('div', { className: 'outil' }, el('h2', {}, t('compter')),
    el('p', {}, el('label', {}, `${t('pourQui')} `, choix)),
    ...(messageCartes ? [el('p', { role: 'status' }, messageCartes)] : []),
    el('div', { className: 'cartes' }, ...cartes.map(n => bouton(String(n), () => { cartes = cartes.filter(x => x !== n); dessinerOutils(); },
      { className: 'jeton', ariaLabel: t('retirer', { nom: n }) }))),
    saisie,
    el('div', { className: 'tire', id: 'bilan' }, t('bilan', { cartes: cartes.length, tetes })),
    bouton(t('inscrire', { n: manche + 1 }), () => {
      noterManche(pourQui, manche, tetes);
      messageCartes = t('inscrit', { tetes, n: manche + 1, nom: pourQui });
      cartes = []; pourQui = etat.joueurs[(etat.joueurs.indexOf(pourQui) + 1) % etat.joueurs.length];
      dessinerGrille(); dessinerOutils();
    }, { id: 'inscrire', className: 'plein', disabled: !cartes.length || partieFinie() }));
}

function dessinerOutils() {
  const sablier = accessoire('sablier');
  $('volet-outils').replaceChildren(
    ...(accessoire('compte_cartes') ? [outilCartes(accessoire('compte_cartes'))] : []),
    ...(accessoire('de') ? [outilDes()] : []),
    ...(sablier ? [outilSablier(sablier)] : []),
    ...(accessoire('premier_joueur') && etat.joueurs.length > 1 ? [outilPremier()] : []));
}

// Les boîtes de dialogue sont évitées : un second appui confirme
function confirmer(b, question, action) {
  if (b.dataset.arme) { delete b.dataset.arme; return action(); }
  const texte = b.textContent;
  b.dataset.arme = '1'; b.textContent = question;
  setTimeout(() => { delete b.dataset.arme; b.textContent = texte; }, 3000);
}

// ---------- Démarrage ----------
$('ajout').addEventListener('submit', e => {
  e.preventDefault();
  if (ajouterJoueur($('nom').value.trim())) $('nom').value = '';
});
$('nouveau').addEventListener('click', () => ouvrirFormulaire());
$('cherche-jeu').addEventListener('input', dessinerJeux);
for (const id of ['mes-joueurs', 'regler-joueurs']) $(id).addEventListener('click', () => ouvrirProfils());
$('ajout-profil').addEventListener('submit', e => {
  e.preventDefault();
  const nom = $('nom-profil').value.trim();
  if (!nom) return;
  // Un joueur de la partie en cours peut aussi être mémorisé d'ici
  if (etat.profils.includes(nom) || nom in {}) { $('etat-profil').textContent = t('nomPris'); return; }
  etat.profils.push(nom); $('nom-profil').value = ''; $('etat-profil').textContent = ''; enregistrer(); dessinerProfils();
});
$('fiche-perso').addEventListener('submit', enregistrerJeu);
$('fiche-perso').addEventListener('change', ajusterFormulaire);
$('j-nom').addEventListener('input', proposer);
$('j-nom').addEventListener('change', () => { if (!edite) appliquerRegle(); });
$('j-nom').addEventListener('keydown', e => { if (e.key === 'Escape') montrerPropositions([]); });
for (const c of ['a-photo', 'a-image']) $(c).addEventListener('change', e => reprendreImage(e.target));
for (const i of [1, 2, 3]) $(`c${i}`).addEventListener('input', () => regler({ couleurs: [1, 2, 3].map(n => $(`c${n}`).value) }));
$('a-origine').addEventListener('click', () => { oublierApparence(etat.cible); enregistrer(); $('etat-image').textContent = ''; habiller(etat.cible); dessinerApparence(); });
$('apparence-accueil').addEventListener('click', () => ouvrirApparence(ACCUEIL));
$('commencer').addEventListener('click', ouvrirFeuille);
for (const b of document.querySelectorAll('.retour')) b.addEventListener('click', reculer);
$('effacer').addEventListener('click', e => confirmer(e.currentTarget, t('confirmerEffacement'), () => {
  etat.scores[etat.jeu] = {}; cartes = []; messageCartes = ''; razDes(); enregistrer(); dessinerPartie();
  $('effacer').textContent = t('effacer');
}));
// Le doigt fait défiler les volets : l'onglet actif suit
$('volets').addEventListener('scroll', () => {
  const zone = $('volets');
  if (!zone.clientWidth) return;
  const nom = volets()[Math.round(zone.scrollLeft / zone.clientWidth)];
  if (nom && nom !== volet) { volet = nom; majOnglets(); }
}, { passive: true });
addEventListener('resize', () => { if (!$('ecran-partie').hidden && !document.activeElement?.matches('input, select')) montrerVolet(volet, false); });
// « change » attend la fin de la saisie : taper « 12 » n'annonce rien au premier chiffre
$('grille').addEventListener('change', verifierVictoire);
$('feter').addEventListener('click', () => { const r = resultatFinal(); if (r) feter(r); });
addEventListener('hashchange', afficher);
// Safari ignore le réglage de la page : le pincement est aussi refusé ici
addEventListener('gesturestart', e => e.preventDefault());

try { etat = { ...etat, ...JSON.parse(localStorage.getItem(CLE) ?? localStorage.getItem(ANCIENNE_CLE)) }; } catch { /* première visite */ }
// Une sauvegarde plus ancienne ne connaît pas tous les jeux
etat.perso ??= {};
etat.apparences ??= {};
etat.nbManches ??= {};
etat.fins ??= {};
etat.avatars ??= {};
// Sauvegarde d'avant les parties par jeu : les joueurs se retrouvent dans les scores
etat.parties ??= Object.fromEntries(Object.entries(etat.scores)
  .map(([id, s]) => [id, id === etat.jeu && etat.joueurs.length ? [...etat.joueurs] : Object.keys(s).filter(k => k !== 'issue')])
  .filter(([id, j]) => j.length && Object.keys(etat.scores[id]).length));
etat.victoires ??= {};
migrer(etat);
for (const id of listeJeux()) etat.scores[id] ??= {};
afficher();
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]'))
  navigator.serviceWorker.register('sw.js').catch(() => {});
