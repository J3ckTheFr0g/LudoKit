// Trois couleurs dominantes d'une image de boîte : node outils/couleurs.mjs boite.jpg
// L'image n'est pas conservée ; reporter le résultat dans couleurs.json, où la main a le dernier mot.
import { readFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { troisCouleurs } from '../app/couleurs.js';

const buf = readFileSync(process.argv[2]);
console.log(JSON.stringify(troisCouleurs(buf[0] === 0x89 ? PNG.sync.read(buf) : jpeg.decode(buf, { useTArray: true }))));
