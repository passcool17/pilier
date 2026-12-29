# Pilier — v2.3.0

Séances d'haltères pour deux gabarits (Homme 5'10" · 160 lb, Fille 5'3" · 100 lb), dos protégé. PWA installable, hors ligne.

- En ligne : https://passcool17.github.io/pilier/
- Dépôt : https://github.com/passcool17/pilier
- v2.2.2 figée : https://passcool17.github.io/pilier-v222/ (dépôt passcool17/pilier-v222)
- v1.0 figée : https://passcool17.github.io/pilier-v100/ (dépôt passcool17/pilier-v100)

## État

v2.3.0 (28 déc. 2026) : démos 3D. Un bouton « Démo 3D » sur le dessin de chaque mouvement (séance, matin, fiche du Guide, poids du corps, rameur) et dans l’en-tête du tiroir Exercices bonus. Le tiroir montre le mouvement en 3D, muscles qui travaillent en orangé, avec pause, ralenti, rotation au doigt et recentrage. Profil Homme = modèle homme, profil Fille = modèle femme. Données locales inchangées (même clé `pilier-v2`). Balises Open Graph et Twitter Card et `og-card.png` conservées. Contrôle par Testeur QA à venir.

v2.2.2 (25 déc. 2026) : lien « Kundalini · Sadhana » (https://passcool17.github.io/sadhana/) sur l’Accueil, dans le Guide et dans Réglages. L’ancien lien du Guide vers la version grok.me est remplacé. Correctif : la fenêtre Réglages pouvait se décaler et laisser voir l’accueil sous elle ; elle reste collée au bas de l’écran.

v2.2.1 (25 déc. 2026) : la séance guidée compte 1 ou 2 haltères selon le mouvement (affiché sur chaque carte, avec « Voir le calcul du total » à la fin et dans Progrès). Les anciennes séances sont recalculées avec la même formule. Réglages a « Effacer l’historique » (profil choisi, avec confirmation et Annuler). Tiroir bonus : le choix 1 / 2 haltères est visible dès l’ouverture, aussi sur ordinateur.

v2.2.0 (25 déc. 2026) : « Exercices bonus ». On note ce qu’on fait en plus de la séance, depuis l’écran de fin de séance ou depuis Progrès (aujourd’hui ou un jour passé) : Curl biceps, Extension triceps au-dessus de la tête, Élévations latérales, ou un exercice écrit à la main. Total = séries × répétitions × poids (× 2 avec deux haltères), derniers chiffres retenus par profil, modifier et supprimer (avec Annuler). Le total compte dans « Soulevé cette semaine ». Les données de la 2.1.1 sont gardées.

v2.1.1 (25 déc. 2026) : les 5 points faibles de la v2.1.0 corrigés. Les 9 dessins maison sont recomposés à partir de vrais traits Workout Guide ; tirage sans genou sur le banc ; chaise sous la main pour le devant de la cuisse ; « Haut du dos » animé en 3 images ; espace entre les pieds et les boutons Hanches/Bras/Dos.

v2.1.0 (25 déc. 2026) : tous les dessins sont remplacés pour coller aux textes (les anciennes images montraient parfois un autre mouvement et avaient un bord beige). Dessins au trait sur fond transparent, animés en 3 images, avec bouton pause ; fixes si « réduire les animations » est activé. Carte de maintien en paysage corrigée (« Juste bien » entier, minuteur visible). Contrôle de Testeur QA à venir.
Règle n° 1 : des explications simples (« quoi faire », « règle dos », « pourquoi »), sans jargon.

## Démos 3D : source et licence

- Source : [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises) de Mustafa Cihat Aykaş, commit `f28f0b3` (copie passcool17/talktofit-3d-exercises). Licence MIT pour le lecteur, les exercices et les modèles de corps : `demo3d/LICENSE-talktofit.txt`.
- Mouvements : écrits en code (cinématique inverse) par l’auteur, sans capture de mouvement ni vidéo, selon son fichier PROVENANCE.md. L’auteur précise que la v2 n’est pas une réécriture en salle blanche stricte par rapport à sa propre v1.
- Corps et peaux : modèles générés par l’auteur avec Tripo (forfait payant, qui accorde les droits sur les sorties), puis retouchés par lui.
- Banc et rameur (`demo3d/data/equipment/gym-*`) : [gym3d](https://github.com/devteamdrew/gym3d) de devteamdrew, MIT : `demo3d/LICENSE-gym3d.txt`. Le reste du matériel est généré par code.
- Affichage : three.js r188, MIT : `demo3d/LICENSE-three.txt`. Le nom et le logo TalktoFit ne sont pas utilisés.
- Table de correspondance : `js/data/demos-3d.js`. 35 mouvements, 25 avec démo (20 clips différents).
- Sans démo (« Pas de démo 3D ») : Marche sur place, Pompes au mur, et les étirements Devant de la cuisse, Arrière de la cuisse, Haut du dos, Épaules et arrière des bras, Poitrine dans la porte, Fesses jambe croisée ; le matin, Sortir du lit et Marche 2 minutes. « Réveiller les articulations » montre Bras et Dos seulement (pas de cercles de hanches). La douche et Sadhana ne sont pas des mouvements suivis.
- Approximations signalées dans le tiroir : tirage un bras (main libre sur la cuisse), pencher les hanches (jambes plus droites), pont avec haltère (montré sans poids), petits squats (démo plus basse), devant de la hanche (démo en mouvement).

## Dessins et licence

`exercises/svg/` : les dessins viennent de [Workout Guide](https://github.com/bryllim/workout-guide) (Everkinetic et Bryl Lim), tels quels, adaptés (cuisse, tirage, haut du dos) ou recomposés à partir de leurs traits pour les 9 mouvements absents. Licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) ; détail des changements dans `exercises/svg/LICENSE.md`. L’attribution est aussi dans Réglages.
Les anciennes images JPG restent dans l’historique git (commit `c1d08e0`).

## Fonctions

- Démos 3D : chargées seulement au toucher (`js/ui/demo3d.js`, puis `js/demo3d/viewer.js` et `demo3d/player.js`). Fichiers locaux dans `demo3d/data/` (18,6 Mo pour les deux modèles ; environ 10 Mo par profil, lecteur compris). Rien n’est préchargé : une démo ouverte reste disponible hors ligne, et « Garder les démos hors ligne » télécharge celles du profil. Cache `pilier-v2.3.0-demo3d`. Au plus 17 appels de dessin, environ 57 000 triangles, pixelRatio ≤ 2 ; pause quand l’app est cachée, tout est libéré à la fermeture. Sans WebGL 2, un message remplace la scène.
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
À chaque version : changer les trois noms de cache dans `sw.js`.
Seul `demo3d/player.js` est construit : sources TypeScript dans `demo3d/src/`, regroupées avec three.js 0.188.0 par `esbuild demo3d/src/index.ts --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile=demo3d/player.js` (three installé à côté).

## Tests

```
npm test                              # logique
node tests/demos-3d.mjs               # table 3D, fichiers, chaque clip homme et femme, appels de dessin, ouverture/fermeture (sert le dépôt seul, ou BASE=…)
node tests/upgrade-3d.mjs             # mise à jour depuis 869f152 (v2.2.2) : données gardées, cache remplacé, 3D hors ligne
cd /workspace/apps && python3 -m http.server 8766
node tests/v222.mjs                   # v2.2.2 : lien Sadhana (accueil, guide, réglages), clair et sombre, axe, hors ligne
node tests/v221.mjs                   # v2.2.1 : 1 ou 2 haltères, anciens totaux, Effacer l’historique, tiroir bonus sur ordinateur
node tests/v220.mjs                   # exercices bonus : deux entrées, total, modifier, supprimer, sauvegarde, axe, hors ligne
node tests/v211.mjs                   # v2.1.1 : dessins sur chaque carte, pause, maintien en paysage, axe, hors ligne
node tests/v201.mjs                   # paysage, /progres/, champ d’import, saut puis Annuler
node tests/e2e.mjs                    # Playwright 412x915, 915x412, 1280x800, contraste, cibles, hors ligne
```

## Non testé

Vrai S20 FE (fluidité de la 3D), Safari et Firefox, installation sur l'écran d'accueil, son réel, commandes au micro.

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

Contrôle complet par Testeur QA de la v2.3.0, puis essai de Pascal sur son S20 FE (toucher « Mettre à jour » à l’ouverture). Ensuite : trouver ou créer les 10 démos manquantes et remplacer les approximations.
