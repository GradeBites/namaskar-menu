-- FIRST create the owner in Authentication > Users, confirming their email.
-- Replace the example email with your real owner email, then run this once.
insert into public.namaskar_staff(user_id,email,role,branch)
select id,email,'owner',null from auth.users
where lower(email)=lower('REPLACE_WITH_OWNER_EMAIL') and email_confirmed_at is not null
on conflict(user_id) do nothing;
-- Verify one row for the owner:
select email, role, branch from public.namaskar_staff where role='owner';
