// Animations LudoKit : sablier dessiné en SVG et lancer de dés. Aucun import.

const ANIM_NS = 'http://www.w3.org/2000/svg';
const animSobre = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const animNoeud = (balise, attrs = {}, ...enfants) => {
  const n = document.createElementNS(ANIM_NS, balise);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...enfants);
  return n;
};

// ---------- Sablier ----------
// Verre : col à y = 80, chaque ampoule haute de 58 ; u va de 0 (col) à 1 (bouchon)
const ANIM_COL = 80, ANIM_H = 58, ANIM_PLEIN = .84;
const animDemi = u => { const s = Math.min(1, u / .72); return 4.5 + 29.5 * s * s * (3 - 2 * s); };

// Surface cumulée d'une ampoule depuis le col, pour que le volume de sable se conserve
const ANIM_PAS = 100;
const ANIM_AIRES = [0];
for (let i = 1; i <= ANIM_PAS; i++) ANIM_AIRES.push(ANIM_AIRES[i - 1] + animDemi((i - .5) / ANIM_PAS));
const animHauteur = aire => {
  const i = ANIM_AIRES.findIndex(a => a >= aire);
  if (i < 0) return 1;
  return i === 0 ? 0 : (i - 1 + (aire - ANIM_AIRES[i - 1]) / (ANIM_AIRES[i] - ANIM_AIRES[i - 1])) / ANIM_PAS;
};
const ANIM_SABLE = ANIM_AIRES[Math.round(ANIM_PLEIN * ANIM_PAS)];

const animF = n => +n.toFixed(1);
// Bord du verre entre deux hauteurs ; sens = -1 en haut, +1 en bas ; marge = retrait vers l'intérieur
const animBord = (cote, sens, de, a, marge) => Array.from({ length: 17 }, (_, i) => {
  const u = de + (a - de) * i / 16;
  return `${animF(60 + cote * (animDemi(u) - marge))} ${animF(ANIM_COL + sens * u * ANIM_H)}`;
}).join('L');
const animVerre = () => `M${animBord(-1, -1, 1, 0, 0)}L${animBord(-1, 1, 0, 1, 0)}L${animBord(1, 1, 1, 0, 0)}L${animBord(1, -1, 0, 1, 0)}Z`;

// Sable du haut : du col jusqu'au niveau u, avec un creux quand il coule
function animSableHaut(u, creux) {
  if (u <= .02) return '';
  const w = animDemi(u) - 3, y = ANIM_COL - u * ANIM_H;
  const fond = Math.min(creux, u * ANIM_H * .6);
  return `M${animBord(-1, -1, u, 0, 3)}L${animBord(1, -1, 0, u, 3)}Q60 ${animF(y + 2 * fond)} ${animF(60 - w)} ${animF(y)}Z`;
}
// Sable du bas : du fond jusqu'au niveau u (compté depuis le col), surmonté d'un tas
function animSableBas(u, tas) {
  const w = animDemi(u) - 3, y = ANIM_COL + u * ANIM_H;
  return `M${animBord(-1, 1, u, .98, 3)}L${animBord(1, 1, .98, u, 3)}Q60 ${animF(y - 2 * tas)} ${animF(60 - w)} ${animF(y)}Z`;
}

