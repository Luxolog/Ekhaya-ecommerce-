-- Merchant-owned setup progress: persists onboarding completion between sessions.
-- This stores checklist progress only; publishing and SEO/feed status remain separately verified.
create table if not exists public.store_setup_progress (
  store_id uuid primary key references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  steps jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.store_setup_progress enable row level security;

drop policy if exists "Store members can read setup progress" on public.store_setup_progress;
create policy "Store members can read setup progress"
  on public.store_setup_progress for select
  using (
    user_id = auth.uid()
    and (
      exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
      or exists (select 1 from public.store_members sm where sm.store_id = store_id and sm.user_id = auth.uid())
    )
  );

drop policy if exists "Store members can insert setup progress" on public.store_setup_progress;
create policy "Store members can insert setup progress"
  on public.store_setup_progress for insert
  with check (
    user_id = auth.uid()
    and (
      exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
      or exists (select 1 from public.store_members sm where sm.store_id = store_id and sm.user_id = auth.uid())
    )
  );

drop policy if exists "Store members can update setup progress" on public.store_setup_progress;
create policy "Store members can update setup progress"
  on public.store_setup_progress for update
  using (
    user_id = auth.uid()
    and (
      exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
      or exists (select 1 from public.store_members sm where sm.store_id = store_id and sm.user_id = auth.uid())
    )
  )
  with check (
    user_id = auth.uid()
    and (
      exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
      or exists (select 1 from public.store_members sm where sm.store_id = store_id and sm.user_id = auth.uid())
    )
  );

create index if not exists store_setup_progress_user_id_idx on public.store_setup_progress(user_id);
