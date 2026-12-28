// Lecture des numéros de cartes sur une photo, entièrement sur l'appareil (Tesseract, sans IA générative)
const DOSSIER = 'vendor';
let lecteur = null;

const charger = src => new Promise((ok, echec) => {
  const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => { s.remove(); echec(new Error('lecteur absent')); } });
  document.head.append(s);
});

async function preparer() {
  if (!window.Tesseract) await charger(`${DOSSIER}/tesseract.min.js`);
  const base = new URL(`${DOSSIER}/`, location.href).href;
  const w = await window.Tesseract.createWorker('eng', 1, { workerPath: `${base}worker.min.js`, corePath: base.slice(0, -1), langPath: base.slice(0, -1) });
  // Texte épars, chiffres seulement
  await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '0123456789' });
  return w;
}

const toile = (l, h) => Object.assign(document.createElement('canvas'), { width: Math.round(l), height: Math.round(h) });

// Repère les cartes : de grandes zones claires, plus claires que la table (seuil d'Otsu)
function zonesClaires(image) {
  const k = 400 / Math.max(image.width, image.height), petite = toile(image.width * k, image.height * k);
  const ctx = petite.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, petite.width, petite.height);
  const { data } = ctx.getImageData(0, 0, petite.width, petite.height), l = petite.width, total = l * petite.height;
  const gris = Uint8Array.from({ length: total }, (_, i) => .299 * data[4 * i] + .587 * data[4 * i + 1] + .114 * data[4 * i + 2]);
  const histo = new Array(256).fill(0);
  for (const g of gris) histo[g]++;
  const somme = histo.reduce((t, n, g) => t + n * g, 0);
  let seuil = 128, meilleur = 0;
  for (let t = 0, n = 0, s = 0; t < 255; t++) {
    n += histo[t]; s += t * histo[t];
    if (!n || n === total) continue;
    const v = n * (total - n) * (s / n - (somme - s) / (total - n)) ** 2;
    if (v > meilleur) { meilleur = v; seuil = t; }
  }
  const vu = new Uint8Array(total), zones = [];
  for (let depart = 0; depart < total; depart++) {
    if (vu[depart] || gris[depart] <= seuil) continue;
    const pile = [depart];
    let x0 = l, x1 = 0, y0 = petite.height, y1 = 0;
    vu[depart] = 1;
    while (pile.length) {
      const i = pile.pop(), x = i % l, y = (i - x) / l;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const j of [x > 0 ? i - 1 : -1, x < l - 1 ? i + 1 : -1, i - l, i + l])
        if (j >= 0 && j < total && !vu[j] && gris[j] > seuil) { vu[j] = 1; pile.push(j); }
    }
    const zl = x1 - x0 + 1, zh = y1 - y0 + 1;
    if (zl * zh > total * .008 && Math.min(zl, zh) > 20) zones.push([x0 / k, y0 / k, zl / k, zh / k]);
  }
  return zones.slice(0, 30);
}

// Découpe une zone en gris, à une largeur confortable pour la lecture ; une marge évite les bords de la carte
function extrait(image, [x, y, l, h]) {
  const k = Math.min(3, 700 / Math.max(l, h)), c = toile(l * k + 40, h * k + 40), ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.filter = 'grayscale(1) contrast(1.4)';
  const mx = l * .03, my = h * .02;
  ctx.drawImage(image, x + mx, y + my, l - 2 * mx, h - 2 * my, 20, 20, l * k, h * k);
  return c;
}

// Chaque carte est unique : un numéro lu plusieurs fois (coins et centre) ne compte qu'une fois
export async function lireCartes(fichier, max = 104) {
  lecteur ??= preparer().catch(e => { lecteur = null; throw e; });
  const w = await lecteur, image = await createImageBitmap(fichier), trouves = new Set();
  const lire = async c => {
    const { data } = await w.recognize(c, {}, { blocks: true });
    let lus = 0;
    for (const bloc of data.blocks ?? [])
      for (const p of bloc.paragraphs) for (const l of p.lines) for (const m of l.words) {
        const n = Number(m.text.trim());
        if (m.confidence >= 60 && Number.isInteger(n) && n >= 1 && n <= max) { trouves.add(n); lus++; }
      }
    return lus;
  };
  const zones = zonesClaires(image);
  // Sans carte repérée (table claire), l'image entière est lue
  for (const [x, y, l, h] of zones.length ? zones : [[0, 0, image.width, image.height]]) {
    if (await lire(extrait(image, [x, y, l, h]))) continue;
    // Un chiffre seul échappe à la lecture de texte épars : on relit le centre comme un mot unique
    await w.setParameters({ tessedit_pageseg_mode: '8' });
    await lire(extrait(image, [x + l * .2, y + h * .25, l * .6, h * .5]));
    await w.setParameters({ tessedit_pageseg_mode: '11' });
  }
  return [...trouves].sort((a, b) => a - b);
}
