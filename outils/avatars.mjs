// Générateur des avatars LudoKit : node outils/avatars.mjs
import { writeFileSync } from 'node:fs';

const K = '#2b2140'; // encre commune à toute la famille
const W = '#fff';

// --- Formes de base ---
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const c = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
const e = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`;
const r = (x, y, w, h, rx, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${extra}/>`;
const NS = ' stroke="none"';
// Trait seul (sans remplissage)
const t = (d, w = 4.5, col = K) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;

// --- Visage ---
// Un œil : blanc cerclé, pupille et reflet
const oeil = (x, y, R = 9, dx = 0, dy = 1) =>
  c(x, y, R, W, ' stroke-width="3"') + c(x + dx, y + dy, R * .58, K, NS) + c(x + dx + R * .22, y + dy - R * .24, R * .22, W, NS);
const yeux = (y, ecart = 13, R = 9, x = 64, dx = 0) => oeil(x - ecart, y, R, dx) + oeil(x + ecart, y, R, dx);
// Bouche rieuse ouverte avec langue
const rire = (x, y, w = 11) =>
  p(`M${x - w} ${y}h${2 * w}q-1 ${w * 1.15} -${w} ${w * 1.15}t-${w} -${w * 1.15}z`, K, ' stroke-width="3"') +
  e(x, y + w * .82, w * .5, w * .25, '#ff6b7d', NS);
const sourire = (x, y, w = 10, col = K) => t(`M${x - w} ${y}q${w} ${w} ${2 * w} 0`, 4.5, col);
const joues = (y, ecart = 25, x = 64) => e(x - ecart, y, 5.5, 3.5, '#ff5c7a', NS + ' opacity=".55"') + e(x + ecart, y, 5.5, 3.5, '#ff5c7a', NS + ' opacity=".55"');
const sourcil = (d) => t(d, 4.5);

// --- Assemblage : fond, halo, personnage cerné ---
const svg = (fond, halo, corps) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">` +
  r(0, 0, 128, 128, 0, fond) + c(64, 58, 48, halo) +
  `<g stroke="${K}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${corps}</g></svg>`;

const ombre = (y = 112, rx = 34) => e(64, y, rx, 6, K, NS + ' opacity=".25"');

const liste = [];
const av = (id, fr, en, fond, halo, corps) => liste.push({ id, fr, en, svg: svg(fond, halo, corps).replace(/(\d+\.\d{2,})/g, n => String(+(+n).toFixed(1))) });

// 1. Pion rouge
av('pion-rouge', 'Pion rouge', 'Red pawn', '#ffc93c', '#ffdf7e',
  ombre() +
  p('M46 66Q44 88 32 100Q30 112 42 112H86Q98 112 96 100Q84 88 82 66Z', '#e8364f') +
  r(38, 62, 52, 12, 6, '#e8364f') +
  c(64, 40, 27, '#e8364f') +
  e(51, 27, 7, 4, '#ff94a3', NS + ' transform="rotate(-35 51 27)"') +
  yeux(40, 11, 8.5) + rire(64, 52, 8) + joues(52, 20));

// 2. Dé à six faces
av('de-six', 'Dé à six', 'Six-sided die', '#2f80ed', '#5a9df5',
  ombre(111) +
  p('M24 46L42 28H108L90 46Z', '#e3e9fb') +
  p('M90 46L108 28V88L90 106Z', '#c3cdec') +
  r(24, 46, 66, 60, 7, W) +
  e(66, 37, 8, 4.5, '#e8364f', NS) +
  e(99, 54, 3.5, 6, K, NS) + e(99, 78, 3.5, 6, K, NS) +
  yeux(68, 13, 10, 57) + rire(57, 85, 10) + joues(85, 23, 57));

// 3. Dé à douze faces
av('de-douze', 'Dé à douze', 'Twelve-sided die', '#8e44d6', '#a866e8',
  ombre(114) +
  p('M64 12L96 22L115 50V82L96 106L64 116L32 106L13 82V50L32 22Z', '#1fc8a9') +
  t('M64 34V12M95 57L115 50M83 95L96 106M45 95L32 106M33 57L13 50', 3.5) +
  p('M64 32L97 57L84 97H44L31 57Z', '#5ee6c8') +
  yeux(62, 13, 10) + sourire(64, 79, 12) + joues(79, 23));

