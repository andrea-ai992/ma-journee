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
| La mise en page sur ordinateur (site et appli Mac) | `sources/ordi.py` |
| Le design du téléphone, « Lever » (moins de 1000 px) | `sources/lever.py`, `lever.js` (accueil et en-têtes), `lever.css`, `lever.jpg` (fond) |
| La page Apparence du téléphone (fond, photo, couleur, menu, cartes de l'accueil) | `sources/perso.py`, `perso.js`, `perso.css`, fonds `aurore.jpg`, `dunes.jpg`, `mer.jpg`, `brume.jpg`, vignettes `fonds.jpg`. Choix dans `prefs/look`, photo dans le rangement des copies de l'appareil |
| Les écrans Whoop | `sources/whoop.py` |
| Le relais privé avec Whoop (Supabase) | `serveur/ma-journee-whoop/index.ts`, table dans `comptes/ma_journee_whoop.sql` |
| Les tests Whoop | `tests/whoop.test.js`, `tests/whoop-relais.test.mjs` |
| L'appli Mac (fenêtre et menu en verre) | `mac/` |
| Le test de synchronisation Mac, iPhone et site | `tests/mac-sync.test.js` |
| Parler à ses agents : micro, compréhension, rangement | `sources/voix.js`, posé par `sources/voix.py` |
| Le relais des agents (Supabase), avec leurs consignes | `serveur/ma-journee-agents/index.ts` |
| Les tests de la voix et des agents | `tests/voix.test.js`, `tests/agents-relais.test.mjs` |
| Les notifications | `sources/rappels.py`, `serveur/ma-journee-rappels/index.ts`, `comptes/ma_journee_rappels.sql` |
| Les tests des notifications | `tests/rappels.test.js`, `tests/rappels-relais.test.mjs` |
| Les tests des comptes | `tests/comptes.test.js` |
| Les tests de l'ajout rapide (sport reconnu) | `tests/ajout-rapide.test.js` |

## Modifier l'appli

    cd sources && python3 build.py && node ../tests/comptes.test.js && node ../tests/ajout-rapide.test.js && node ../tests/whoop.test.js && node ../tests/whoop-relais.test.mjs && node ../tests/voix.test.js && node ../tests/agents-relais.test.mjs && node ../tests/rappels.test.js && node ../tests/rappels-relais.test.mjs && node ../tests/apparence.test.js && cp site/* ..

Un envoi sur `main` met en ligne. Les applis installées se mettent à jour seules.

## Comptes

- E-mail et mot de passe, avec Supabase. Projet « appli-cuisine », partagé avec l'appli cuisine : un même compte ouvre les deux applis.
- Table de Ma journée : `ma_journee_donnees`, une ligne par personne, lisible par elle seule. La table de l'appli cuisine est `cuisine_data` : ne pas y toucher.
- Dans Supabase, SQL Editor, la requête s'appelle « Ma journée - comptes ».
- Les inscriptions doivent rester ouvertes dans ce projet (Authentication, « Allow new users to sign up »).
- Pas d'e-mail pour un mot de passe oublié : l'envoi inclus dans Supabase n'écrit qu'aux membres de l'équipe. Il faudrait un service d'envoi.
- Sur l'appareil : `ma-journee-compte` (connexion), `ma-journee-v1` (données à l'écran), `ma-journee-range-…` (données des autres comptes de cet appareil).
- Les appareils reliés avec l'ancienne clé GitHub (`ma-journee-donnees`) continuent jusqu'à la connexion à un compte.

## Whoop

- Mise en place, une seule fois : lancer `comptes/ma_journee_whoop.sql` dans SQL Editor ; créer la fonction `ma-journee-whoop` dans Edge Functions avec le contenu de `serveur/ma-journee-whoop/index.ts`, « Verify JWT » désactivé (elle vérifie elle-même le compte) ; ajouter les secrets `WHOOP_CLIENT_ID` et `WHOOP_CLIENT_SECRET` dans Edge Functions, Secrets. Jamais dans ce dépôt, qui est public.
- Chez Whoop (developer-dashboard.whoop.com) : adresse de retour `https://andrea-ai992.github.io/ma-journee/`, accès recovery, cycles, sleep, workout, body_measurement et offline. Sans validation de Whoop, 10 personnes au plus.
- Un même Whoop ne peut être relié qu'à un seul compte (colonne `whoop_id`, unique). Le relais refuse si Whoop est resté ouvert au nom de quelqu'un d'autre.
- Les chiffres ne sont pas gardés en ligne. Les conditions de Whoop interdisent les copies permanentes et limitent l'usage avec l'IA : ne pas les mettre dans `S`, qui est synchronisé, sauvegardé et lu par l'IA.

## Notifications

- Vraies notifications, appli fermée (Web Push). Sur iPhone, seulement depuis l'icône de l'écran d'accueil. `sources/rappels.py` calcule la liste des rappels à venir (60 jours pour l'agenda, 14 pour les habitudes) et l'envoie après chaque synchronisation. Chaque rendez-vous ou tâche peut avoir ses délais (`al`, en minutes avant le début) ; sinon ceux de Réglages, Notifications (`prefs/rappels`, `df`).
- Un minuteur dans la base (`pg_cron`, tâche `ma-journee-rappels`) regarde chaque minute s'il y a un rappel à envoyer. Il ne réveille la fonction `ma-journee-rappels` que dans ce cas.
- Mise en place, une seule fois, dans Supabase (projet « appli-cuisine ») : lancer `comptes/ma_journee_rappels.sql` dans SQL Editor, puis créer la fonction `ma-journee-rappels` avec `serveur/ma-journee-rappels/index.ts`, « Verify JWT » désactivé. Aucun secret à créer : la clé de signature est fabriquée au premier appel. Ne pas vider `ma_journee_rappels_cle`, sinon chaque appareil devra réactiver ses notifications.
- Un changement du relais doit être recollé et déployé dans Supabase.
- Pour tout arrêter : `select cron.unschedule('ma-journee-rappels');`
- La fenêtre de l'appli Mac ne reçoit pas de notifications, mais ce qu'on y ajoute sonne sur le téléphone.

## Appli Mac

- `mac/main.swift` : la fenêtre, le menu et la barre du haut (Liquid Glass à partir de macOS 26, flou classique avant, macOS 14 au minimum). `mac/verre.css` : l'habillage en verre de la page, ajouté par l'appli seulement. `mac/pont.js` : relie la page au menu natif.
- L'appli ouvre la même adresse que le site : même compte, mêmes données, et les changements du site y arrivent seuls. Elle garde la dernière version sur le Mac pour s'ouvrir sans connexion.
- Le menu natif lit `#nav` et ses boutons `data-a="tab:…"`, `vite`, `voix` et `data`. Si leurs noms changent, revoir `mac/pont.js`.
- Un envoi qui touche `mac/` la fabrique et l'essaie sur un vrai macOS (Actions, « Appli Mac »). Le fichier à installer est `Ma-journee-Mac.zip`, dans la branche `fabrique-macos-26`, refaite à chaque fois.
- Elle n'est pas validée par Apple (il faut un compte développeur payant) : à la première ouverture, Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».

## Agents et voix

- Les agents viennent de TRACKR (`andrea-ai992/trackr-ai-hub`) : AnDy, TriJournée, CarnetSport, CoachHabitudes, Scheduler, Priorités et ReportBot. C'est le robot Discord de TRACKR qui répond, avec son IA gratuite (Groq). Aucune clé à coller, aucun compte à relier. Consignes et formats : `bot/journee.js` dans TRACKR. Ce qu'on apprend à ces agents sur Discord sert aussi ici.
- Chemin : l'appli dépose la demande dans le relais `ma-journee-agents` ; le robot vient la chercher, répond, et la ligne est effacée. Le robot signe avec une clé tirée de son jeton Discord ; le relais lit la moitié publique sur `trackr-app-nu.vercel.app/api/memory?type=journee`.
- Mise en place, une seule fois, dans Supabase (projet « appli-cuisine ») : lancer `comptes/ma_journee_agents.sql` dans SQL Editor, puis créer la fonction `ma-journee-agents` avec `serveur/ma-journee-agents/index.ts`, « Verify JWT » désactivé (elle vérifie elle-même le compte et le robot). Aucun secret à créer.
- Un changement du relais doit être recollé et déployé dans Supabase. Un changement des consignes passe par une pull request dans TRACKR, puis la mise à jour du robot.
- Chaque personne active ses agents dans Réglages. Sans eux, sans réseau ou quand le quota gratuit est fini, l'appli comprend les phrases simples avec ses propres règles.
- Lieux : `sources/villes.txt` contient les communes de France, de la plus peuplée à la moins peuplée (paquet `@etalab/decoupage-administratif`, MIT). `ville()` y cherche le nom qui se prononce pareil quand la dictée se trompe, sur l'appareil. Un lieu déjà noté passe en premier.
- Toute action passe par `FAIT` dans `voix.js`, qui la vérifie. Une suppression demande toujours un oui.
- Aucun chiffre Whoop dans ce qui est envoyé (`vus`, `not` et `gW` dans le module `IA`).
