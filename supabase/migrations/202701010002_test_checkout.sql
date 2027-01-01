begin;
create table public.test_orders (
  order_id text primary key,
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  payment_id text unique,
  captured_at timestamptz
);
alter table public.test_orders enable row level security;
revoke all on public.test_orders from public, anon, authenticated;
grant select, insert, update on public.test_orders to service_role;
create view public.test_enrollments with (security_invoker=true) as
select distinct student_id, course_id from public.test_orders where payment_id is not null and captured_at is not null;
revoke all on public.test_enrollments from public, anon, authenticated;
grant select on public.test_enrollments to service_role;
commit;
