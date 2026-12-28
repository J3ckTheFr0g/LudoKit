// Trois couleurs dominantes d'une image de boîte, sans IA : node outils/couleurs.mjs boite.jpg
// L'image n'est pas conservée ; reporter le résultat dans couleurs.json, où la main a le dernier mot.
import { readFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

// Espace OKLab : les distances y suivent mieux l'œil
const oklab = (r, g, b) => {
  [r, g, b] = [r, g, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122 * r + .5363 * g + .0514 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), c = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
  return [.2105 * l + .7936 * m - .0041 * c, 1.978 * l - 2.4286 * m + .4506 * c, .0259 * l + .7828 * m - .8087 * c];
};
function dominantes(px, largeur, hauteur, bande) {
  const pts = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const y = Math.floor(i / 4 / largeur) / hauteur;
    // La bande du titre compte triple
    const w = bande && y * hauteur >= bande[0] && y * hauteur < bande[1] ? 3 : 1;
    pts.push({ lab: oklab(px[i], px[i + 1], px[i + 2]), rgb: [px[i], px[i + 1], px[i + 2]], w });
  }
  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  const ech = pts.filter((_, i) => i % 37 === 0), centres = [ech[0].lab];
  while (centres.length < 16) centres.push(ech.reduce((m, p) => { const d = Math.min(...centres.map(c => d2(c, p.lab))); return d > m.d ? { d, p: p.lab } : m; }, { d: -1 }).p);
  let groupes;
  for (let tour = 0; tour < 12; tour++) {
    groupes = centres.map(() => ({ lab: [0, 0, 0], rgb: [0, 0, 0], w: 0, haut: 0 }));
    for (const p of pts) {
      let k = 0, best = Infinity;
      centres.forEach((c, i) => { const d = d2(c, p.lab); if (d < best) { best = d; k = i; } });
      const g = groupes[k];
      for (let j = 0; j < 3; j++) { g.lab[j] += p.lab[j] * p.w; g.rgb[j] += p.rgb[j] * p.w; }
      g.w += p.w; if (p.w === 3) g.haut++;
    }
    groupes.forEach((g, i) => { if (g.w) centres[i] = g.lab.map(v => v / g.w); });
  }
  const total = pts.reduce((t, p) => t + p.w, 0);
  const chroma = l => Math.hypot(l[1], l[2]), angle = l => Math.atan2(l[2], l[1]) * 180 / Math.PI;
  // Familles : les nuances d'une même teinte s'additionnent ; noirs, blancs et gris neutres forment les leurs
  const familles = [];
  for (const g of groupes.filter(g => g.w).sort((x, y) => y.w - x.w)) {
    const lab = g.lab.map(v => v / g.w), teintee = chroma(lab) > .02 && lab[0] > .25 && lab[0] < .92;
    const cle = f => f.teintee === teintee && (teintee ? Math.abs((angle(lab) - f.angle + 540) % 360 - 180) < 30 : Math.abs(lab[0] - f.L) < .25);
    let f = familles.find(cle);
    if (!f) familles.push(f = { haut: 0, teintee, angle: angle(lab), L: lab[0], w: 0, rgb: [0, 0, 0], poids: 0 });
    f.w += g.w; f.haut += g.haut;
    // La couleur affichée penche vers les tons moyens et francs de la famille, plutôt que vers leur moyenne terne
    const p = g.w * (.02 + chroma(lab)) * Math.max(.1, 1 - Math.abs(lab[0] - .6) * 2);
    for (let j = 0; j < 3; j++) f.rgb[j] += g.rgb[j] / g.w * p;
    f.poids += p;
  }
  return familles.map(f => ({ rgb: f.rgb.map(v => Math.round(v / f.poids)), part: f.w / total, haut: f.haut, teintee: f.teintee, note: f.w / total * (f.teintee ? 1 : .35) }))
    .sort((x, y) => y.note - x.note).slice(0, 3)
    .sort((x, y) => (y.teintee - x.teintee) || y.haut - x.haut);
}

// Retire les marges blanches autour de la boîte
function rogner({ data, width, height }) {
  const blanc = (x, y) => { const i = (y * width + x) * 4; return data[i + 3] < 200 || Math.min(data[i], data[i + 1], data[i + 2]) > 242; };
  const pleine = (n, f) => { let c = 0; for (let k = 0; k < n; k++) if (!f(k)) c++; return c > n * .03; };
  let g = 0, d = width - 1, h = 0, b = height - 1;
  while (g < d && !pleine(height, y => blanc(g, y))) g++;
  while (d > g && !pleine(height, y => blanc(d, y))) d--;
  while (h < b && !pleine(width, x => blanc(x, h))) h++;
  while (b > h && !pleine(width, x => blanc(x, b))) b--;
  const l = d - g + 1, t = b - h + 1, sortie = new Uint8Array(l * t * 4);
  for (let y = 0; y < t; y++) sortie.set(data.subarray(((y + h) * width + g) * 4, ((y + h) * width + d + 1) * 4), y * l * 4);
  return { data: sortie, width: l, height: t };
}

// Repérage du titre : la bande horizontale la plus riche en contrastes francs
function bandeTitre({ data, width, height }) {
  const L = (x, y) => { const i = (y * width + x) * 4; return .299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2]; };
  const lignes = Array.from({ length: height }, (_, y) => { let n = 0; for (let x = 1; x < width; x++) if (Math.abs(L(x, y) - L(x - 1, y)) > 60) n++; return n / width; });
  const taille = Math.round(height * .22);
  let debut = 0, score = -1;
  // Les 8 % du bas portent les logos d'éditeur ; le haut est un peu favorisé
  for (let y = 0; y + taille <= height * .92; y++) {
    const v = lignes.slice(y, y + taille).reduce((a, b) => a + b, 0) * (1 - .35 * y / height);
    if (v > score) { score = v; debut = y; }
  }
  return [debut, debut + taille];
}

const buf = readFileSync(process.argv[2]);
const img = rogner(buf[0] === 0x89 ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true }));
console.log(JSON.stringify(dominantes(img.data, img.width, img.height, bandeTitre(img)).map(c => '#' + c.rgb.map(v => v.toString(16).padStart(2, '0')).join(''))));
