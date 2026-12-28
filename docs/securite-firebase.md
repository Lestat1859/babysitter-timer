# Permissions Firebase

Le site utilise Firebase Authentication et Realtime Database, sans Cloud Functions.
La branche `access/{uid}` contient le profil de référence. Les anciens profils
Firestore sont conservés comme archive et les règles en refusent tout accès
client. La branche historique `authorizedUsers` de Realtime Database est
également fermée. Ne pas réimporter ces anciennes données sur les profils actifs.

## Administration

Une inscription crée un profil utilisateur inactif. Avant activation, vérifier
l’identité du demandeur et son UID dans Firebase Authentication. Seul un
administrateur actif peut modifier les autres profils. Il ne peut ni modifier
ni supprimer son propre profil. En cas de perte du dernier accès administrateur,
un propriétaire du projet peut rétablir le rôle et le statut du profil vérifié
depuis la console Firebase. Ne pas ouvrir les permissions globales.

Les modifications du profil sont suivies en temps réel. Les règles contrôlent
chaque requête. Une désactivation interdit les accès aux présences et aux tarifs,
sans effacer les données déjà téléchargées.

Les utilisateurs actifs peuvent consulter les tarifs, y compris les tarifs
individualisés, et gérer leurs propres présences. Pour lire leurs sessions,
ils doivent filtrer la requête par userId égal à leur UID. Les administrateurs
gèrent les tarifs et les sessions de tous les utilisateurs. Les données
historiques Iloukia sont réservées aux administrateurs en lecture seule.

## Vérifications et publication

Avec Node, Java et la CLI Firebase installés, exécuter `npm ci`, `npm test`,
`npm run test:rules`, puis `npm run build`. Les tests des permissions utilisent
les émulateurs et le projet fictif demo-timer. Vérifier la cible du build avant
de publier. Le fichier local de configuration Firebase doit rester hors de Git.

Pour une mise à jour compatible avec la structure actuelle, publier avec
`firebase deploy --project babysitting-timer --only database,firestore:rules,hosting`.
Contrôler les règles publiées et le chargement du site après chaque publication.

## App Check et clé Web

Le build de production initialise App Check avec reCAPTCHA Enterprise avant
Authentication et Realtime Database sur les deux domaines Firebase Hosting.
La clé de site reCAPTCHA est publique. Le SDK renouvelle les jetons automatiquement.
L’intégration démarre en observation. Vérifier les métriques de requêtes valides
pour chaque service avant de rendre les jetons obligatoires. Préparer alors un
fournisseur de débogage pour le développement local ou utiliser les émulateurs.
Ne jamais versionner un jeton de débogage.

La clé API Web est limitée aux deux sites HTTPS babysitting-timer.web.app et
babysitting-timer.firebaseapp.com et à localhost en HTTP sur les ports 3000
et 4173. Utiliser ces ports pour le développement et la prévisualisation.
Les sept API autorisées sont Firebase Management, Firebase Installations,
Firebase App Check, Identity Toolkit, Token Service, Firebase Rules et
Firebase Hosting. Avant de changer de domaine, ajuster les référents de
la clé Web, les domaines reCAPTCHA et Authentication et la liste du client
dans src/utils/firebase.ts.

## Migration des demandes d’accès

Déployer les règles Realtime Database avant le client qui écrit `pending`.
Une nouvelle inscription porte `pending: true`, `isActive: false` et le rôle
`user`. L’approbation depuis la liste active le compte avec le rôle
`user` et efface l’attente dans la même écriture.

Aucune réécriture des profils historiques n’est nécessaire. Sans marqueur,
un compte actif conserve son rôle et un compte inactif reste désactivé.
Les anciennes demandes sont indiscernables des désactivations. Un administrateur
doit vérifier ces comptes individuellement avant toute activation.
