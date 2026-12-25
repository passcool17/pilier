# Pilier — v2.2.2

Séances d'haltères pour deux gabarits (Homme 5'10" · 160 lb, Fille 5'3" · 100 lb), dos protégé. PWA installable, hors ligne.

- En ligne : https://passcool17.github.io/pilier/
- Dépôt : https://github.com/passcool17/pilier
- v1.0 figée : https://passcool17.github.io/pilier-v100/ (dépôt passcool17/pilier-v100)

## État

v2.2.2 (25 déc. 2026) : lien « Kundalini · Sadhana » (https://passcool17.github.io/sadhana/) sur l’Accueil, dans le Guide et dans Réglages. L’ancien lien du Guide vers la version grok.me est remplacé. Correctif : la fenêtre Réglages pouvait se décaler et laisser voir l’accueil sous elle ; elle reste collée au bas de l’écran.

v2.2.1 (25 déc. 2026) : la séance guidée compte 1 ou 2 haltères selon le mouvement (affiché sur chaque carte, avec « Voir le calcul du total » à la fin et dans Progrès). Les anciennes séances sont recalculées avec la même formule. Réglages a « Effacer l’historique » (profil choisi, avec confirmation et Annuler). Tiroir bonus : le choix 1 / 2 haltères est visible dès l’ouverture, aussi sur ordinateur.

v2.2.0 (25 déc. 2026) : « Exercices bonus ». On note ce qu’on fait en plus de la séance, depuis l’écran de fin de séance ou depuis Progrès (aujourd’hui ou un jour passé) : Curl biceps, Extension triceps au-dessus de la tête, Élévations latérales, ou un exercice écrit à la main. Total = séries × répétitions × poids (× 2 avec deux haltères), derniers chiffres retenus par profil, modifier et supprimer (avec Annuler). Le total compte dans « Soulevé cette semaine ». Les données de la 2.1.1 sont gardées.

v2.1.1 (25 déc. 2026) : les 5 points faibles de la v2.1.0 corrigés. Les 9 dessins maison sont recomposés à partir de vrais traits Workout Guide ; tirage sans genou sur le banc ; chaise sous la main pour le devant de la cuisse ; « Haut du dos » animé en 3 images ; espace entre les pieds et les boutons Hanches/Bras/Dos.

v2.1.0 (25 déc. 2026) : tous les dessins sont remplacés pour coller aux textes (les anciennes images montraient parfois un autre mouvement et avaient un bord beige). Dessins au trait sur fond transparent, animés en 3 images, avec bouton pause ; fixes si « réduire les animations » est activé. Carte de maintien en paysage corrigée (« Juste bien » entier, minuteur visible). Contrôle de Testeur QA à venir.
Règle n° 1 : des explications simples (« quoi faire », « règle dos », « pourquoi »), sans jargon.

## Dessins et licence

`exercises/svg/` : les dessins viennent de [Workout Guide](https://github.com/bryllim/workout-guide) (Everkinetic et Bryl Lim), tels quels, adaptés (cuisse, tirage, haut du dos) ou recomposés à partir de leurs traits pour les 9 mouvements absents. Licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) ; détail des changements dans `exercises/svg/LICENSE.md`. L’attribution est aussi dans Réglages.
Les anciennes images JPG restent dans l’historique git (commit `c1d08e0`).

## Fonctions

- Accueil et Guide : silhouette face et dos à toucher, zones travaillées, bas du dos protégé.
- Dos du jour : Ça va (8 mouvements) / Raide (7) / Mal (5).
- Lecteur plein écran, une carte à la fois, pour le matin et la séance ; minuteurs, écran maintenu allumé, Trop dur / Juste bien / Facile.
- Exercices bonus : `js/views/bonus.js` ; données `people.<profil>.bonus` et `bonusLast` dans `pilier-v2` (aussi dans la sauvegarde JSON).
- Calendrier : toucher un jour montre ce qui a été fait.
- Poids du corps, rameur, progrès (calendrier, charges, volume, journal, protéines), réglages, sauvegarde JSON, thème sombre.
- Coach vocal : 68 clips ; commandes vocales si le navigateur les permet.
- Données dans le téléphone ; celles de la v1 sont reprises sans être effacées.

## Code

HTML/CSS/JS sans construction : `js/data` (contenu), `js/core` (logique), `js/ui`, `js/views`, `css`, `sw.js`.
À chaque version : changer les noms de cache dans `sw.js`.

## Tests

```
npm test                              # logique
cd /workspace/apps && python3 -m http.server 8766
node tests/v222.mjs                   # v2.2.2 : lien Sadhana (accueil, guide, réglages), clair et sombre, axe, hors ligne
node tests/v221.mjs                   # v2.2.1 : 1 ou 2 haltères, anciens totaux, Effacer l’historique, tiroir bonus sur ordinateur
node tests/v220.mjs                   # exercices bonus : deux entrées, total, modifier, supprimer, sauvegarde, axe, hors ligne
node tests/v211.mjs                   # v2.1.1 : dessins sur chaque carte, pause, maintien en paysage, axe, hors ligne
node tests/v201.mjs                   # paysage, /progres/, champ d’import, saut puis Annuler
node tests/e2e.mjs                    # Playwright 412x915, 915x412, 1280x800, contraste, cibles, hors ligne
```

## Non testé

Vrai S20 FE, installation sur l'écran d'accueil, son réel, commandes au micro.

## Calcul du total

Total = répétitions × poids d’un haltère × nombre d’haltères (`dumbbells` dans `js/data/exercises.js`).

| Mouvement | Haltères |
| --- | --- |
| Squat à la poitrine, Pont avec haltère | 1 |
| Tirer un haltère, un bras | 1 (chaque bras est sa propre série, les deux s’additionnent) |
| Pencher les hanches, Pousser assis, Pousser au sol | 2 |
| Grand pas en arrière | 2 (chaque jambe est sa propre série) |
| Planche | 0 (poids du corps) |

Le total n’est pas enregistré : il est recalculé à partir des séries, donc les anciennes séances suivent la formule.

« Effacer l’historique » vide, pour le profil choisi : séances, exercices bonus, rameur, pompes et tractions, matins, dos du jour, protéines. Il garde les réglages, les poids, les derniers chiffres bonus et l’autre profil.

## Prochaines étapes

Contrôle par Testeur QA de la v2.2.2, puis essai de Pascal sur son S20 FE (toucher « Mettre à jour » à l’ouverture).