// 4. Dé à vingt faces
av('de-vingt', 'Dé à vingt', 'Twenty-sided die', '#15b8a6', '#42d0bf',
  p('M64 9L111 36V91L64 118L17 91V36Z', '#e8364f') +
  p('M64 9L64 29L17 36ZM64 9L111 36L64 29Z', '#ff6478', ' stroke-width="3"') +
  p('M17 91L24 92L64 118ZM111 91L104 92L64 118Z', '#b71f42', ' stroke-width="3"') +
  t('M17 36L24 92M111 36L104 92', 3) +
  p('M64 27L106 94H22Z', '#ff8291') +
  yeux(66, 11.5, 9.5) + rire(64, 79, 9));

// 5. Carte à jouer (as de cœur)
const coeur = (x, y, s) => p(`M${x} ${y + 9 * s}C${x - 14 * s} ${y} ${x - 9 * s} ${y - 11 * s} ${x} ${y - 4 * s}C${x + 9 * s} ${y - 11 * s} ${x + 14 * s} ${y} ${x} ${y + 9 * s}Z`, '#e8364f', NS);
av('as-de-coeur', 'As de cœur', 'Ace of hearts', '#1d9a5b', '#3cb878',
  ombre(114, 32) +
  `<g transform="rotate(-7 64 64)">` +
  r(31, 14, 66, 96, 10, W) +
  coeur(45, 31, 1) + coeur(83, 93, 1) +
  yeux(55, 12, 9.5) + rire(64, 72, 10) + joues(71, 23) + `</g>`);

// 6. Bouffon
av('bouffon', 'Bouffon', 'Jester', '#ff7a45', '#ff9b70',
  p('M36 58Q10 50 15 76Q28 60 44 70Z', '#7b3fc9') +
  p('M92 58Q118 50 113 76Q100 60 84 70Z', '#1fc8a9') +
  p('M34 60Q30 30 64 14Q58 40 64 56Z', '#1fc8a9') +
  p('M94 60Q98 30 64 14Q70 40 64 56Z', '#7b3fc9') +
  c(64, 15, 7, '#ffd23f') + c(15, 77, 7, '#ffd23f') + c(113, 77, 7, '#ffd23f') +
  c(64, 77, 29, '#ffd9b8') +
  p('M33 63Q64 40 95 63Q64 54 33 63Z', '#ffd23f') +
  p('M36 100L48 96L54 114L64 100L74 114L80 96L92 100Q84 122 64 122T36 100Z', '#ffd23f') +
  yeux(72, 12, 8.5) + c(64, 83, 6, '#e8364f', ' stroke-width="3"') + rire(64, 92, 10));

// 7. Cavalier (échecs)
av('cavalier', 'Cavalier', 'Chess knight', '#e84a8a', '#f272a7',
  p('M38 100Q34 78 56 66Q40 74 27 76Q14 72 19 61L48 36Q52 28 58 26L60 9L75 23Q104 36 101 70Q99 88 92 100Z', '#f4f0ff') +
  p('M75 23Q104 36 101 70L94 91L90 77L100 72L88 64L97 57L83 49L90 41L75 36Z', '#7b5cd6') +
  r(30, 98, 70, 16, 7, '#f4f0ff') +
  oeil(62, 45, 10, -1) + sourcil('M51 32l17 -2') +
  e(27, 65, 3, 4, K, NS) + t('M27 75q9 0 14 -6', 3.5) + e(56, 61, 6, 3.5, '#ff5c7a', NS + ' opacity=".55"'));

// 8. Roi
av('roi', 'Roi', 'King', '#4453c7', '#6674dd',
  p('M30 122Q32 92 64 92T98 122Z', '#e8364f') +
  c(64, 66, 29, '#ffd0a6') +
  p('M35 66Q35 102 64 110Q93 102 93 66Q84 80 64 75Q44 80 35 66Z', '#a9552a') +
  p('M33 45L30 18L48 31L64 12L80 31L98 18L95 45Z', '#ffc93c') +
  r(33, 41, 62, 11, 4, '#ffc93c') +
  c(64, 46, 4, '#e8364f', NS) + c(47, 46, 3, '#2f80ed', NS) + c(81, 46, 3, '#2f80ed', NS) +
  yeux(63, 12, 7.5) +
  p('M64 76Q52 70 44 82Q56 88 64 80Q72 88 84 82Q76 70 64 76Z', '#c96a34', ' stroke-width="3.5"') +
  e(64, 74, 7, 5.5, '#ff9e80', ' stroke-width="3"') +
  rire(64, 89, 8));

