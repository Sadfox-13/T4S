RH Portal — Next.js (Vercel) + Supabase Auth & Storage
====================================================

This project is ready for deployment to Vercel and uses Supabase for:
- Authentication (Supabase Auth)
- Storage (Supabase Storage for payroll files)
- Postgres (metadata in table `files` and `profiles`)

Important environment variables (set on Vercel):
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY (only if you plan server-side privileged operations)
- NEXT_PUBLIC_SUPABASE_URL (same as SUPABASE_URL)
- NEXT_PUBLIC_SUPABASE_ANON_KEY (same as SUPABASE_ANON_KEY)

Supabase SQL (run in SQL editor):
--------------------------------
-- enable uuid extension
create extension if not exists "pgcrypto";

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('rh','colaborador')) default 'colaborador'
);

create table files (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  originalname text not null,
  user_id uuid references auth.users(id),
  employee_id uuid, -- can store target employee user id
  month int,
  year int,
  uploaded_at timestamptz default now()
);

Storage:
- Create a bucket named 'payroll-files' in Supabase Storage.
- You can set it private and use signed URLs for preview/downloads (the code does this).

How to run locally:
1. copy .env.local.example -> .env.local and fill in your Supabase keys
2. npm install
3. npm run dev
4. Open http://localhost:3000

Notes:
- The project uses Supabase Auth for login. Create users in Supabase (Auth -> Users).
- Grant the RH role by inserting/updating the 'profiles' table:
    insert into profiles (id, role) values ('<user-uuid>','rh');
  or update existing:
    update profiles set role='rh' where id='<user-uuid>';
