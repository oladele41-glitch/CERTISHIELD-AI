# CERTISHIELD AI

Supplier-document management workspace for food and agrifood businesses.

## Current state

This repository contains a React + TypeScript + Vite front-end prototype and a GitHub Actions deployment workflow. The visible dashboard uses illustrative sample data. It is not yet a production SaaS: authentication, customer database, private file storage, OCR/AI extraction, scheduled email alerts, billing and live multi-user workspaces are not connected.

## Stack

- React 18, TypeScript, Vite
- Lucide icons
- Supabase foundation (schema prepared; project not connected)
- GitHub Actions + GitHub Pages

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build`.

## Publish on GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. Ensure Actions are allowed to run for this repository.
4. Push to `main` or manually run the workflow in the Actions tab.

The workflow builds the app and deploys the `dist` directory. Vite's base path is configured for this repository name.

## Supabase setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Create a **private** Storage bucket named `supplier-documents`.
5. Add and test Storage RLS policies before uploading real files.
6. Connect authentication and organization membership in the app.
7. Replace demo arrays with authenticated database queries.

Never put a service-role key in frontend code. Do not use real supplier documents until authentication, database RLS, Storage RLS, backups and access controls have been tested.

## Product and compliance boundaries

CERTISHIELD helps teams organize documents and track dates. AI extraction, when added, must be presented as assistance requiring human review. The product must not claim to issue certificates, certify suppliers, or guarantee legal/regulatory compliance.

## Release checklist

- [ ] Enable GitHub Pages with GitHub Actions
- [ ] Connect Supabase project and environment variables
- [ ] Implement sign-up, sign-in, password reset and organization onboarding
- [ ] Verify tenant isolation with two separate test organizations
- [ ] Configure private Storage policies and file-size/type validation
- [ ] Implement supplier and document CRUD
- [ ] Implement human review of extracted fields
- [ ] Implement expiry calculations and scheduled notifications
- [ ] Add audit history and exports
- [ ] Add privacy policy, terms, data-retention and deletion process
- [ ] Configure billing only after pilot testing
- [ ] Run security and mobile usability tests
