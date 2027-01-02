begin;
create table public.lesson_progress (
 student_id uuid references auth.users on delete cascade,
 course_id text check(course_id in ('rag','ml')),
 lesson integer check(lesson between 0 and 3),
 position_seconds integer not null default 0 check(position_seconds between 0 and 86400),
 completed boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key(student_id,course_id,lesson)
);
alter table public.lesson_progress enable row level security;
revoke all on public.lesson_progress from public,anon,authenticated;
grant select,insert,update on public.lesson_progress to authenticated;
create policy own_learning on public.lesson_progress for all to authenticated
using(student_id=auth.uid() and (exists(select 1 from public.enrollments e
 where e.student_id=auth.uid() and e.course_id=lesson_progress.course_id
 and (e.expires_at is null or e.expires_at>now()))
 or (public.lms_account()->>'admin')='true'));
create function public.enroll_student(student_email text, course text) returns text
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if (public.lms_account()->>'admin') is distinct from 'true' then raise exception 'Admin required'; end if;
 if course not in ('rag','ml') then raise exception 'Unknown course'; end if;
 select id into target from auth.users where lower(email)=lower(trim(student_email))
 and email_confirmed_at is not null and deleted_at is null and not is_sso_user;
 if target is null then return 'No verified student found for that email.'; end if;
 insert into public.enrollments(student_id,course_id) values(target,course)
 on conflict(student_id,course_id) do update set expires_at=null,enrolled_at=now()
 where enrollments.expires_at<=now();
 if not found then return 'Already enrolled.'; end if;
 return 'Enrollment confirmed.';
end $$;
revoke all on function public.enroll_student(text,text) from public,anon;
grant execute on function public.enroll_student(text,text) to authenticated;
commit;
