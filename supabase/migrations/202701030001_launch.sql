begin;
alter table public.live_orders add column purchase_title text, add column buyer_email text;
create function public.snapshot_course_purchase() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select published->>'title' into new.purchase_title from public.course_store where id=new.course_id;
 new.purchase_title:=coalesce(new.purchase_title,case new.course_id when 'rag' then 'Chat with Your Documents' when 'ml' then 'Machine Learning Essentials' else new.course_id end);
 select email into new.buyer_email from auth.users where id=new.student_id;
 return new;
end $$;
revoke all on function public.snapshot_course_purchase() from public,anon,authenticated;
create trigger course_purchase_snapshot before insert on public.live_orders for each row execute function public.snapshot_course_purchase();
create table public.support_requests(
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 email text not null check(length(email) between 3 and 254),
 message text not null check(length(message) between 10 and 2000),
 source_key text not null, resolved boolean not null default false
);
create index support_limit on public.support_requests(source_key,created_at);
alter table public.support_requests enable row level security;
revoke all on public.support_requests from public,anon,authenticated;
grant select,insert,update on public.support_requests to service_role;
commit;
