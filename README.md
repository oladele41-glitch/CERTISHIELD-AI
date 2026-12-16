# CERTISHIELD AI

Workspace de gestion documentaire fournisseurs pour les entreprises agroalimentaires.

## Stack
- React + TypeScript + Vite
- Supabase prévu pour l'authentification, PostgreSQL et le stockage privé
- Interface française/anglaise à finaliser

## Démarrage local
```bash
npm install
npm run dev
```

Copier `.env.example` vers `.env.local` et renseigner les clés Supabase lorsque le projet Supabase sera créé.

## État du projet
Première étape : socle de l'application et interface MVP. Les données affichées dans cette première interface sont des exemples de démonstration. Aucun document n'est encore envoyé vers un serveur et aucune analyse IA ou alerte réelle n'est activée.

## Sécurité
Ne jamais placer une clé `service_role` dans le navigateur. Les documents fournisseurs devront être stockés dans un bucket privé avec contrôle d'accès par organisation (RLS).