# CERTISHIELD AI — lancement commercial

## Positionnement

**Promesse :** savoir quels documents fournisseurs sont disponibles, valides, à renouveler ou à examiner, depuis un espace unique.

CERTISHIELD est un outil de gestion documentaire et de suivi des échéances pour les équipes qualité et achats de PME agroalimentaires, transformateurs, importateurs et distributeurs.

Il ne délivre pas de certification et ne remplace ni un auditeur, ni un responsable qualité, ni une autorité réglementaire.

## Client de départ

Ne pas viser toutes les entreprises à la fois. Commencer par un segment précis :
- PME agroalimentaires qui gèrent plusieurs fournisseurs ;
- responsable qualité, QHSE ou achats comme utilisateur principal ;
- documents fréquents : certificats sanitaires, attestations, fiches techniques, certificats qualité et déclarations de conformité.

Marchés à tester en premier : France et Belgique francophones. Suisse et Luxembourg ensuite, après validation du besoin et des obligations locales.

## Problème à vérifier en entretien

1. Où les documents fournisseurs sont-ils stockés aujourd'hui ?
2. Comment l'équipe sait-elle qu'un document arrive à expiration ?
3. Combien de fournisseurs et de documents sont suivis ?
4. Que se passe-t-il lorsqu'un document manque ou est expiré ?
5. Combien de temps est consacré chaque mois à rechercher et relancer ?
6. Qui décide d'acheter un outil et quel budget peut être engagé ?

Ne pas développer de fonctions coûteuses avant d'avoir observé ce problème chez plusieurs entreprises.

## MVP commercial recommandé

### Indispensable
- comptes utilisateurs et espaces entreprise isolés ;
- fournisseurs et contacts ;
- ajout, consultation et téléchargement de documents ;
- type, référence, date d'émission et date d'expiration ;
- validation humaine des métadonnées ;
- statuts calculés à partir des dates ;
- alertes par e-mail configurables ;
- journal des actions ;
- export simple pour revue interne.

### Après les premiers pilotes
- extraction OCR/IA avec confirmation obligatoire ;
- rôles et invitations d'équipe ;
- rapports PDF/CSV ;
- rappels automatiques avancés ;
- intégrations e-mail et outils métier.

### À ne pas construire maintenant
- certification automatique des fournisseurs ;
- moteur qui affirme qu'un document est légalement conforme ;
- intégrations complexes sans demande client ;
- application mobile native ;
- facturation automatisée avant validation de l'usage.

## Hypothèses de prix à tester

Ces prix sont des hypothèses de départ, pas des tarifs validés par le marché.

| Offre | Prix mensuel indicatif | Limites à tester |
|---|---:|---|
| Starter | 49 € | petite équipe, quota de fournisseurs et documents |
| Standard | 99 € | plusieurs utilisateurs, alertes et exports |
| Pro | 199 € | volume supérieur, rôles avancés et accompagnement |

Proposer d'abord un pilote encadré avec 2 à 3 entreprises. Demander un retour concret sur le temps gagné, les erreurs évitées et la fréquence d'utilisation avant de figer les tarifs.

## Plan de validation sur 30 jours

### Semaine 1 — comprendre
- établir une liste de 30 PME agroalimentaires ciblées ;
- contacter 10 responsables qualité/achats ;
- réaliser au moins 5 entretiens ;
- recueillir des exemples anonymisés de processus, jamais des documents confidentiels sans accord.

### Semaine 2 — tester le prototype
- faire tester l'interface à 3 personnes ;
- observer si elles comprennent le statut d'un document sans explication ;
- vérifier la recherche, l'ajout fournisseur et le parcours de dépôt ;
- noter chaque blocage et ne corriger que les problèmes récurrents.

### Semaine 3 — pilote encadré
- obtenir 1 à 2 entreprises pilotes volontaires ;
- utiliser uniquement des données autorisées et non sensibles au départ ;
- mesurer le temps de recherche, le nombre d'échéances manquées et l'usage hebdomadaire.

### Semaine 4 — décision
- continuer si les équipes reviennent spontanément et demandent à conserver l'outil ;
- ajuster le produit si le problème est réel mais le parcours trop compliqué ;
- arrêter ou repositionner si personne n'accepte de consacrer du temps ou un budget au problème.

## Indicateurs à suivre

- entreprises pilotes actives chaque semaine ;
- fournisseurs et documents réellement ajoutés ;
- taux de documents avec dates vérifiées ;
- alertes utiles confirmées par les utilisateurs ;
- temps moyen pour retrouver un document ;
- utilisateurs actifs par entreprise ;
- conversion pilote vers paiement ;
- demandes de support par compte.

## Conditions avant toute vente en production

- authentification et récupération de compte testées ;
- séparation des données entre organisations vérifiée avec des comptes distincts ;
- stockage privé et règles d'accès testés ;
- sauvegardes et suppression des données documentées ;
- politique de confidentialité, conditions d'utilisation et contrats adaptés au traitement de données ;
- conformité RGPD vérifiée avec un professionnel compétent ;
- procédure de support et de réponse aux incidents ;
- aucune donnée de démonstration affichée comme donnée client ;
- aucune promesse d'extraction IA ou d'alerte tant qu'elle n'est pas réellement opérationnelle.

## Priorité technique

1. Activer l'hébergement.
2. Créer le projet Supabase et appliquer le schéma préparé.
3. Implémenter authentification et création d'organisation.
4. Tester l'isolation multi-entreprise.
5. Connecter fournisseurs et documents à la base.
6. Ajouter un stockage privé avec politiques d'accès.
7. Implémenter les échéances calculées et les alertes.
8. Ajouter extraction assistée et validation humaine.
9. Tester avec les entreprises pilotes.
10. Ajouter les paiements uniquement après validation de l'usage.

**Règle de gestion :** ne pas vendre une fonctionnalité qui n'a pas été testée de bout en bout.
