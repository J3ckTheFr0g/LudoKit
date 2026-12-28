# Format de fiche de jeu (version 2)

Tout `libelle` est bilingue (`{ "fr": …, "en": … }`), ainsi que `affichage`, le nom montré à l'écran.
`resume` (règles abrégées, rédigées pour l'application, depuis `regles.json`) est bilingue aussi.
La génération les traduit à partir de `traductions.json`. Les valeurs relevées (noms, thèmes) restent dans la langue de leur source.

Une fiche est un fichier JSON dans `fiches/`. Elle garde les valeurs brutes de chaque source ;
la valeur retenue et sa note sont recalculées par `moteur.mjs` à partir de `sources.json`.

| Bloc | Contenu |
|---|---|
| `format`, `id`, `identifiants` | version, identifiant local, identifiants Wikidata et BGG |
| `champs` | pour chaque information : `type` (identite, pratique, theme) et `candidats` (`source`, `valeur`, `ref`, `date`) |
| `regles` | origine du barème (`source`, `ref`), notée dans la catégorie `regles` |
| `score` | `mode` competitif : `victoire` (min, max), `categories`, `departage`, `manches`, `fin` ; `mode` cooperatif : `difficultes`, `victoires`, `defaites` |
| `succes` | objectifs propres à l'application |
| `accessoires` | `premier_joueur`, `feuille_score`, `feuille_cooperative`, `compteur` ; `de`, `sablier` |

Calculs de catégorie : `points`, `quotient`, `multiple`, `bareme` (saisies `id_longueur`), `bonus_seuil`,
`series`. Mode `donne` (Tarot) : voir `donne()`. Accessoire `de` : voir `lancer()`.

Pas encore exécutés par le moteur : `manches`, `fin`, `succes`, `accessoires`, `difficultes`.

Les valeurs issues de Wikipédia sont sous CC BY-SA 4.0 (attribution par le champ `ref`).

Commandes : `node generer.mjs`, puis `node --test`.

## Ajouts

- `couleurs` : trois couleurs par jeu, lues dans `couleurs.json` (modifiable à la main). `node outils/couleurs.mjs boite.jpg` en propose à partir d'une image.
- `joueurs` : `min` et `max`. `score.manches` : une ligne par manche, fin au-delà de `fin.total_depasse`.
- Accessoire `scan` : lecture des numéros de cartes (`max`), avec Tesseract embarqué dans `app/vendor/` (licence Apache 2.0).
