// Lecture des numéros de cartes sur une photo, entièrement sur l'appareil (Tesseract, sans IA générative)
import { encre, taches, nombres, vignette, orientations, retenir } from './chiffres.js';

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
  // Un mot à la fois, chiffres seulement
  await w.setParameters({ tessedit_pageseg_mode: '8', tessedit_char_whitelist: '0123456789' });
  return w;
}

const toile = (l, h) => Object.assign(document.createElement('canvas'), { width: Math.round(l), height: Math.round(h) });

// La photo est réduite à 1800 points : assez fin pour les coins, et les trames d'écran s'atténuent
async function pixels(fichier) {
  const image = await createImageBitmap(fichier), k = Math.min(1, 1800 / Math.max(image.width, image.height));
  const c = toile(image.width * k, image.height * k), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}

async function lireVignette(w, { data, width, height }) {
  const c = toile(width, height);
  c.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
  const { data: lu } = await w.recognize(c);
  return { n: Number(lu.text.trim() || NaN), confiance: lu.confidence };
}

// Chaque carte est unique : un numéro lu plusieurs fois (coins et centre) ne compte qu'une fois
export async function lireCartes(fichier, max = 104) {
  lecteur ??= preparer().catch(e => { lecteur = null; throw e; });
  const w = await lecteur, image = await pixels(fichier), lectures = [];
  // Deux seuils : le plus fin rattrape les chiffres pâles, le plus franc sépare ceux qui se touchent
  for (const ecart of [30, 55]) {
    const groupes = nombres(taches(encre(image, ecart), image.width, image.height), Math.max(image.width, image.height));
    for (const g of groupes.slice(0, 250)) {
      let mieux = { confiance: 0 };
      for (const angle of orientations(g)) {
        // À l'envers, 68 se lit 89 : une lecture retournée doit être nettement plus sûre
        const lu = await lireVignette(w, vignette(g, image.width, angle));
        const handicap = Math.abs(angle) > 1.6 ? 8 : 0;
        if (lu.n >= 1 && lu.n <= max && lu.confiance - handicap > mieux.confiance) mieux = { ...lu, confiance: lu.confiance - handicap, angle };
      }
      if (mieux.n) lectures.push({ ...mieux, h: g[0].h, x: g[0].x0, y: g[0].y0 });
    }
  }
  return retenir(lectures, max);
}
