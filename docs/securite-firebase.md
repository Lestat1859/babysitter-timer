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
