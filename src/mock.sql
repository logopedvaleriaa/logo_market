create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('11111111-1111-4111-8111-111111111111');
create function auth.uid() returns uuid language sql as $$select coalesce(current_setting('demo.uid',true),'11111111-1111-4111-8111-111111111111')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal',coalesce(current_setting('demo.aal',true),'aal2'))$$;