// 9. Reine
av('reine', 'Reine', 'Queen', '#12a5c4', '#3cc0da',
  p('M64 34C30 34 30 62 30 80Q28 94 18 100Q34 112 50 102H78Q94 112 110 100Q100 94 98 80C98 62 98 34 64 34Z', '#6b2f8f') +
  p('M34 122Q38 96 64 96T94 122Z', '#ffc93c') +
  c(64, 70, 27, '#b97a56') +
  p('M37 66Q38 42 66 43Q90 44 91 66Q72 62 64 50Q56 64 37 66Z', '#6b2f8f') +
  p('M40 42L36 20L51 31L64 14L77 31L92 20L88 42Q64 34 40 42Z', '#ffc93c') +
  c(36, 19, 4.5, W, ' stroke-width="3"') + c(64, 13, 5, W, ' stroke-width="3"') + c(92, 19, 4.5, W, ' stroke-width="3"') +
  oeil(52, 70, 8) + oeil(76, 70, 8) + t('M43 64l-5 -4M85 64l5 -4', 3.5) +
  p('M54 84Q64 80 74 84Q64 96 54 84Z', '#e8364f', ' stroke-width="3"') + joues(81, 20) +
  c(37, 83, 4, '#ffc93c', ' stroke-width="2.5"') + c(91, 83, 4, '#ffc93c', ' stroke-width="2.5"'));

// 10. Tour
av('tour', 'Tour', 'Rook', '#6fbf3f', '#90d465',
  ombre(114, 40) +
  p('M40 46H88L93 100H35Z', '#b9c2d8') +
  r(28, 98, 72, 16, 6, '#d5dcec') +
  p('M31 18H46V28H56V18H72V28H82V18H97V50H31Z', '#d5dcec') +
  t('M42 33l6 5l-3 6', 3) +
  yeux(65, 12, 9.5) + sourcil('M42 53l17 4M86 53l-17 4') +
  p('M50 80H78Q76 93 64 93T50 80Z', K, ' stroke-width="3"') + r(56, 80, 16, 5, 1, W, NS));

// 11. Sablier
av('sablier', 'Sablier', 'Hourglass', '#35316e', '#514c99',
  p('M37 24H91Q93 49 72 64Q93 79 91 104H37Q35 79 56 64Q35 49 37 24Z', '#c9f1ff') +
  p('M54 55H74Q70 59 64 63Q58 59 54 55Z', '#ffb627', NS) +
  p('M41 101Q44 76 64 72Q84 76 87 101Z', '#ffb627', NS) +
  t('M64 64v10', 4, '#ffb627') +
  r(28, 12, 72, 14, 7, '#e8763a') + r(28, 102, 72, 14, 7, '#e8763a') +
  yeux(36, 11.5, 9) + sourire(64, 47, 6) + joues(46, 19) +
  t('M46 96q1 -10 8 -15', 4, W));

// 12. Coffre (un peu vorace)
av('coffre', 'Coffre au trésor', 'Treasure chest', '#27b0e6', '#55c6f0',
  ombre(108, 42) +
  `<g transform="translate(6.4 6) scale(.9)">` +
  p('M20 58Q18 18 64 18T108 58Z', '#b5652b') +
  r(22, 56, 84, 26, 0, '#4a1f38') +
  p('M24 58l9 12l9 -12l9 12l9 -12Z', W, ' stroke-width="2.5"') + p('M68 58l9 12l9 -12l9 12l9 -12Z', W, ' stroke-width="2.5"') +
  e(64, 82, 19, 9, '#ff6b7d', ' stroke-width="3"') +
  r(20, 80, 88, 30, 6, '#b5652b') +
  t('M34 25V55M94 25V55M34 83v25M94 83v25', 8, '#ffc93c') +
  r(54, 82, 20, 18, 4, '#ffc93c') + c(64, 89, 3, K, NS) + t('M64 90v4', 3) +
  yeux(38, 13, 11) + `</g>`);

