# LudoKit

Application personnelle et non commerciale : feuille de score et accessoires pour jeux de société,
à partir de fiches de jeu. Sans lien avec les auteurs ni les éditeurs des jeux cités.

- `app/` : application installable (huit jeux avec leur feuille de score, et ceux que le joueur ajoute), publiée par la branche `gh-pages`
- `fiches/`, `sources.json` : fiches de jeu et notes des sources (voir `FORMAT.md`)

Catalogue des jeux (`app/catalogue.json`) : Wikidata (CC0) et Wikipédia en français, anglais et allemand (CC BY-SA 4.0, faits seuls). Pour un nom absent du catalogue, l’application interroge ces sources en direct, à la demande seulement (`app/enligne.js`).

Règles en PDF : ajoutées par le joueur et gardées sur son appareil. `app/liens-regles.json` ne contient que des adresses de 1jour-1jeu.com, undecent.fr, regles-de-jeux.com et regledujeu.fr.

Langues : français et anglais. Textes de l'écran dans `app/langues.js`, libellés des fiches dans `traductions.json`.

Commandes : `npm run construire`, puis `npm test`.

Mise en ligne après un changement : valider, puis
`git push origin main && git subtree split --prefix app -b gh-pages && git push origin gh-pages`

Les valeurs issues de Wikipédia sont sous CC BY-SA 4.0 (article indiqué par le champ `ref` de chaque valeur).
Les valeurs issues de Wikidata sont sous CC0.
