-- Public, read-only access to deals and stores (writes stay blocked: no insert/update/delete policies)
create policy "Public read deals" on public.deals for select to anon, authenticated using (true);
create policy "Public read stores" on public.stores for select to anon, authenticated using (true);
-- View now runs with the caller's rights and respects RLS
alter view public.deals_with_store set (security_invoker = true);
