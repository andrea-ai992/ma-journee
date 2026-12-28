# Ma journée

Appli web d'habitudes, d'agenda et d'objectifs, à installer sur l'écran d'accueil. Adresse : https://andrea-ai992.github.io/ma-journee/

Aucune donnée personnelle n'est dans ce dépôt.

## Où trouver quoi

| Quoi | Où |
| --- | --- |
| L'appli en ligne (fabriquée, ne pas modifier à la main) | `index.html`, `sw.js`, `manifest.webmanifest`, icônes |
| Le code à modifier | `sources/` |
| Les écrans et la connexion des comptes | `sources/comptes.py` |
| La synchronisation entre appareils | `sources/sync.py`, complété par `sources/comptes.py` |
| Le rangement en ligne des comptes | `comptes/ma_journee_donnees.sql` |
| Les tests des comptes | `tests/comptes.test.js` |
| Les tests de l'ajout rapide (sport reconnu) | `tests/ajout-rapide.test.js` |

## Modifier l'appli

    cd sources && python3 build.py && node ../tests/comptes.test.js && node ../tests/ajout-rapide.test.js && cp site/* ..

Un envoi sur `main` met en ligne. Les applis installées se mettent à jour seules.

## Comptes

- E-mail et mot de passe, avec Supabase. Projet « appli-cuisine », partagé avec l'appli cuisine : un même compte ouvre les deux applis.
- Table de Ma journée : `ma_journee_donnees`, une ligne par personne, lisible par elle seule. La table de l'appli cuisine est `cuisine_data` : ne pas y toucher.
- Dans Supabase, SQL Editor, la requête s'appelle « Ma journée - comptes ».
- Les inscriptions doivent rester ouvertes dans ce projet (Authentication, « Allow new users to sign up »).
- Pas d'e-mail pour un mot de passe oublié : l'envoi inclus dans Supabase n'écrit qu'aux membres de l'équipe. Il faudrait un service d'envoi.
- Sur l'appareil : `ma-journee-compte` (connexion), `ma-journee-v1` (données à l'écran), `ma-journee-range-…` (données des autres comptes de cet appareil).
- Les appareils reliés avec l'ancienne clé GitHub (`ma-journee-donnees`) continuent jusqu'à la connexion à un compte.