// 13. Meneur de jeu (capuche et paravent)
av('meneur', 'Meneur de jeu', 'Game master', '#c2303f', '#db525e',
  p('M28 100Q22 14 64 10Q106 14 100 100Z', '#3d3470') +
  p('M42 76Q36 32 64 30Q92 32 86 76Z', '#1b1432') +
  e(52, 53, 7.5, 9, '#ffe14d', NS) + e(76, 53, 7.5, 9, '#ffe14d', NS) +
  sourcil('M42 41l19 7M86 41l-19 7') +
  t('M52 68q12 9 24 0', 4, '#ffe14d') +
  p('M10 80L38 74V112L10 118Z', '#e0a458') + p('M118 80L90 74V112L118 118Z', '#e0a458') +
  r(38, 76, 52, 40, 2, '#f6c878') +
  p('M64 82L77 90V103L64 111L51 103V90Z', '#7b3fc9', ' stroke-width="3.5"') +
  p('M64 88L73 103H55Z', '#ffe14d', NS));

// 14. Dragon
av('dragon', 'Dragon', 'Dragon', '#ffa62b', '#ffc15f',
  p('M36 52Q18 40 24 14Q38 24 54 36Z', '#fff1c9') + p('M92 52Q110 40 104 14Q90 24 74 36Z', '#fff1c9') +
  p('M32 64L10 56L20 76L12 90L36 88Z', '#e8364f') + p('M96 64L118 56L108 76L116 90L92 88Z', '#e8364f') +
  p('M64 30C38 30 30 48 30 68Q18 82 22 96Q30 118 64 116Q98 118 106 96Q110 82 98 68C98 48 90 30 64 30Z', '#38b556') +
  e(64, 93, 32, 20, '#8fe06a') +
  yeux(57, 15, 11) + sourcil('M38 41l18 6M90 41l-18 6') +
  e(53, 85, 4, 5, K, NS) + e(75, 85, 4, 5, K, NS) +
  t('M44 98q20 12 40 0', 4) +
  p('M48 100l5 11l6 -7ZM80 100l-5 11l-6 -7Z', W, ' stroke-width="2.5"'));

// 15. Magicien
const etoile = (x, y, s, col) => p(`M${x} ${y - s}l${s * .3} ${s * .65}l${s * .7} ${s * .1}l-${s * .5} ${s * .5}l${s * .12} ${s * .72}l-${s * .62} -${s * .35}l-${s * .62} ${s * .35}l${s * .12} -${s * .72}l-${s * .5} -${s * .5}l${s * .7} -${s * .1}Z`, col, NS);
av('magicien', 'Magicien', 'Wizard', '#7a3fd1', '#9862e4',
  p('M40 70Q28 98 46 108Q52 122 64 122T82 108Q100 98 88 70Z', W) +
  c(64, 67, 23, '#ffd0a6') +
  p('M34 54Q42 20 80 6Q76 16 90 20Q84 26 94 54Z', '#2f5fe0') +
  e(64, 53, 45, 9, '#2f5fe0') +
  etoile(60, 34, 10, '#ffd23f') + etoile(78, 24, 5, '#ffd23f') +
  oeil(54, 70, 7.5) + oeil(74, 70, 7.5) +
  p('M64 82Q52 76 40 90Q56 94 64 87Q72 94 88 90Q76 76 64 82Z', W, ' stroke-width="3.5"') +
  e(64, 80, 6.5, 5.5, '#ff9e80', ' stroke-width="3"') +
  e(64, 97, 6, 4.5, K, NS));

