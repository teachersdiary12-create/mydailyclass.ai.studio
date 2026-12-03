create type public.app_role as enum ('admin','teacher','student');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  requested_role text not null default 'student',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','teacher'))
$$;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());

create policy "roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin add roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin remove roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  item_id int not null,
  score numeric,
  max numeric not null,
  pending boolean not null default false,
  response jsonb,
  teacher_id uuid,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, item_id)
);
grant select, insert, update, delete on public.results to authenticated;
grant all on public.results to service_role;
alter table public.results enable row level security;
create policy "student insert own" on public.results for insert to authenticated with check (student_id = auth.uid());
create policy "read own or staff" on public.results for select to authenticated using (student_id = auth.uid() or public.is_staff(auth.uid()));
create policy "staff grade" on public.results for update to authenticated using (public.is_staff(auth.uid()));
create policy "staff delete" on public.results for delete to authenticated using (public.is_staff(auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.profiles (id, full_name, email, requested_role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email,''),
    case when new.raw_user_meta_data->>'category' = 'teacher' then 'teacher' else 'student' end);
  if lower(new.email) = 'teachersdiary12@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'student');
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.protect_main_admin()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.role = 'admin' and exists (select 1 from auth.users where id = old.user_id and lower(email)='teachersdiary12@gmail.com') then
    raise exception 'main admin role cannot be removed';
  end if;
  return old;
end $$;
create trigger protect_main_admin before delete on public.user_roles for each row execute function public.protect_main_admin();

CREATE TABLE public.chapter_tools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code integer GENERATED ALWAYS AS IDENTITY UNIQUE,
  chapter_key text NOT NULL UNIQUE,
  data jsonb NOT NULL,
  published boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chapter_tools TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chapter_tools TO authenticated;
GRANT ALL ON public.chapter_tools TO service_role;
ALTER TABLE public.chapter_tools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads published tools" ON public.chapter_tools FOR SELECT TO anon, authenticated USING (published OR public.is_staff(auth.uid()));
CREATE POLICY "Staff insert tools" ON public.chapter_tools FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update tools" ON public.chapter_tools FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff delete tools" ON public.chapter_tools FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));