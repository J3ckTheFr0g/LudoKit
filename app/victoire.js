// Écran de victoire plein écran : trophée, personnes gagnantes et pluie de pièces de jeu. Aucun import.

const VIC_ENCRE = '#2b2140';
const vicSvg = (boite, classe, corps) =>
  `<svg class="${classe}" viewBox="${boite}" aria-hidden="true" focusable="false"><g stroke="${VIC_ENCRE}" stroke-linejoin="round" stroke-linecap="round">${corps}</g></svg>`;

// Coupe souriante, au socle de la couleur du jeu
const VIC_TROPHEE = vicSvg('0 0 120 112', 'vic-trophee',
  '<path d="M32 22H14q-3 32 28 36M88 22h18q3 32-28 36" fill="none" stroke-width="13"/>' +
  '<path d="M32 22H14q-3 32 28 36M88 22h18q3 32-28 36" fill="none" stroke="#ffc93c" stroke-width="5"/>' +
  '<g stroke-width="4.5"><path d="M52 68h16l3 22H49Z" fill="#e9a820"/>' +
  '<path d="M29 12h62q2 62-31 62T29 12Z" fill="#ffd23f"/>' +
  '<rect x="34" y="86" width="52" height="20" rx="5" style="fill:var(--c1,var(--accent))"/></g>' +
  '<path d="M39 22q0 20 7 32" fill="none" stroke="#fff" stroke-width="5"/>' +
  `<g stroke="none" fill="${VIC_ENCRE}"><circle cx="50" cy="34" r="5"/><circle cx="70" cy="34" r="5"/><path d="M47 44h26q-2 15-13 15T47 44Z"/></g>` +
  '<g stroke="none" fill="#fff"><circle cx="52" cy="32" r="1.8"/><circle cx="72" cy="32" r="1.8"/><rect x="48" y="96" width="24" height="3" rx="1.5"/></g>');

const VIC_COURONNE = vicSvg('0 0 64 44', 'vic-couronne',
  '<g stroke-width="4"><path d="M10 40 5 10l16 12L32 4l11 18 16-12-5 30Z" fill="#ffd23f"/></g>' +
  '<g stroke="none" style="fill:var(--c1,var(--accent))"><circle cx="32" cy="29" r="5"/><circle cx="19" cy="31" r="3"/><circle cx="45" cy="31" r="3"/></g>');

