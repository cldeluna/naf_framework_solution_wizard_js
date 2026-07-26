-- =====================================================================
-- 0010_problem_statement_admin.sql  (Admin CRUD, 2026-07-26)
--
-- migration 0009 gave problem_statements SELECT (anon+authenticated) and
-- INSERT (authenticated, for the wizard's find-or-create RPC), but no
-- UPDATE/DELETE policy — with RLS enabled that means both were silently
-- denied to everyone, including admins. This adds admin-only UPDATE/DELETE
-- so the Admin console can rename, delete, and merge problem statements.
--
-- Additive and idempotent.
-- =====================================================================

drop policy if exists problem_statements_update on public.problem_statements;
create policy problem_statements_update on public.problem_statements
    for update to authenticated
    using (public.is_admin())
    with check (public.is_admin());

drop policy if exists problem_statements_delete on public.problem_statements;
create policy problem_statements_delete on public.problem_statements
    for delete to authenticated
    using (public.is_admin());

-- Defense-in-depth: sanitize title on insert/update regardless of path
-- (the wizard's get_or_create RPC already cleans it; this covers direct
-- admin edits too) — mirrors sanitize_initiative from migration 0005.
create or replace function public.sanitize_problem_statement()
returns trigger language plpgsql as $$
begin
    new.title := public.clean_text(new.title);
    return new;
end;
$$;

drop trigger if exists trg_sanitize_problem_statement on public.problem_statements;
create trigger trg_sanitize_problem_statement
    before insert or update on public.problem_statements
    for each row execute function public.sanitize_problem_statement();
