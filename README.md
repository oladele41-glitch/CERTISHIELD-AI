# CERTISHIELD AI

Workspace de gestion documentaire fournisseurs pour les entreprises agroalimentaires.

## État actuel

Le dépôt contient une application React + TypeScript + Vite publiée sur GitHub Pages et connectée au projet Supabase **CertiTrack**.

Fonctions actuellement intégrées :
- Inscription et connexion par e-mail / mot de passe via Supabase Auth.
- Création du premier espace entreprise et attribution du rôle propriétaire.
- Gestion des fournisseurs (ajout, recherche, suppression).
- Dépôt de documents PDF, JPG et PNG (20 Mo maximum).
- Stockage privé des fichiers dans le bucket `supplier-documents`.
- Consultation par URL signée temporaire et suppression des documents.
- Tableau de bord calculé à partir des données réelles, avec suivi des échéances et alertes visibles.
- Isolation des données par organisation avec Row Level Security.

## Architecture

- React 18, TypeScript, Vite
- Supabase Auth, PostgreSQL et Storage
- GitHub Actions + GitHub Pages

Le navigateur utilise uniquement la clé Supabase **publishable**. Aucune clé `service_role` n'est intégrée au code client. Les permissions sont appliquées par les politiques RLS PostgreSQL et Storage.

## Déploiement

Application : https://oladele41-glitch.github.io/CERTISHIELD-AI/

Le workflow `.github/workflows/deploy.yml` construit le projet avec `npm run build` puis publie `dist` sur GitHub Pages.

## Base Supabase

Projet : `CertiTrack` (région Europe Ouest).

Migrations appliquées :
- `20261217073745` — `certishield_core_schema_rls`
- `20261217073821` — `supplier_documents_private_storage`
- `20261217073936` — `organization_onboarding_rpc`
- `20261217074230` — `harden_organization_rpc_invoker`

Tables : `organizations`, `organization_members`, `suppliers`, `documents`, `audit_events`.

Bucket privé : `supplier-documents`. Formats autorisés : PDF, JPEG, PNG. Taille maximale : 20 Mo.

## Configuration Auth requise

Dans Supabase → Authentication → URL Configuration :
- Site URL : `https://oladele41-glitch.github.io/CERTISHIELD-AI/`
- Ajouter cette même adresse à la liste des Redirect URLs.

Les e-mails de confirmation doivent être testés avant l'ouverture aux utilisateurs.

## Limites à ce stade

- L'extraction OCR/IA n'est pas encore intégrée.
- Les alertes sont visibles dans l'application, mais aucun e-mail ou WhatsApp automatique n'est encore envoyé.
- Les rôles sont stockés et contrôlés par RLS ; l'invitation et la gestion d'équipe ne sont pas encore développées.
- Les paiements et abonnements ne sont pas configurés.
- Les tests d'isolation avec deux comptes d'entreprises distinctes restent à effectuer.
- Les pages légales, politique de confidentialité, rétention et suppression des données doivent être finalisées avant commercialisation.

CERTISHIELD AI aide à organiser les documents et à suivre leurs dates. Il ne délivre pas de certification et ne garantit pas à lui seul la conformité réglementaire. Toute donnée extraite automatiquement devra être vérifiée par un humain.

## Développement local

```bash
npm install
npm run dev
npm run build
``


## Release note

The application source is connected to the live Supabase project; check the deployment workflow before sharing the public URL.
