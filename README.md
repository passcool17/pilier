# Pilier — v2.0.1

Séances d'haltères pour deux gabarits (Homme 5'10" · 160 lb, Fille 5'3" · 100 lb), dos protégé. PWA installable, hors ligne.

- En ligne : https://passcool17.github.io/pilier/
- Dépôt : https://github.com/passcool17/pilier
- v1.0 figée : https://passcool17.github.io/pilier-v100/ (dépôt passcool17/pilier-v100)

## État

Refonte complète (style Hybride), publiée le 24 déc. 2026. La v2.0.0 a passé la QA avec réserves (1 P2, 3 P3) ; la v2.0.1 les corrige (re-test à venir) : compteur et poids visibles en paysage, adresse /pilier/progres/ (aussi hors ligne), nom du champ d’import, « Annuler » revient au mouvement sauté.
Règle n° 1 : des explications simples (« quoi faire », « règle dos », « pourquoi »), sans jargon.

## Fonctions

- Accueil et Guide : silhouette face et dos à toucher, zones travaillées, bas du dos protégé.
- Dos du jour : Ça va (8 mouvements) / Raide (7) / Mal (5).
- Lecteur plein écran, une carte à la fois, pour le matin et la séance ; minuteurs, écran maintenu allumé, Trop dur / Juste bien / Facile.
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
node tests/v201.mjs                   # paysage, /progres/, champ d’import, saut puis Annuler
node tests/e2e.mjs                    # Playwright 412x915, 915x412, 1280x800, contraste, cibles, hors ligne
```

## Non testé

Vrai S20 FE, installation sur l'écran d'accueil, son réel, commandes au micro.

## Prochaines étapes

Re-test par Testeur QA, puis essai de Pascal sur son téléphone.