// 16. Chevalier
av('chevalier', 'Chevalier', 'Knight', '#f2545b', '#f7787d',
  p('M62 28Q56 4 86 8Q108 12 108 36Q92 22 76 30Z', '#2f80ed') +
  p('M28 122Q30 94 64 94T100 122Z', '#8d9ab8') +
  p('M26 68Q26 24 64 24T102 68V90Q84 108 64 108T26 90Z', '#c7d0e4') +
  p('M36 54Q64 46 92 54V74Q64 84 36 74Z', '#2b2140') +
  yeux(64, 12, 8.5) +
  t('M48 89v8M64 91v10M80 89v8', 5) +
  t('M64 27v19', 5) + c(29, 66, 6, '#ffc93c') + c(99, 66, 6, '#ffc93c'));

// 17. Pirate
av('pirate', 'Pirate', 'Pirate', '#0f8b8d', '#2aabad',
  p('M30 122Q34 96 64 96T98 122Z', W) + t('M44 106v16M64 104v18M84 106v16', 7, '#e8364f') +
  c(64, 68, 31, '#e8a57a') +
  p('M34 74Q36 108 64 108T94 74Q80 90 64 84Q48 90 34 74Z', '#8a3b1e') +
  p('M12 50Q30 46 34 28Q48 10 64 12Q80 10 94 28Q98 46 116 50Q90 60 64 52Q38 60 12 50Z', '#33294f') +
  c(64, 30, 9, W, NS) + r(59, 35, 10, 8, 2, W, NS) + c(60, 30, 2.5, K, NS) + c(68, 30, 2.5, K, NS) +
  t('M36 54L94 80', 4) + e(78, 70, 11, 10, K) +
  oeil(50, 68, 9) +
  r(52, 85, 24, 9, 4, W, ' stroke-width="3"') + r(65, 86, 7, 7, 1, '#ffc93c', NS) +
  c(32, 85, 6, 'none', ' stroke="#ffc93c"'));

// 18. Robot
av('robot', 'Robot', 'Robot', '#b5cf2b', '#cbe055',
  t('M64 30V16', 5) + c(64, 14, 7, '#ffe14d') +
  p('M36 122Q38 100 64 100T92 122Z', '#5b6b94') +
  r(14, 52, 14, 28, 6, '#ffc93c') + r(100, 52, 14, 28, 6, '#ffc93c') +
  r(24, 30, 80, 74, 20, '#a9e4ef') +
  r(33, 43, 62, 34, 14, '#2b2140') +
  c(50, 60, 9, '#4dffd2', NS) + c(78, 60, 9, '#4dffd2', NS) + c(53, 57, 3, W, NS) + c(81, 57, 3, W, NS) +
  r(45, 85, 38, 11, 5, W, ' stroke-width="3.5"') + t('M55 86v9M64 86v9M73 86v9', 2.5));

// 19. Exploratrice
av('exploratrice', 'Exploratrice', 'Explorer', '#2e9e8f', '#f5e6b8',
  p('M36 58Q22 80 28 100Q40 106 48 94L80 94Q88 106 100 100Q106 80 92 58Z', '#c2461f') +
  p('M32 122Q36 96 64 96T96 122Z', '#c99a55') +
  p('M50 98L64 110L78 98L74 94H54Z', '#e8364f') +
  c(64, 72, 28, '#f4b98c') +
  p('M32 50Q32 14 64 14T96 50Z', '#e6c27a') +
  r(16, 46, 96, 12, 6, '#e6c27a') +
  r(34, 35, 60, 11, 2, '#7a4a2a') + c(64, 40, 7, '#7fe3ff', ' stroke-width="3"') +
  yeux(72, 12, 8.5) + rire(64, 85, 9) + joues(83, 20));

// 20. Domino
const pt = (x, y) => c(x, y, 5.5, W, NS);
av('domino', 'Domino', 'Domino', '#ffd23f', '#ffe483',
  ombre(116, 30) +
  `<g transform="rotate(8 64 64)">` +
  r(34, 10, 60, 106, 13, '#3a2d63') +
  t('M42 66H86', 4, '#ffd23f') +
  pt(50, 80) + pt(78, 80) + pt(64, 91) + pt(50, 102) + pt(78, 102) +
  yeux(34, 12, 10) + sourire(64, 50, 10, W) + `</g>`);

