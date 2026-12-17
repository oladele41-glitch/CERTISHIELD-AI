-- CERTISHIELD AI — Supabase foundation
-- Run in Supabase SQL Editor after creating a project.
-- This creates tenant-scoped metadata tables. It does not create Storage policies.

create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','quality_manager','viewer')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 180),
  country text,
  category text,
  contact_name text,
  contact_email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  supplier_id uuid not null,
  title text not null check (length(trim(title)) between 2 and 240),
  document_type text not null default 'other',
  storage_path text not null unique,
  original_file_name text not null,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 20971520),
  reference_number text,
  issue_date date,
  expiry_date date,
  review_status text not null default 'pending_review'
    check (review_status in ('pending_review','approved','rejected')),
  extracted_data jsonb not null default '{}'::jsonb,
  reviewer_notes text,
  uploaded_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (supplier_id, organization_id)
    references public.suppliers(id, organization_id) on delete cascade
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists suppliers_org_idx on public.suppliers(organization_id);
create index if not exists documents_org_expiry_idx on public.documents(organization_id, expiry_date);
create index if not exists documents_supplier_idx on public.documents(supplier_id);
create index if not exists audit_events_org_created_idx on public.audit_events(organization_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists suppliers_set_updated_at on public.suppliers;
create trigger suppliers_set_updated_at before update on public.suppliers
for each row execute function public.set_updated_at();
drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at before update on public.documents
for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.suppliers enable row level security;
alter table public.documents enable row level security;
alter table public.audit_events enable row level security;

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_org and user_id = auth.uid()
  );
$$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_org and user_id = auth.uid() and role = any(allowed_roles)
  );
$$;

drop policy if exists "members read organizations" on public.organizations;
create policy "members read organizations" on public.organizations
for select to authenticated using (public.is_org_member(id));
drop policy if exists "authenticated create organizations" on public.organizations;
create policy "authenticated create organizations" on public.organizations
for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "members read memberships" on public.organization_members;
create policy "members read memberships" on public.organization_members
for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "users add themselves as initial owner" on public.organization_members;
create policy "users add themselves as initial owner" on public.organization_members
for insert to authenticated with check (
  user_id = auth.uid() and role = 'owner'
  and not exists (select 1 from public.organization_members m where m.organization_id = organization_members.organization_id)
);

drop policy if exists "members read suppliers" on public.suppliers;
create policy "members read suppliers" on public.suppliers
for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "editors add suppliers" on public.suppliers;
create policy "editors add suppliers" on public.suppliers
for insert to authenticated with check (public.has_org_role(organization_id, array['owner','admin','quality_manager']));
drop policy if exists "editors update suppliers" on public.suppliers;
create policy "editors update suppliers" on public.suppliers
for update to authenticated using (public.has_org_role(organization_id, array['owner','admin','quality_manager']))
with check (public.has_org_role(organization_id, array['owner','admin','quality_manager']));
drop policy if exists "admins delete suppliers" on public.suppliers;
create policy "admins delete suppliers" on public.suppliers
for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin']));

drop policy if exists "members read documents" on public.documents;
create policy "members read documents" on public.documents
for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "editors add documents" on public.documents;
create policy "editors add documents" on public.documents
for insert to authenticated with check (
  uploaded_by = auth.uid()
  and public.has_org_role(organization_id, array['owner','admin','quality_manager'])
);
drop policy if exists "editors update documents" on public.documents;
create policy "editors update documents" on public.documents
for update to authenticated using (public.has_org_role(organization_id, array['owner','admin','quality_manager']))
with check (public.has_org_role(organization_id, array['owner','admin','quality_manager']));
drop policy if exists "admins delete documents" on public.documents;
create policy "admins delete documents" on public.documents
for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin']));

drop policy if exists "members read audit events" on public.audit_events;
create policy "members read audit events" on public.audit_events
for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "members create audit events" on public.audit_events;
create policy "members create audit events" on public.audit_events
for insert to authenticated with check (
  actor_id = auth.uid() and public.is_org_member(organization_id)
);

-- Create a PRIVATE Storage bucket named "supplier-documents" in Supabase.
-- Add and test Storage RLS policies before accepting real uploads.
-- Never expose the Supabase service_role key in browser code.
