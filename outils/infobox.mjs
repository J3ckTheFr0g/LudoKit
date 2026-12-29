// Lit dans les encadrés Wikipédia (français, anglais, allemand) les faits sur un jeu : joueurs, durée, âge

// Valeur d'un champ de l'encadré, débarrassée des notes, commentaires et précisions entre parenthèses
function champ(texte, noms) {
  const m = texte.match(new RegExp(`\\|[ \\t]*(?:${noms})[ \\t]*=[ \\t]*((?:\\{\\{[^{}]*\\}\\}|\\[\\[[^\\]]*\\]\\]|<ref[\\s\\S]*?(?:/>|</ref>)|[^|\\n}])*)`, 'i'));
  return (m?.[1] ?? '').replace(/<!--[\s\S]*?-->|<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<[^>]*>/g, ' ')
    .replace(/\{\{\s*(?:ubl|unbulleted list|plainlist)\s*\|/i, '').replace(/\{\{\s*(?:ndash|snd|–)\s*\}\}|&ndash;/gi, '–')
    .replace(/\([^)]*\)/g, ' ').replace(/&nbsp;|\{\{\s*nb ?sp\s*\}\}/gi, ' ').trim();
}

// Premier nombre ou premier intervalle : « 2 à 5 », « 3 bis 4 », « 30–45 »
function intervalle(v) {
  const m = v.match(/(\d+)(?:\s*(?:min(?:utes|uten)?\.?)?\s*(?:–|—|-|à|to|bis|\/)\s*(\d+))?/);
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
}

export function lireInfobox(texte) {
  if (!/\{\{\s*Infobox[ _]+(?:game|card game|board game|jeu|spiel)/i.test(texte)) return {};
  const faits = {};
  const mini = intervalle(champ(texte, 'joueurs mini|joueurs min')), maxi = intervalle(champ(texte, 'joueurs maxi|joueurs max'));
  const brut = champ(texte, 'players|joueurs|nombre de joueurs|mitspieler|spieleranzahl|spieler');
  const joueurs = intervalle(brut);
  const min = mini?.[0] ?? joueurs?.[0];
  // « 2+ » ne dit rien du maximum
  const max = maxi?.[1] ?? (joueurs && !/^\D*\d+\s*(\+|or more|ou plus)/i.test(brut) ? joueurs[1] : undefined);
  if (min >= 1 && min <= 20) faits.min = min;
  if (max >= (min ?? 1) && max <= 100) faits.max = max;
  const duree = champ(texte, 'playing_time|playing time|play_time|durée|dauer|spieldauer');
  const d = intervalle(duree);
  if (d) {
    const minutes = /(\bh\b|heure|hour|stunde|\d\s*h\b)/i.test(duree) && d[1] <= 12 ? d[1] * 60 : d[1];
    if (minutes >= 1 && minutes <= 1440) faits.duree = minutes;
  }
  const age = intervalle(champ(texte, 'ages|age_range|age range|âge mini|âge|alter'))?.[0];
  if (age >= 2 && age <= 21) faits.age = age;
  return faits;
}

export const COOPERATIF = 1, DES = 2;
export const marques = categories => (categories.some(c => /cooperative (board |card )?games|jeux? (de société )?coopératif|kooperatives spiel/i.test(c)) ? COOPERATIF : 0)
  | (categories.some(c => /dice games|jeu(x)? de dés|würfelspiel/i.test(c)) ? DES : 0);

// La valeur la plus souvent citée l'emporte ; à égalité, la première source de la liste
export function accorder(candidats) {
  const vus = candidats.filter(Boolean), n = v => vus.filter(x => x === v).length;
  return vus.sort((a, b) => n(b) - n(a))[0];
}