// 21. Gobelin
av('gobelin', 'Gobelin', 'Goblin', '#6c4ab6', '#8a69d0',
  p('M38 56L6 36Q10 72 36 82Z', '#94c83d') + p('M90 56L122 36Q118 72 92 82Z', '#94c83d') +
  t('M17 49l16 18M111 49l-16 18', 4, '#5f8f22') +
  p('M32 122Q36 98 64 98T96 122Z', '#8a5a34') +
  p('M64 24C40 24 30 44 32 66Q36 100 64 108Q92 100 96 66C98 44 88 24 64 24Z', '#a9da48') +
  t('M58 26q-2 -14 12 -16M68 26q2 -8 12 -8', 4.5) +
  yeux(58, 14, 11) + sourcil('M39 41l17 6M89 41l-17 6') +
  p('M64 66Q56 78 64 80T64 66Z', '#86b830', ' stroke-width="3"') +
  p('M42 83Q64 90 86 83Q80 101 64 101T42 83Z', K) +
  p('M49 86l5 9l5 -7ZM79 86l-5 9l-5 -7Z', W, NS));

// 22. Sorcière
av('sorciere', 'Sorcière', 'Witch', '#f58220', '#ffa24f',
  p('M34 56Q18 80 22 108L44 98L48 108L80 108L84 98L106 108Q110 80 94 56Z', '#e0457b') +
  p('M38 122Q42 100 64 100T90 122Z', '#33294f') +
  c(64, 74, 28, '#9fe0a0') +
  p('M36 54L54 16Q62 4 92 12Q76 18 80 28L92 54Z', '#33294f') +
  e(64, 55, 48, 10, '#33294f') +
  r(41, 37, 46, 10, 1, '#8e44d6') + r(57, 35, 14, 14, 2, '#ffc93c', ' stroke-width="3"') +
  oeil(52, 75, 8.5) + oeil(76, 75, 8.5) +
  t('M48 89q16 16 32 0', 4.5) + r(59, 95, 7, 7, 1, W, ' stroke-width="2.5"') +
  c(88, 85, 2.8, '#3f9a55', NS));

// 23. Fantôme
av('fantome', 'Fantôme', 'Ghost', '#283a78', '#3f55a0',
  p('M28 66Q28 16 64 16T100 66V110L88 100L76 114L64 102L52 114L40 100L28 110Z', '#eafcff') +
  p('M28 68Q10 66 14 52Q22 60 30 55ZM100 68Q118 66 114 52Q106 60 98 55Z', '#eafcff') +
  e(50, 54, 8, 11, K, NS) + e(78, 54, 8, 11, K, NS) + c(53, 50, 3, W, NS) + c(81, 50, 3, W, NS) +
  e(64, 80, 9, 11, K, NS) + e(64, 86, 5, 4, '#ff6b7d', NS) + joues(70, 25));

// 24. Potion
av('potion', 'Potion', 'Potion', '#8f2d6e', '#ac468a',
  ombre(116, 32) +
  p('M52 24V46Q24 58 24 84Q26 114 64 114T104 84Q104 58 76 46V24Z', '#e4f8ff') +
  p('M29 72Q46 62 64 71T99 72Q103 80 100 90Q94 111 64 111T28 90Q25 80 29 72Z', '#8ee53f', NS) +
  p('M52 24V46Q24 58 24 84Q26 114 64 114T104 84Q104 58 76 46V24Z', 'none') +
  r(47, 20, 34, 10, 4, '#e4f8ff') + r(52, 6, 24, 15, 5, '#a8673a') +
  c(58, 58, 4, '#8ee53f', ' stroke-width="2.5"') + c(70, 48, 3, '#8ee53f', ' stroke-width="2.5"') +
  yeux(83, 13, 9.5) + rire(64, 96, 8) + t('M35 78q1 -12 11 -18', 4, W));

const sortie = '// Avatars LudoKit (dessins originaux) : fichier produit par outils/avatars.mjs\nexport const DESSINS = [\n' +
  liste.map(a => `  { id: '${a.id}', fr: ${JSON.stringify(a.fr)}, en: ${JSON.stringify(a.en)}, svg: '${a.svg}' },`).join('\n') + '\n];\n';
writeFileSync(new URL('../app/avatars.js', import.meta.url), sortie);
console.log(liste.length, liste.map(a => a.id + ':' + Buffer.byteLength(a.svg)).join(' '));
