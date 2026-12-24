# Pilier — v1.0.0

Séances d'haltères pour deux gabarits (Homme 5'10" · 160 lb, Fille 5'3" · 100 lb), dos protégé. PWA installable, hors ligne.

- En ligne : https://passcool17.github.io/pilier/
- Dépôt : https://github.com/passcool17/pilier
- Source d'origine (Grok Build) : https://rose-pine-cinder-stone.grok.me
- Version : 1.0.0 (base propre avant la refonte v2.0)

## État

v1.0 = copie GitHub Pages déjà publiée de Pilier (commit e8a6a0c, 3 nov. 2026), qui contient l'app d'origine **plus** les trois améliorations fusionnées par PR :
PR #1 ordre bas/haut du corps alterné, PR #2 séries en alternance (duos), PR #3 échauffement et étirements selon les muscles, avec 4 clips de voix réenregistrés.
Repartir de la source grok.me aurait effacé ces améliorations.

Ajouts v1.0 :
- `prehydrate.js` : corrige l'erreur React #418 de l'accueil. La page d'accueil avait été pré-rendue le lundi 2 nov. ; le script remet le jour, la salutation et la semaine d'aujourd'hui (heure de Toronto) avant l'hydratation.
- Cache du service worker : `pilier-v1.0.0` (l'ancienne version en cache est remplacée).

## Ce qui reste de la version compilée

Les fichiers `assets/*.js` sont le code compilé (React / TanStack Start) de l'app d'origine, pas un code source lisible. Il n'y a aucun script Grok Build externe, aucune télémétrie, aucune dépendance CDN : tout est local (polices Figtree et Fraunces comprises). Le code du « preview bridge » Grok reste dans le paquet, mais il ne s'active que dans l'aperçu Grok. La réécriture complète est prévue pour la v2.0.

## Pages

`/pilier/` (Jour), `/pilier/matin/`, `/pilier/seance/`, `/pilier/guide/`, `/pilier/corps/`, `/pilier/rameur/`, `/pilier/journal/`.
Chaque page est un vrai dossier avec son `index.html`, donc un rechargement direct marche sur GitHub Pages. `404.html` renvoie vers `/pilier/`.

## Fonctions

- Dos du jour : Ça va / Raide (RDL sauté) / Mal (séance courte, pas de charnière).
- Matin : 6 gestes + conseils douche, coach vocal.
- Séance : échauffement, 8 mouvements en duos (30 s entre A et B, 1 min après le tour), étirements ; charges 10/15/20/25 lb ; minuteurs.
- Guide, corps (pompes, tractions avec compteur), rameur (minuteur, notes console), journal.
- Réglages : jour de départ, repos 60/75/90 s, son, charges, réinitialiser.
- Coach vocal : clips `audio/*.mp3` ; commandes vocales fr-CA (suivant, répète, pourquoi, saute, silence) si le navigateur a la reconnaissance vocale.
- Données dans le téléphone (localStorage `pilier-v1`).
- 26 illustrations `exercises/*.jpg`, identiques à la source.

## Développement local

```
cd /workspace/apps && python3 -m http.server 8766
```
Puis ouvrir http://localhost:8766/pilier/ (les chemins commencent par /pilier/).

## Prochaines étapes

v2.0 : refonte en profondeur demandée par Pascal (« tout refaire la base, meilleure, moins basic »). Plan à faire approuver avant de coder. Avant la refonte : archiver la v1.0 dans les Prototypes du Portail PassCool.
