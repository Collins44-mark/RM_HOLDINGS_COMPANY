-- Let Rice Mill staff delete a customer storage account and its profile.
-- Existing row-level policies already limit this to the user's business unit.

grant delete on public.rice_storage_movements to authenticated;
grant delete on public.rice_service_income to authenticated;
grant delete on public.rice_storage_accounts to authenticated;
grant delete on public.rice_parties to authenticated;
