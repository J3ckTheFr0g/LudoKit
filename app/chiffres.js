// Repère les nombres imprimés sur des cartes, quel que soit le fond. Calculs purs sur des pixels { data, width, height }.

// Seuil local : est « encre » un pixel nettement plus sombre que son voisinage, ce qui absorbe ombres et fond
export function encre({ data, width: l, height: h }, ecart = 40) {
  const gris = new Float32Array(l * h), somme = new Float64Array((l + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let ligne = 0;
    for (let x = 0; x < l; x++) {
      const i = y * l + x;
      gris[i] = .299 * data[4 * i] + .587 * data[4 * i + 1] + .114 * data[4 * i + 2];
      ligne += gris[i];
      somme[(y + 1) * (l + 1) + x + 1] = somme[y * (l + 1) + x + 1] + ligne;
    }
  }
  const r = Math.round(Math.max(l, h) / 40), masque = new Uint8Array(l * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(l, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    const moyenne = (somme[y1 * (l + 1) + x1] - somme[y0 * (l + 1) + x1] - somme[y1 * (l + 1) + x0] + somme[y0 * (l + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    if (gris[y * l + x] < moyenne - ecart) masque[y * l + x] = 1;
  }
  return masque;
}

// Taches d'encre d'un seul tenant
export function taches(masque, l, h) {
  const vu = new Uint8Array(l * h), liste = [];
  for (let depart = 0; depart < l * h; depart++) {
    if (!masque[depart] || vu[depart]) continue;
    const pixels = [depart];
    let x0 = l, x1 = 0, y0 = h, y1 = 0;
    vu[depart] = 1;
    for (let k = 0; k < pixels.length; k++) {
      const i = pixels[k], x = i % l, y = (i - x) / l;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx, v = y + dy, j = v * l + u;
        if (u >= 0 && u < l && v >= 0 && v < h && masque[j] && !vu[j]) { vu[j] = 1; pixels.push(j); }
      }
    }
    liste.push({ x0, y0, l: x1 - x0 + 1, h: y1 - y0 + 1, pixels });
  }
  return liste;
}

// Assemble les taches qui ont la taille et l'alignement de chiffres voisins (un à trois)
export function nombres(liste, cote) {
  const chiffres = liste.filter(t => t.h >= cote * .016 && t.h <= cote * .14 && t.l >= t.h * .15 && t.l <= t.h * 1.3
    && t.pixels.length > t.l * t.h * .2).sort((a, b) => a.x0 - b.x0);
  const pris = new Set(), groupes = [];
  for (const premier of chiffres) {
    if (pris.has(premier)) continue;
    const groupe = [premier];
    pris.add(premier);
    for (const t of chiffres) {
      const d = groupe[groupe.length - 1];
      if (groupe.length === 3 || pris.has(t)) continue;
      const vide = t.x0 - (d.x0 + d.l);
      if (vide > -d.h * .15 && vide < d.h * .45 && t.h > d.h * .75 && t.h < d.h * 1.33 && Math.abs(t.y0 + t.h / 2 - d.y0 - d.h / 2) < d.h * .45) { groupe.push(t); pris.add(t); }
    }
    groupes.push(groupe);
  }
  return groupes;
}

// Inclinaison d'un nombre, d'après l'alignement des centres de ses chiffres extrêmes (radians)
export function inclinaison(groupe) {
  if (groupe.length < 2) return 0;
  const p = groupe[0], d = groupe[groupe.length - 1];
  return Math.atan2(d.y0 + d.h / 2 - p.y0 - p.h / 2, d.x0 + d.l / 2 - p.x0 - p.l / 2);
}

// Image d'un nombre seul, noir sur blanc, tournée de `angle` radians
export function vignette(groupe, largeur, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle), points = [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const t of groupe) for (const i of t.pixels) {
    const x = i % largeur, y = (i - x) / largeur, u = x * c - y * s, v = x * s + y * c;
    points.push(u, v);
    if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v;
  }
  const marge = Math.round((y1 - y0) * .5), L = Math.round(x1 - x0) + 2 * marge + 2, H = Math.round(y1 - y0) + 2 * marge + 2;
  const data = new Uint8ClampedArray(L * H * 4).fill(255);
  for (let k = 0; k < points.length; k += 2) {
    const x = Math.floor(points[k] - x0) + marge, y = Math.floor(points[k + 1] - y0) + marge;
    // Deux pixels sur deux : la rotation ne laisse pas de trous dans les traits
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) data.fill(0, ((y + dy) * L + x + dx) * 4, ((y + dy) * L + x + dx) * 4 + 3);
  }
  return { data, width: L, height: H };
}

// Orientations à essayer : tel quel, redressé, et à l'envers (coins du bas des cartes)
export function orientations(groupe) {
  const a = inclinaison(groupe), droit = Math.abs(a) > .12 && Math.abs(a) < .7 ? [-a, Math.PI - a] : [];
  return [0, Math.PI, ...droit];
}

// Trie les lectures { n, confiance, h, angle } de toute la photo et garde les numéros sûrs
export function retenir(lectures, max = 104) {
  const valides = lectures.filter(x => Number.isInteger(x.n) && x.n >= 1 && x.n <= max && x.confiance >= 75);
  const plusieurs = valides.filter(x => x.n > 9);
  // Taille des chiffres de coin : le quart le plus petit des nombres lus
  const coin = plusieurs.map(x => x.h).sort((a, b) => a - b)[Math.floor(plusieurs.length / 4)];
  const seuls = n => {
    const vus = valides.filter(x => x.n === n && x.confiance >= 85);
    // Un chiffre isolé se confond avec un dessin ou un nombre à demi caché : il doit être vu deux fois,
    // dont une à l'endroit, et une à la taille d'un coin
    return vus.length >= 2 && vus.some(x => Math.abs(x.angle ?? 0) < Math.PI / 2) && (!coin || vus.some(x => x.h > coin * .7 && x.h < coin * 1.3));
  };
  return [...new Set(valides.filter(x => x.n > 9 || seuls(x.n)).map(x => x.n))].sort((a, b) => a - b);
}
