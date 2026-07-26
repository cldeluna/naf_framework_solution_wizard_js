# Problem Statement Repository — Strategy

## Goal

Today "Problem Statement" is a single required free-text field
(`initiative.problem_statement`, up to 2000 chars) that every submitter
writes from scratch. Two initiatives solving the exact same underlying
problem end up with two unrelated blobs of text — there's no way to see
"who else has faced this" or browse solutions by the problem they address.

The goal: let people **pick an existing problem statement** that matches
their situation instead of re-writing one, while still allowing a
brand-new one to be typed freely if nothing fits. Over time this builds a
real repository: **one problem statement → many use cases / solutions**.

## Data model

A new shared lookup table, `problem_statements`, holds each distinct
problem statement title once:

```
problem_statements
  id          uuid primary key
  title       text not null
  created_at  timestamptz

initiatives
  ...
  problem_statement_id  uuid references problem_statements(id) on delete set null
```

`initiatives.problem_statement` (the existing free-text field) is kept,
but changes meaning: it's no longer the identity of the problem, just
optional **per-submission elaboration** — additional detail specific to
one person's situation, layered on top of the shared title.

This is deliberately **relational, not a reused string column**. A plain
string would let the same words appear on many rows, but there'd be no way
to answer "show me every initiative for this problem statement," no single
place to hang a canonical description later, and no protection against the
same problem statement quietly forking into slightly different spellings
across rows. A shared row with an FK gives us all three for free.

The wizard's in-memory payload and form UI stay simple despite this: they
only ever handle a plain `problem_statement_title` string field (exactly
like `category`/`itil_category` are plain validated strings client-side
even though they are conceptually curated). All of the relational behavior
— dedup, shared identity, the FK itself — lives entirely in the Supabase
migration and the `catalog.ts` save/load path via a `get_or_create`
RPC call. The UI never needs to know a `problem_statements.id` exists.

## Dedup / normalization rule

Titles are deduplicated **case- and whitespace-insensitively**
(`lower(trim(title))` is the unique key). Without this, "Slow VLAN
Deployment" and "slow vlan deployment " would silently create two separate
rows instead of sharing one — defeating the point of a shared repository.
Find-or-create happens atomically server-side (a `plpgsql` function using
`insert ... on conflict ... do nothing` then a fallback `select`), so two
people saving the same new title at the same time can't create duplicate
rows either.

## Visibility rule

Problem statement **titles are public** — visible to signed-in and
anonymous visitors alike, via a public `problem_statement_titles` view
(title + usage count, no sensitive data). This is unchanged from, and
consistent with, the existing "teaser" design (migration `0008`): the
per-submission **detail** text (`initiatives.problem_statement`, and
everything else about a specific submission) stays gated behind sign-in
exactly as it does today. Only the short, reusable title becomes
universally visible — that's the part meant to be discovered and reused.

## Out of scope for this pass

Explicitly deferred as natural fast-follows once the base repository
exists — not built now:

- **Editing / merging / admin-curating problem statements** after
  creation (e.g. an admin merging two near-duplicate titles that dodged
  the normalization rule, or editing a typo'd title used by many
  initiatives).
- **A "browse by problem statement" grouped view** on the Solutions/
  catalog page (e.g. cards grouped under their shared problem statement
  rather than the current flat initiative list).
- **Backfilling existing initiatives** with a `problem_statement_id`.
  There's no short-title data on old rows to derive one from (the
  existing `problem_statement` field is a long narrative, not a title),
  so pre-existing initiatives simply have `problem_statement_id = null`
  until resaved with a picked/typed title — the same "stays null until
  re-saved" precedent used for `itil_category` in migration `0006`.