export function creerSablier() {
  const haut = animNoeud('path', { class: 'sab-sable' });
  const bas = animNoeud('path', { class: 'sab-sable' });
  const filet = animNoeud('path', { class: 'sab-filet' });
  const grains = animNoeud('g', { class: 'sab-grains' },
    ...[[57, 0], [63, .25], [59, .5], [62, .7]].map(([x, d]) => {
      const c = animNoeud('circle', { cx: x, cy: 84, r: 1.9 });
      c.style.animationDelay = `-${d}s`;
      return c;
    }));
  const bouchon = y => animNoeud('g', {},
    animNoeud('rect', { class: 'sab-bois', x: 14, y, width: 92, height: 16, rx: 8 }),
    animNoeud('path', { class: 'sab-reflet', d: `M24 ${y + 5.5}H58` }));
  const corps = animNoeud('g', { class: 'sab-corps' },
    animNoeud('rect', { class: 'sab-montant', x: 18, y: 18, width: 9, height: 124, rx: 4 }),
    animNoeud('rect', { class: 'sab-montant', x: 93, y: 18, width: 9, height: 124, rx: 4 }),
    animNoeud('path', { class: 'sab-verre', d: animVerre() }),
    haut, bas, filet, grains,
    animNoeud('path', { class: 'sab-contour', d: animVerre() }),
    animNoeud('path', { class: 'sab-reflet', d: 'M35 30Q33 46 46 60M35 130Q34 122 37 115' }),
    bouchon(8), bouchon(136));
  // Éclats affichés seulement quand le temps est écoulé
  const eclats = animNoeud('g', { class: 'sab-eclats' },
    ...['M9 54L-7 46', 'M9 80H-11', 'M9 106L-7 114', 'M111 54L127 46', 'M111 80H131', 'M111 106L127 114']
      .flatMap(d => [animNoeud('path', { class: 'sab-eclat-bord', d }), animNoeud('path', { class: 'sab-eclat', d })]));
  const noeud = animNoeud('svg', { viewBox: '-16 0 152 160', class: 'sablier', 'aria-hidden': 'true', focusable: 'false' }, eclats, corps);

  function maj(part, enMarche) {
    const p = Math.min(1, Math.max(0, Number(part) || 0));
    const coule = !!enMarche && p > 0;
    haut.setAttribute('d', p > 0 ? animSableHaut(Math.max(.07, animHauteur(p * ANIM_SABLE)), coule ? 5 : 2 * (p < 1)) : '');
    // En bas, la surface libre se compte depuis le col ; le tas retire un peu de hauteur au niveau plat
    const vide = ANIM_AIRES[ANIM_PAS] - (1 - p) * ANIM_SABLE;
    const tas = 13 * Math.min(1, (1 - p) * 3);
    const u = Math.min(.96, animHauteur(vide) + tas * .45 / ANIM_H);
    bas.setAttribute('d', p < 1 ? animSableBas(u, tas) : '');
    filet.setAttribute('d', coule ? `M60 ${ANIM_COL - 3}V${animF(p < 1 ? ANIM_COL + u * ANIM_H - tas + 2 : ANIM_COL + ANIM_H - 3)}` : '');
    grains.style.setProperty('--chute', `${animF(Math.max(8, (p < 1 ? u * ANIM_H - tas : ANIM_H) - 8))}px`);
    noeud.classList.toggle('coule', coule);
    noeud.classList.toggle('fini', p === 0);
  }

  function retourner() {
    if (animSobre() || !corps.animate) return;
    corps.getAnimations().forEach(a => a.cancel());
    corps.animate([{ transform: 'rotate(-180deg)' }, { transform: 'rotate(8deg)', offset: .8 }, { transform: 'rotate(0deg)' }],
      { duration: 600, easing: 'ease-in-out' });
  }

  maj(1, false);
  return { noeud, maj, retourner };
}

// ---------- Dés ----------
const animLancers = new WeakMap();

export function animerDe(element, { faces, rendre, delai = 0 }) {
  animLancers.get(element)?.(); // un lancer encore en cours est d'abord terminé
  const finale = element.firstElementChild;
  if (!finale || !faces?.length || animSobre() || !element.animate) return;

  const attente = Math.min(200, Math.max(0, delai)), duree = 720;
  const cote = Math.random() < .5 ? -1 : 1;
  let courante = finale, valeur, minuteries = [];
  const montrer = noeud => { courante.replaceWith(noeud); courante = noeud; };
  const defiler = () => {
    // Jamais deux fois de suite la même face
    const choix = faces.length > 1 ? faces.filter(v => v !== valeur) : faces;
    valeur = choix[Math.floor(Math.random() * choix.length)];
    montrer(rendre(valeur));
  };
  const pose = () => montrer(finale);

  defiler();
  for (let t = 70; t < duree * .6; t += 75) minuteries.push(setTimeout(defiler, attente + t));
  minuteries.push(setTimeout(pose, attente + duree * .62));

  const image = (offset, x, y, angle, sx = 1, sy = 1) =>
    ({ offset, transform: `translate(${x * cote}%, ${y}%) rotate(${angle * cote}deg) scale(${sx}, ${sy})` });
  const animation = element.animate([
    image(0, 0, 0, 0),
    image(.25, -14, -55, -150, 1.12, 1.12),
    image(.48, 8, 0, -300, 1.14, .84),
    image(.66, 5, -24, -370),
    image(.82, 0, 0, -360, 1.08, .92),
    image(.91, 0, -6, -360),
    image(1, 0, 0, -360),
  ], { duration: duree, delay: attente, easing: 'ease-in-out' });

  const terminer = () => {
    minuteries.forEach(clearTimeout); minuteries = [];
    pose(); animation.cancel(); animLancers.delete(element);
  };
  animLancers.set(element, terminer);
  animation.finished.then(terminer, () => {});
}
