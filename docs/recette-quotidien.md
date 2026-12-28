# Recette Quotidien du 28 décembre 2026

Périmètre des tickets #20 à #31. Données fictives uniquement. Aucun accès à la production.

## Décisions validées

- Un UID représente une personne. Deux UID restent distincts même avec la même adresse. Un administrateur peut saisir pour la personne sélectionnée.
- Le relevé sert à préparer la déclaration. Il faut vérifier les valeurs selon le contrat. Aucune déclaration transmise.
- Le mois initial est le mois courant à Paris. Les instants sont conservés en millisecondes. Les jours civils utilisent Europe/Paris. Une heure inexistante est refusée, une heure répétée saisie utilise la première occurrence. Une date inchangée conserve son instant.
- Seuls les administrateurs actifs peuvent lire et écrire les prix. L’ancien accueil et la gestion tarifaire lisaient PriceTimeInterval via usePriceIntervals. Le nouveau chargement réserve les prix et les profils globaux aux admins. Livrer les règles et le client ensemble.

## Reproduction

Après `npm ci`, avec Chromium Playwright et Java disponibles, exécuter à la racine du dépôt les commandes ci-dessous.

| Commande | Résultat local |
|---|---|
| `npm test` | 18 tests réussis, dont nuits de changement d’heure et regroupement en centimes |
| `npm run test:rules` | Permissions OK, projet demo-timer, Firestore et Realtime Database |
| `npm run test:e2e` | 63 réussites sur trois configurations Chromium |
| `npm run build` | TypeScript et Vite réussis, avertissement de taille du fichier JS principal (867,32 Ko, 266,09 Ko gzip) |

| Scénarios | Couverture |
|---|---|
| R01, R13, R16 | Rôle, liens directs, rechargement, retour, clavier, focus et thème |
| R02 à R05 | Double envoi, nuit explicite, reprise, erreur puis correction et changement de mois |
| R06 et R07 | Janvier, mois dernier, sélection et propriétaire après rechargement |
| R08 et R09 | Exemples chiffrés, tarifs historiques et absents, copie autorisée et refusée |
| R10 à R12 | Approbation, demande périmée, filtres, conflit inclusif et désactivation |
| R14 et R15 | Annulation sur plusieurs jours, retour à juin 2025 et refus des gardes tierces |

Les fichiers e2e/quotidien.pw.ts, e2e/issues.pw.ts et e2e/parcours.pw.ts utilisent un adaptateur local. Le script scripts/check-rules.mjs contrôle les autorisations dans les émulateurs. Les captures restent dans node_modules/.cache/captures par défaut.

Les cinq écrans principaux sont contrôlés en clair et sombre à 320, 390, 768 et 1 280 px. La recette vérifie le débordement, les cibles de 44 px, les libellés et les contrastes détectables par axe-core. Le test de zoom applique un zoom CSS de 200 % à 640 px. Il ne couvre ni le zoom natif de tous les navigateurs ni une lecture avec technologie d’assistance. Les dates historiques sont vérifiées sur des exemples synthétiques.
## Conditions de mise en service

Le client et les règles Realtime Database fonctionnent sur le forfait Spark, sans Cloud Functions. Publier les règles et le client ensemble. Aucun déploiement effectué. Voir les [contrôles et limites de l’association et du retrait](securite-firebase.md#association-manuelle-et-retrait).

Les exemples historiques simulés couvrent les prix en millisecondes et ISO ainsi que les anciennes gardes longues. Aucune donnée réelle n’a été lue. La conformité des archives réelles au fuseau retenu reste à vérifier avant mise en production.

## Revue après le premier commit

Les trois observations de conception ont été traitées par une résolution commune des identités, un mode unique de date de départ et le déplacement de la transaction tarifaire dans le module de données.

Les trois écarts fonctionnels ont été corrigés. Les règles contrôlent la paire UID et adresse enregistrée lors de la connexion. Les gardes sans date exploitable disposent d’une liste de correction hors période. Le texte copié reprend le libellé distinct de chaque compte homonyme sans exposer l’UID.