// Confettis : dé, pion, carte, jeton, domino et étoile ; « currentColor » donne la teinte de la pièce
const vicPoints = liste => `<g stroke="none" fill="${VIC_ENCRE}">${liste.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7"/>`).join('')}</g>`;
const VIC_PIECES = [
  '<rect x="4" y="4" width="24" height="24" rx="6" fill="currentColor"/>' + vicPoints([[10, 10], [16, 16], [22, 22]]),
  '<path d="M12 14q0 8-6 11v4h20v-4q-6-3-6-11Z" fill="currentColor"/><circle cx="16" cy="9" r="7" fill="currentColor"/>',
  '<rect x="7" y="3" width="18" height="26" rx="4" fill="#fff"/><path d="M16 22l-6-6q0-6 6-2 6-4 6 2Z" fill="currentColor" stroke="none"/>',
  '<circle cx="16" cy="16" r="12" fill="currentColor"/><circle cx="16" cy="16" r="5" fill="none" stroke="#fff" stroke-width="3"/>',
  '<rect x="8" y="2" width="16" height="28" rx="4" fill="currentColor"/><path d="M11 16h10" fill="none"/>' + vicPoints([[16, 9], [13, 23], [19, 23]]),
  '<path d="m16 3 4 8 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1Z" fill="currentColor"/>',
].map(corps => vicSvg('0 0 32 32', '', `<g stroke-width="2.5">${corps}</g>`));
const VIC_TEINTES = ['var(--c1, var(--accent))', 'var(--c2, var(--accent))', '#ffd23f', 'var(--c3, var(--accent))', '#4fd1a5', '#ff6b8b'];

const vicEl = (balise, classe, texte) => {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte) n.textContent = texte;
  return n;
};

// Trente pièces réparties sans hasard : à l'arrêt, elles décorent surtout les bords
function vicPluie() {
  const pluie = vicEl('div', 'vic-pluie');
  pluie.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 30; i++) {
    const piece = vicEl('span', 'vic-piece'), bord = (i * 7) % 15;
    piece.innerHTML = VIC_PIECES[i % VIC_PIECES.length];
    const valeurs = {
      '--x': `${i % 2 ? 1 + bord : 92 - bord}%`, '--y': `${(i * 37) % 97}vh`,
      '--chute-x': `${(i * 53) % 96 - (i % 2 ? 1 + bord : 92 - bord)}vw`,
      '--angle': `${(i * 67) % 80 - 40}deg`, '--tour': `${(i % 2 ? 1 : -1) * (240 + (i * 47) % 360)}deg`,
      '--duree': `${2.6 + (i % 7) * .3}s`, '--attente': `${((i * 11) % 30) / 14}s`,
      '--taille': `${1.3 + (i % 4) * .3}rem`, color: VIC_TEINTES[(i * 5 + (i >> 2)) % VIC_TEINTES.length],
    };
    for (const [nom, valeur] of Object.entries(valeurs)) piece.style.setProperty(nom, valeur);
    pluie.append(piece);
  }
  return pluie;
}

let vicCourant = null;

// Tout le monde, du premier au dernier : la liste défile si la table est grande
function vicClassement(lignes, etiquette) {
  const liste = vicEl('ol', 'vic-classement');
  liste.setAttribute('aria-label', etiquette);
  // Atteignable au clavier pour pouvoir la faire défiler
  liste.tabIndex = 0;
  liste.append(...lignes.map(({ rang, nom, total, avatar }) => {
    const ligne = vicEl('li', rang === 1 ? 'vic-premier' : '');
    ligne.value = rang;
    ligne.append(vicEl('span', 'vic-rang', String(rang)), avatar, vicEl('span', 'vic-qui', nom), vicEl('span', 'vic-total', total));
    return ligne;
  }));
  return liste;
}

export function feterVictoire({ titre, detail, joueurs, fermer, classement = [], titreClassement }) {
  vicCourant?.();
  const origine = document.activeElement;
  const ecran = vicEl('dialog', `victoire ${joueurs.length === 1 ? 'vic-seul' : joueurs.length <= 4 ? 'vic-peu' : 'vic-foule'}${classement.length ? ' vic-classe' : ''}`);
  ecran.setAttribute('aria-modal', 'true');
  ecran.setAttribute('aria-label', [titre, joueurs.map(j => j.nom).join(', '), detail].filter(Boolean).join(' '));

  const rayons = vicEl('div', 'vic-rayons');
  rayons.setAttribute('aria-hidden', 'true');
  const carte = vicEl('div', 'vic-carte');
  carte.innerHTML = VIC_TROPHEE;
  const liste = vicEl('ul', 'vic-joueurs');
  liste.append(...joueurs.map(({ nom, avatar }, i) => {
    const portrait = vicEl('span', 'vic-portrait');
    portrait.innerHTML = VIC_COURONNE;
    portrait.prepend(avatar);
    const ligne = vicEl('li');
    ligne.style.setProperty('--rang', i);
    ligne.append(portrait, vicEl('span', 'vic-nom', nom));
    return ligne;
  }));
  const bouton = vicEl('button', 'plein large vic-fermer', fermer);
  bouton.type = 'button';
  carte.append(vicEl('h2', 'vic-titre', titre), liste, ...(detail ? [vicEl('p', 'vic-detail', detail)] : []), ...(classement.length ? [vicClassement(classement, titreClassement)] : []), bouton);
  ecran.append(rayons, vicPluie(), carte);

  const ouverture = performance.now();
  let ferme = false;
  const clore = () => {
    if (ferme) return;
    ferme = true;
    removeEventListener('hashchange', clore);
    if (ecran.open) ecran.close();
    ecran.remove();
    if (vicCourant === clore) vicCourant = null;
    if (origine?.isConnected) origine.focus({ preventScroll: true });
  };
  bouton.addEventListener('click', clore);
  // Le délai évite qu'un double toucher referme l'écran aussitôt ouvert
  ecran.addEventListener('click', e => { if (!carte.contains(e.target) && performance.now() - ouverture > 500) clore(); });
  ecran.addEventListener('cancel', e => { e.preventDefault(); clore(); });
  ecran.addEventListener('close', clore);
  ecran.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); clore(); } });
  // Le bouton retour du téléphone change l'adresse : l'écran ne doit pas rester par-dessus
  addEventListener('hashchange', clore);

  document.body.append(ecran);
  ecran.showModal();
  bouton.focus({ preventScroll: true });
  vicCourant = clore;
  return clore;
}
