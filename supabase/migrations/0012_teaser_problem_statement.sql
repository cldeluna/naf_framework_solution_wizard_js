-- =====================================================================
-- 0012_teaser_problem_statement.sql  (Streamlined Problem Statement, 2026-12-04)
--
-- The wizard no longer asks for an Abstract (initiatives.description); the
-- free-text Problem Statement (initiatives.problem_statement) is now the
-- required summary and becomes the catalog card text. Anonymous visitors
-- read cards from teaser_initiatives (0008/0009), which did not expose
-- problem_statement — this appends it.
--
-- Privacy: problem_statement is the submitter's own description of the
-- problem, written for the public catalog (same nature as the Abstract it
-- replaces). Still excluded from the teaser: payload, contact fields,
-- owner_id, use case, workflow.
--
-- CREATE OR REPLACE VIEW may only append columns, so the existing column
-- list (from 0009) is repeated unchanged with problem_statement last.
-- Additive and idempotent. The app falls back gracefully if this has not
-- been applied yet (cards show the older Abstract instead).
-- =====================================================================

create or replace view public.teaser_initiatives as
select
    i.id,
    i.title,
    i.description,     -- the Abstract field (no longer asked; older rows only)
    i.itil_category,
    i.category,
    i.created_at,
    ps.title as problem_statement_title,
    i.problem_statement
from public.initiatives i
left join public.problem_statements ps on ps.id = i.problem_statement_id;

revoke all on public.teaser_initiatives from anon, authenticated;
grant select on public.teaser_initiatives to anon;
