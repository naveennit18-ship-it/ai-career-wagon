begin;
create table public.lms_attempts(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references auth.users on delete cascade,
 course_id text not null, lesson integer not null, version text not null,
 kind text not null check(kind in ('quiz','assignment')),
 state text not null check(state in ('passed','retry','pending','approved','revise')),
 response jsonb not null, score integer check(score between 0 and 100),
 feedback text not null default '', reviewed_by uuid, submitted_at timestamptz not null default now(), reviewed_at timestamptz
);
create unique index lms_final_attempt on public.lms_attempts(student_id,course_id,lesson,version) where state in ('pending','approved','passed');
create index lms_student_attempts on public.lms_attempts(student_id,course_id,submitted_at desc);
create table public.lms_certificates(
 id uuid primary key default gen_random_uuid(), student_id uuid not null references auth.users on delete cascade,
 course_id text not null, title text not null, recipient text not null, issued_at timestamptz not null default now(),
 unique(student_id,course_id)
);
alter table public.lms_attempts enable row level security;
alter table public.lms_certificates enable row level security;
revoke all on public.lms_attempts,public.lms_certificates from public,anon,authenticated;
grant select,insert on public.lms_attempts,public.lms_certificates to service_role;
grant update(state,feedback,score,reviewed_by,reviewed_at) on public.lms_attempts to service_role;
grant select on public.lesson_progress,public.enrollments to service_role;
commit;
