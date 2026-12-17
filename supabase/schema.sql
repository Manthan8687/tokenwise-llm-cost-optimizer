create table if not exists public.reports (
  id uuid primary key,
  created_at timestamptz not null default now(),
  report jsonb not null,
  email text not null,
  company text
);
create index if not exists reports_created_at_idx on public.reports(created_at desc);
alter table public.reports enable row level security;
-- Service role is used only in server routes. Never expose SUPABASE_SERVICE_ROLE_KEY in the browser.
-- Add an appropriate retention policy and restrict all public client access before production.
