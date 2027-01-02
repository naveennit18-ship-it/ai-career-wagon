begin;
create table public.live_orders(
 order_id text primary key check(order_id ~ '^order_[A-Za-z0-9]+$'),
 student_id uuid not null references auth.users(id), course_id text not null,
 amount integer not null check(amount>0), currency text not null default 'INR' check(currency='INR'),
 created_at timestamptz not null default now(), superseded_at timestamptz,
 payment_id text unique check(payment_id ~ '^pay_[A-Za-z0-9]+$'), captured_at timestamptz,
 check((payment_id is null)=(captured_at is null))
);
create unique index one_open_checkout on public.live_orders(student_id,course_id) where payment_id is null and superseded_at is null;
alter table public.live_orders enable row level security;
revoke all on public.live_orders from public,anon,authenticated;
grant select on public.live_orders to service_role;
create function public.bind_live_order(p_student uuid,p_course text,p_amount integer,p_order text) returns text
language plpgsql security definer set search_path='' as $$
declare existing public.live_orders;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_student::text||':'||p_course,0));
 if exists(select 1 from public.enrollments where student_id=p_student and course_id=p_course and (expires_at is null or expires_at>now())) then return 'enrolled'; end if;
 select * into existing from public.live_orders where student_id=p_student and course_id=p_course and payment_id is null and superseded_at is null;
 if found then
  if existing.amount=p_amount then return existing.order_id; end if;
  if existing.created_at>now()-interval '30 minutes' then return 'price_changed'; end if;
  update public.live_orders set superseded_at=now() where order_id=existing.order_id;
 end if;
 insert into public.live_orders(order_id,student_id,course_id,amount) values(p_order,p_student,p_course,p_amount);
 return p_order;
end $$;
create function public.confirm_live_payment(p_order text,p_payment text,p_amount integer,p_currency text) returns text
language plpgsql security definer set search_path='' as $$
declare o public.live_orders;
begin
 select * into strict o from public.live_orders where order_id=p_order;
 perform pg_advisory_xact_lock(hashtextextended(o.student_id::text||':'||o.course_id,0));
 select * into strict o from public.live_orders where order_id=p_order for update;
 if o.amount is distinct from p_amount or o.currency is distinct from p_currency or p_payment is null then raise exception 'Payment mismatch'; end if;
 if o.payment_id is not null then
  if o.payment_id<>p_payment then raise exception 'Conflicting payment'; end if;
  return 'duplicate';
 end if;
 update public.live_orders set payment_id=p_payment,captured_at=now() where order_id=p_order;
 insert into public.enrollments(student_id,course_id) values(o.student_id,o.course_id)
 on conflict(student_id,course_id) do update set expires_at=null,enrolled_at=now() where enrollments.expires_at is not null;
 return 'enrolled';
end $$;
revoke all on function public.bind_live_order(uuid,text,integer,text),public.confirm_live_payment(text,text,integer,text) from public,anon,authenticated;
grant execute on function public.bind_live_order(uuid,text,integer,text),public.confirm_live_payment(text,text,integer,text) to service_role;
commit;
