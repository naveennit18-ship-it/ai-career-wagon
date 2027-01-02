begin;
create view public.report_signups as
select (u.created_at at time zone 'Asia/Kolkata')::date as day,
 count(*) as students, count(u.email_confirmed_at) as verified
from auth.users u where u.deleted_at is null and u.email is not null
and not exists(select from private.lms_admins a where a.email=lower(u.email))
group by 1;

create view public.report_enrollments as
select (e.enrolled_at at time zone 'Asia/Kolkata')::date as day,
 e.enrolled_at,e.course_id,u.email,e.student_id,
 (e.expires_at is null or e.expires_at>now()) as active,
 c.issued_at is not null as certified,
 exists(select from public.lesson_progress p where p.student_id=e.student_id and p.course_id=e.course_id) as started,
 exists(select from public.live_orders o where o.student_id=e.student_id and o.course_id=e.course_id and o.captured_at is not null) as paid
from public.enrollments e join auth.users u on u.id=e.student_id
left join public.lms_certificates c using(student_id,course_id)
where u.deleted_at is null and u.email is not null
and not exists(select from private.lms_admins a where a.email=lower(u.email));

create view public.report_sales as
select (captured_at at time zone 'Asia/Kolkata')::date as day, course_id,
 count(*) as sales,sum(amount) as paise
from public.live_orders where captured_at is not null and payment_id is not null group by 1,2;

revoke all on public.report_signups,public.report_enrollments,public.report_sales from public,anon,authenticated;
grant select on public.report_signups,public.report_enrollments,public.report_sales to service_role;
commit;
