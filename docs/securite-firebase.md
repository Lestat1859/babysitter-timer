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

Seuls les administrateurs actifs peuvent lire et modifier les tarifs. Les
utilisateurs actifs peuvent gérer leurs propres présences. Pour lire leurs sessions,
ils doivent filtrer la requête par userId égal à leur UID. Les administrateurs
gèrent les tarifs et les sessions de tous les utilisateurs. Les données
historiques Iloukia sont réservées aux administrateurs en lecture seule.

## Association manuelle et retrait

Quand un compte authentifié sans profil se connecte, le client enregistre
son adresse sous `identities/{uid}`. Les règles exigent que l’UID et l’adresse
correspondent au jeton Firebase. Un administrateur actif peut vérifier une
adresse par UID, sans pouvoir lister cette branche. L’ajout manuel compare
l’adresse à cette dernière connexion. Il ne consulte pas l’annuaire Auth en
direct et ne prouve pas la possession de la boîte mail. Vérifier le compte
dans la console avant l’attribution de droits. Une inscription avec demande
d’accès conserve son parcours d’approbation habituel.

L’application vérifie les gardes et tarifs avant de proposer le retrait et
les relit à la confirmation. Le contrôle des liens est côté client. Les règles
réservent le retrait à un autre administrateur actif, sans pouvoir garantir
l’absence de références concurrentes sur les deux autres branches. Le retrait
ne supprime ni les gardes, ni les prix, ni le compte Auth, ni la dernière
adresse enregistrée. Préférer la désactivation en cas de doute.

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
