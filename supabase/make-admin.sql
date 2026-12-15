insert into public.admins (user_id)
select id from auth.users where email = 'hunter@example.com'
on conflict (user_id) do nothing;
