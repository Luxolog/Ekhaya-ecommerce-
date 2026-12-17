-- Restrict platform owner profile access to read-only directory visibility.
-- Platform-wide profile updates are deliberately not granted by this access fix.
drop policy if exists "Users and platform owner can update profiles" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));
