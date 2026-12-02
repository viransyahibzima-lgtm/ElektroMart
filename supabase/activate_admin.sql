-- Jalankan di Supabase Dashboard -> SQL Editor -> Run
-- Mengaktifkan akun admin ElektroMart dan memberi role admin.

update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email = 'admin@elektromart.com';

insert into public.profiles (id, full_name, role, created_at, updated_at)
select id, 'Admin ElektroMart', 'admin', now(), now()
from auth.users
where email = 'admin@elektromart.com'
on conflict (id) do update
set role = 'admin',
    full_name = excluded.full_name,
    updated_at = now();
