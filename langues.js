// Textes de l'écran. Ajouter une langue = ajouter un bloc avec les mêmes clés.
export const langues = {
  fr: {
    prenom: 'Prénom', prenomJoueur: 'Prénom du joueur', ajouter: 'Ajouter',
    effacer: 'Effacer les scores', confirmerEffacement: 'Confirmer l’effacement ?',
    retirer: 'Retirer {nom}', confirmerRetrait: 'Retirer ?', total: 'Total', grille: 'Grille {g}',
    provisoire: 'Totaux provisoires : la grille n’est pas complète.',
    scoreFinal: 'Score final : {n}', egalite: 'Égalité : {noms}', victoire: 'Victoire de {nom}',
    des: 'Dés', de: 'Dé {n} : {v}', garde: ', gardé', aideDes: 'Touchez un dé pour le garder.',
    lancer: 'Lancer ({n} sur 3)', plusDeLancer: 'Plus de lancer', tourSuivant: 'Tour suivant',
    secouer: 'Secouer pour lancer', secousseActive: 'Secousse activée',
    sansMouvement: 'Le mouvement n’est pas disponible ici : utilisez le bouton Lancer.',
    sablier: 'Sablier de {n} secondes', demarrer: 'Démarrer', pause: 'Pause', retourner: 'Retourner',
    choisir: 'À quoi jouez-vous ?', quiJoue: 'Qui joue ?', retour: 'Retour', reprendre: 'Reprendre la partie de {jeu}',
    ouvrirFiche: 'Ouvrir la feuille de score', memoriser: 'Mémoriser', memorise: 'Mémorisé ✓', memoriserNom: 'Mémoriser {nom}', oublier: 'Oublier {nom}',
    profils: 'Joueurs mémorisés', ajouterNom: 'Ajouter {nom}', volet_regles: 'Règles', volet_score: 'Score', volet_outils: 'Outils',
    premier: 'Qui commence ?', tirer: 'Tirer au sort', resume_yam: '5 dés, 13 cases à remplir', 'resume_color-words': 'Des mots, des couleurs, un sablier',
    langue: 'Langue', sansLien: 'Application personnelle, sans lien avec les éditeurs.',
    note_yam: 'Barème le plus courant, à comparer à vos habitudes.',
    'note_color-words': 'Barème tiré d’un résumé de règles non officiel : vérifiez avec la règle de la boîte. Mode solo non géré.'
  },
  en: {
    prenom: 'First name', prenomJoueur: 'Player’s first name', ajouter: 'Add',
    effacer: 'Clear scores', confirmerEffacement: 'Confirm clearing?',
    retirer: 'Remove {nom}', confirmerRetrait: 'Remove?', total: 'Total', grille: 'Grid {g}',
    provisoire: 'Running totals: the score sheet is not complete.',
    scoreFinal: 'Final score: {n}', egalite: 'Tie: {noms}', victoire: '{nom} wins',
    des: 'Dice', de: 'Die {n}: {v}', garde: ', held', aideDes: 'Tap a die to hold it.',
    lancer: 'Roll ({n} of 3)', plusDeLancer: 'No rolls left', tourSuivant: 'Next turn',
    secouer: 'Shake to roll', secousseActive: 'Shake enabled',
    sansMouvement: 'Motion is not available here: use the Roll button.',
    sablier: '{n}-second timer', demarrer: 'Start', pause: 'Pause', retourner: 'Reset',
    choisir: 'What are you playing?', quiJoue: 'Who is playing?', retour: 'Back', reprendre: 'Resume the {jeu} game',
    ouvrirFiche: 'Open the score sheet', memoriser: 'Save', memorise: 'Saved ✓', memoriserNom: 'Save {nom}', oublier: 'Forget {nom}',
    profils: 'Saved players', ajouterNom: 'Add {nom}', volet_regles: 'Rules', volet_score: 'Score', volet_outils: 'Tools',
    premier: 'Who goes first?', tirer: 'Draw at random', resume_yam: '5 dice, 13 boxes to fill', 'resume_color-words': 'Words, colours and a timer',
    langue: 'Language', sansLien: 'Personal app, not affiliated with any publisher.',
    note_yam: 'Most common scoring, check it against your house rules.',
    'note_color-words': 'Scoring taken from an unofficial rules summary: check the rules in the box. Solo mode not supported. The game is played with French components.'
  }
};
