-- =====================================================================
-- 0013_author_verified.sql  (Author "matches sign-in" mark, 2026-12-04)
--
-- Author is free text (a person, a team, a work name) and is never tied to
-- the login. To help readers, catalog cards show "✓ matches sign-in" when
-- the Author equals the submitter's Google sign-in name (or email).
--
-- The comparison has to happen server-side: submitter_name/email are
-- masked in catalog_initiatives unless the submitter opted in (0007), so
-- the browser cannot compare them itself. This exposes ONLY a boolean,
-- never the name or email.
--
-- Match rule: case-insensitive, surrounding whitespace trimmed and inner
-- whitespace collapsed. Empty Author never matches.
--
-- CREATE OR REPLACE VIEW may only append columns, so the column list from
-- 0009 is repeated unchanged with author_verified last. Additive and
-- idempotent. The app hides the mark if this has not been applied yet.
-- =====================================================================

create or replace function public.norm_name(t text)
returns text language sql immutable as $$
    select lower(regexp_replace(trim(coalesce(t, '')), '\s+', ' ', 'g'))
$$;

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
    i.problem_statement_id, ps.title as problem_statement_title,
    (public.norm_name(i.author) <> ''
        and public.norm_name(i.author) in (public.norm_name(i.submitter_name),
                                           public.norm_name(i.submitter_email)))
        as author_verified
from public.initiatives i
left join public.problem_statements ps on ps.id = i.problem_statement_id;

revoke all on public.catalog_initiatives from anon, authenticated;
grant select on public.catalog_initiatives to authenticated;
