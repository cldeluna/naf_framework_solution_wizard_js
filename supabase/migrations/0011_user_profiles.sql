-- =====================================================================
-- 0011_user_profiles.sql  (User profile defaults, 2026-12-04)
--
-- One private row per signed-in user holding the "about me" answers the
-- wizard re-asks on every submission: author name + My Role (who / skills).
-- The wizard COPIES these into a new submission's empty fields (snapshot,
-- never a live link): editing a submission never changes the profile, and
-- editing the profile never changes past submissions. No change to the
-- wizard payload format or to initiatives/solutions.
--
-- Deliberately NOT here: the delivery team (my_role.developer). It is a
-- per-project choice, asked on the Staffing & Timeline piece.
--
-- Privacy: owner-only. No admin read policy and no catalog view — a
-- profile is only ever visible to the user it belongs to. Values become
-- visible to others only when the user submits them in an initiative,
-- exactly as today.
--
-- Additive and idempotent.
-- =====================================================================

create table if not exists public.user_profiles (
    user_id        uuid primary key references auth.users(id) on delete cascade,
    -- limits mirror the wizard payload: initiative.author 100,
    -- my_role.who 200, my_role.skills 300
    author         text not null default '' check (char_length(author) <= 100),
    my_role_who    text not null default '' check (char_length(my_role_who) <= 200),
    my_role_skills text not null default '' check (char_length(my_role_skills) <= 300),
    created_at     timestamptz not null default now(),
    updated_at     timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists user_profiles_select on public.user_profiles;
create policy user_profiles_select on public.user_profiles
    for select to authenticated using (user_id = auth.uid());

drop policy if exists user_profiles_insert on public.user_profiles;
create policy user_profiles_insert on public.user_profiles
    for insert to authenticated with check (user_id = auth.uid());

drop policy if exists user_profiles_update on public.user_profiles;
create policy user_profiles_update on public.user_profiles
    for update to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

drop policy if exists user_profiles_delete on public.user_profiles;
create policy user_profiles_delete on public.user_profiles
    for delete to authenticated using (user_id = auth.uid());

revoke all on public.user_profiles from anon, authenticated;
grant select, insert, update, delete on public.user_profiles to authenticated;

-- Sanitize text + maintain updated_at regardless of write path
-- (mirrors sanitize_initiative from migration 0005).
create or replace function public.sanitize_user_profile()
returns trigger language plpgsql as $$
begin
    new.author         := trim(public.clean_text(new.author));
    new.my_role_who    := trim(public.clean_text(new.my_role_who));
    new.my_role_skills := trim(public.clean_text(new.my_role_skills));
    new.updated_at     := now();
    return new;
end;
$$;

drop trigger if exists trg_sanitize_user_profile on public.user_profiles;
create trigger trg_sanitize_user_profile
    before insert or update on public.user_profiles
    for each row execute function public.sanitize_user_profile();
