begin;
create schema if not exists private;
-- Populate separately through the trusted SQL editor, never in client code.
create table private.lms_admins(email text primary key);
alter table private.lms_admins enable row level security;
revoke all on private.lms_admins from public, anon, authenticated;

create table public.enrollments(
  student_id uuid references auth.users(id) on delete cascade,
  course_id text not null,
  enrolled_at timestamptz not null default now(),
  expires_at timestamptz,
  primary key(student_id, course_id)
);
alter table public.enrollments enable row level security;
revoke all on public.enrollments from anon, authenticated, public;
grant select on public.enrollments to authenticated;
create policy read_own on public.enrollments for select to authenticated
  using(student_id=(select auth.uid()));

create function public.lms_account() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  privileged boolean;
begin
  if me is null or not exists (
    select 1 from auth.users
    where id=me and email_confirmed_at is not null and deleted_at is null
  ) then
    raise exception 'Verified login required';
  end if;
  select exists (
    select 1 from auth.users u join private.lms_admins a
    on a.email=lower(u.email) where u.id=me
  ) into privileged;
  return jsonb_build_object(
    'admin', privileged,
    'courses', (select count(*) from public.enrollments
      where student_id=me and (expires_at is null or expires_at>now())),
    'members', case when privileged then (
      select jsonb_agg(jsonb_build_object(
        'email',email,'verified',email_confirmed_at is not null
      ) order by created_at desc)
      from (select email,email_confirmed_at,created_at from auth.users
        where deleted_at is null and email is not null
        order by created_at desc limit 50) u
    ) end
  );
end $$;
revoke all on function public.lms_account() from public,anon;
grant execute on function public.lms_account() to authenticated;
commit;
