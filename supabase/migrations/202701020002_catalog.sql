begin;
create table public.course_store (
 id text primary key,
 draft jsonb not null,
 published jsonb,
 revision integer not null default 1,
 listed boolean not null default false
);
alter table public.course_store enable row level security;
revoke all on public.course_store from public,anon,authenticated;
grant select,insert,update on public.course_store to service_role;
alter table public.lesson_progress drop constraint lesson_progress_course_id_check,
 drop constraint lesson_progress_lesson_check,
 add constraint valid_lesson check(lesson>=0 and length(course_id) between 1 and 64);
create or replace function public.enroll_student(student_email text, course text) returns text
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if (public.lms_account()->>'admin') is distinct from 'true' then raise exception 'Admin required'; end if;
 if not coalesce((select listed from public.course_store where id=course),course in ('rag','ml'),false) then raise exception 'Unknown course'; end if;
 select id into target from auth.users where lower(email)=lower(trim(student_email))
 and email_confirmed_at is not null and deleted_at is null and not is_sso_user;
 if target is null then return 'No verified student found for that email.'; end if;
 insert into public.enrollments(student_id,course_id) values(target,course)
 on conflict(student_id,course_id) do update set expires_at=null,enrolled_at=now()
 where enrollments.expires_at<=now();
 if not found then return 'Already enrolled.'; end if;
 return 'Enrollment confirmed.';
end $$;
commit;
