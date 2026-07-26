-- =====================================================================
-- 0009_problem_statements.sql  (problem statement repository, 2026-07-26)
--
-- Introduces a shared `problem_statements` lookup table so submitters can
-- pick an existing problem statement instead of writing a new one each
-- time, building up a real "one problem statement -> many initiatives"
-- repository. See Problem_Statement_Strategy.md at the repo root for the
-- full design rationale.
--
-- Additive and idempotent. Existing initiatives keep problem_statement_id
-- NULL until re-saved with a picked/typed title (same precedent as
-- itil_category in migration 0006) — there is no short-title data on old
-- rows to backfill from.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. problem_statements: shared, case/whitespace-insensitive-unique titles.
-- ---------------------------------------------------------------------
create table if not exists public.problem_statements (
    id         uuid primary key default gen_random_uuid(),
    title      text not null,
    created_at timestamptz not null default now()
);

create unique index if not exists idx_problem_statements_title_norm
    on public.problem_statements (lower(trim(title)));

alter table public.problem_statements enable row level security;

drop policy if exists problem_statements_select on public.problem_statements;
create policy problem_statements_select on public.problem_statements
    for select to anon, authenticated using (true);

drop policy if exists problem_statements_insert on public.problem_statements;
create policy problem_statements_insert on public.problem_statements
    for insert to authenticated with check (true);

revoke all on public.problem_statements from anon, authenticated;
grant select on public.problem_statements to anon, authenticated;
grant insert on public.problem_statements to authenticated;

-- ---------------------------------------------------------------------
-- 2. initiatives.problem_statement_id — FK to the shared row.
-- ---------------------------------------------------------------------
alter table public.initiatives
    add column if not exists problem_statement_id uuid
        references public.problem_statements(id) on delete set null;

create index if not exists idx_initiatives_problem_statement_id
    on public.initiatives(problem_statement_id);

-- authenticated reads go through catalog_initiatives (column-restricted
-- base-table SELECT, per 0007) — extend that allowlist with the new column.
grant select (problem_statement_id) on public.initiatives to authenticated;

-- ---------------------------------------------------------------------
-- 3. get_or_create_problem_statement — atomic find-or-create, called via
--    RPC at save time so two simultaneous savers of a brand-new title
--    can't create duplicate rows.
-- ---------------------------------------------------------------------
create or replace function public.get_or_create_problem_statement(p_title text)
returns uuid
language plpgsql as $$
declare
    v_id    uuid;
    v_clean text := public.clean_text(p_title);
begin
    if v_clean is null or trim(v_clean) = '' then
        return null;
    end if;

    insert into public.problem_statements (title)
        values (trim(v_clean))
        on conflict (lower(trim(title))) do nothing
        returning id into v_id;

    if v_id is null then
        select id into v_id from public.problem_statements
            where lower(trim(title)) = lower(trim(v_clean));
    end if;

    return v_id;
end;
$$;

grant execute on function public.get_or_create_problem_statement(text) to authenticated;

-- ---------------------------------------------------------------------
-- 4. problem_statement_titles — public dropdown source (title + usage).
-- ---------------------------------------------------------------------
create or replace view public.problem_statement_titles as
select
    ps.id,
    ps.title,
    count(i.id) as usage_count
from public.problem_statements ps
left join public.initiatives i on i.problem_statement_id = ps.id
group by ps.id, ps.title
order by usage_count desc, ps.title asc;

revoke all on public.problem_statement_titles from anon, authenticated;
grant select on public.problem_statement_titles to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Join the shared title into the existing read views. Column lists are
--    copied from 0007 (catalog_initiatives) / 0008 (teaser_initiatives)
--    with problem_statement_title appended — CREATE OR REPLACE VIEW keeps
--    the views' existing grants intact, re-issued below for clarity.
-- ---------------------------------------------------------------------
create or replace view public.catalog_initiatives as
select
    i.id, i.owner_id, i.author, i.title, i.description, i.itil_category, i.category,
    i.problem_statement, i.use_case, i.expected_use, i.error_conditions, i.assumptions,
    i.out_of_scope, i.no_move_forward, i.no_move_forward_reasons,
    i.workflow_description, i.workflow_steps, i.my_role, i.stakeholders,
    i.dependencies, i.dependencies_narrative, i.timeline, i.summary,
    case when i.contact_ok or public.is_admin() then i.submitter_name  end as submitter_name,
    case when i.contact_ok or public.is_admin() then i.submitter_email end as submitter_email,
    i.contact_ok, i.content_hash, i.created_at, i.updated_at,
    i.problem_statement_id, ps.title as problem_statement_title
from public.initiatives i
left join public.problem_statements ps on ps.id = i.problem_statement_id;

revoke all on public.catalog_initiatives from anon, authenticated;
grant select on public.catalog_initiatives to authenticated;

create or replace view public.teaser_initiatives as
select
    i.id,
    i.title,
    i.description,     -- the Abstract field
    i.itil_category,
    i.category,
    i.created_at,
    ps.title as problem_statement_title
from public.initiatives i
left join public.problem_statements ps on ps.id = i.problem_statement_id;

revoke all on public.teaser_initiatives from anon, authenticated;
grant select on public.teaser_initiatives to anon;
