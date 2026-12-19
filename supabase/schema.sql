-- ============================================================================
-- CampusOS College Manager — Complete Supabase PostgreSQL Schema & RLS
-- Paste and run this script in the Supabase SQL Editor.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$ begin
  create type public.user_role as enum (
    'admin',
    'dean',
    'hod',
    'warden',
    'caretaker',
    'sports',
    'faculty',
    'student'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_category as enum (
    'Academic/Faculty',
    'Hostel',
    'Sports',
    'Infrastructure/Admin'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_severity as enum (
    'Low',
    'Medium',
    'High',
    'Urgent'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_status as enum (
    'Pending',
    'In Progress',
    'Resolved',
    'Escalated'
  );
exception
  when duplicate_object then null;
end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- Departments
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);

-- Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  role public.user_role not null default 'student',
  department_id uuid references public.departments(id) on delete set null,
  roll_or_emp_id text,
  semester int check (semester is null or (semester >= 1 and semester <= 8)),
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

-- Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  department_id uuid references public.departments(id) on delete cascade,
  semester int not null default 1 check (semester >= 1 and semester <= 8),
  faculty_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Timetable
create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  faculty_id uuid references public.profiles(id) on delete set null,
  department_id uuid not null references public.departments(id) on delete cascade,
  semester int not null check (semester >= 1 and semester <= 8),
  day_of_week text not null check (day_of_week in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat')),
  start_time text not null,
  end_time text not null,
  room text not null,
  slot_type text not null default 'Lecture'
);

-- Attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  date date not null default current_date,
  status text not null check (status in ('Present', 'Absent', 'Late')),
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, subject_id, date)
);

-- Assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  subject_id uuid not null references public.subjects(id) on delete cascade,
  due_date date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Notices
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null default 'General',
  target_audience public.user_role[] not null default array['student', 'faculty']::public.user_role[],
  is_pinned boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Fees
create table if not exists public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  amount numeric(10, 2) not null check (amount >= 0),
  status text not null default 'Pending' check (status in ('Paid', 'Pending', 'Overdue')),
  due_date date not null,
  paid_at timestamptz
);

-- Complaints (Anonymous AI Grievance Portal)
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  tracking_token text not null unique,
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  category public.complaint_category not null,
  severity public.complaint_severity not null default 'Medium',
  assigned_role public.user_role not null,
  escalation_level int not null default 0,
  status public.complaint_status not null default 'Pending',
  is_repeat_of uuid references public.complaints(id) on delete set null,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Complaint Messages (Anonymous two-way thread)
create table if not exists public.complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  sender_role text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Updated_at trigger for complaints
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. SIGNUP TRIGGER: Auto-create profile row on auth.users insert
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.user_role := 'student';
  meta_role text;
begin
  meta_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if meta_role in ('admin', 'dean', 'hod', 'warden', 'caretaker', 'sports', 'faculty', 'student') then
    requested_role := meta_role::public.user_role;
  end if;

  insert into public.profiles (
    id,
    full_name,
    email,
    role,
    roll_or_emp_id,
    semester,
    must_change_password
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'user'), '@', 1)),
    coalesce(new.email, ''),
    requested_role,
    new.raw_user_meta_data->>'roll_or_emp_id',
    nullif(new.raw_user_meta_data->>'semester', '')::int,
    coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, true)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. HELPER FUNCTION FOR RLS
-- ============================================================================
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ============================================================================
-- 5. STRICT ANONYMITY VIEW (Excludes student_id completely)
-- ============================================================================
create or replace view public.anonymous_complaints_view
with (security_invoker = true) as
select
  id,
  tracking_token,
  title,
  description,
  category,
  severity,
  assigned_role,
  escalation_level,
  status,
  is_repeat_of,
  ai_summary,
  created_at,
  updated_at
from public.complaints;

grant select on public.anonymous_complaints_view to authenticated;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.timetable enable row level security;
alter table public.attendance enable row level security;
alter table public.assignments enable row level security;
alter table public.notices enable row level security;
alter table public.fees enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_messages enable row level security;

-- DEPARTMENTS
drop policy if exists "Authenticated users can read departments" on public.departments;
create policy "Authenticated users can read departments"
  on public.departments for select
  to authenticated
  using (true);

drop policy if exists "Admin can manage departments" on public.departments;
create policy "Admin can manage departments"
  on public.departments for all
  to authenticated
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- PROFILES
drop policy if exists "Users can read own profile and staff can read directory" on public.profiles;
create policy "Users can read own profile and staff can read directory"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.get_my_role() in ('admin', 'dean', 'hod', 'warden', 'faculty')
  );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Admin can manage all profiles" on public.profiles;
create policy "Admin can manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- SUBJECTS
drop policy if exists "Authenticated users can read subjects" on public.subjects;
create policy "Authenticated users can read subjects"
  on public.subjects for select
  to authenticated
  using (true);

drop policy if exists "Admin and HOD can manage subjects" on public.subjects;
create policy "Admin and HOD can manage subjects"
  on public.subjects for all
  to authenticated
  using (public.get_my_role() in ('admin', 'hod'))
  with check (public.get_my_role() in ('admin', 'hod'));

-- TIMETABLE
drop policy if exists "Authenticated users can read timetable" on public.timetable;
create policy "Authenticated users can read timetable"
  on public.timetable for select
  to authenticated
  using (true);

drop policy if exists "Admin, HOD, Faculty can manage timetable" on public.timetable;
create policy "Admin, HOD, Faculty can manage timetable"
  on public.timetable for all
  to authenticated
  using (public.get_my_role() in ('admin', 'hod', 'faculty'))
  with check (public.get_my_role() in ('admin', 'hod', 'faculty'));

-- ATTENDANCE
drop policy if exists "Students read own attendance; staff read all" on public.attendance;
create policy "Students read own attendance; staff read all"
  on public.attendance for select
  to authenticated
  using (
    student_id = auth.uid()
    or public.get_my_role() in ('admin', 'dean', 'hod', 'faculty')
  );

drop policy if exists "Admin, HOD, Faculty can mark attendance" on public.attendance;
create policy "Admin, HOD, Faculty can mark attendance"
  on public.attendance for all
  to authenticated
  using (public.get_my_role() in ('admin', 'hod', 'faculty'))
  with check (public.get_my_role() in ('admin', 'hod', 'faculty'));

-- ASSIGNMENTS
drop policy if exists "Authenticated users can read assignments" on public.assignments;
create policy "Authenticated users can read assignments"
  on public.assignments for select
  to authenticated
  using (true);

drop policy if exists "Admin, HOD, Faculty can manage assignments" on public.assignments;
create policy "Admin, HOD, Faculty can manage assignments"
  on public.assignments for all
  to authenticated
  using (public.get_my_role() in ('admin', 'hod', 'faculty'))
  with check (public.get_my_role() in ('admin', 'hod', 'faculty'));

-- NOTICES
drop policy if exists "Authenticated users read targeted notices" on public.notices;
create policy "Authenticated users read targeted notices"
  on public.notices for select
  to authenticated
  using (
    public.get_my_role() = 'admin'
    or public.get_my_role() = any(target_audience)
  );

drop policy if exists "Authorities and Admin can manage notices" on public.notices;
create policy "Authorities and Admin can manage notices"
  on public.notices for all
  to authenticated
  using (public.get_my_role() in ('admin', 'dean', 'hod', 'warden', 'caretaker', 'sports', 'faculty'))
  with check (public.get_my_role() in ('admin', 'dean', 'hod', 'warden', 'caretaker', 'sports', 'faculty'));

-- FEES
drop policy if exists "Students read own fees; Admin/Dean read all" on public.fees;
create policy "Students read own fees; Admin/Dean read all"
  on public.fees for select
  to authenticated
  using (
    student_id = auth.uid()
    or public.get_my_role() in ('admin', 'dean')
  );

drop policy if exists "Students can pay own pending fees" on public.fees;
create policy "Students can pay own pending fees"
  on public.fees for update
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

drop policy if exists "Admin can manage fees" on public.fees;
create policy "Admin can manage fees"
  on public.fees for all
  to authenticated
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- COMPLAINTS
drop policy if exists "Students read own complaints; authorities read assigned or all" on public.complaints;
create policy "Students read own complaints; authorities read assigned or all"
  on public.complaints for select
  to authenticated
  using (
    student_id = auth.uid()
    or public.get_my_role() in ('admin', 'dean')
    or (
      public.get_my_role() in ('hod', 'warden', 'caretaker', 'sports')
      and assigned_role = public.get_my_role()
    )
  );

drop policy if exists "Students can submit complaints" on public.complaints;
create policy "Students can submit complaints"
  on public.complaints for insert
  to authenticated
  with check (student_id = auth.uid());

drop policy if exists "Students escalate own; authorities update assigned" on public.complaints;
create policy "Students escalate own; authorities update assigned"
  on public.complaints for update
  to authenticated
  using (
    student_id = auth.uid()
    or public.get_my_role() in ('admin', 'dean')
    or (
      public.get_my_role() in ('hod', 'warden', 'caretaker', 'sports')
      and assigned_role = public.get_my_role()
    )
  )
  with check (
    student_id = auth.uid()
    or public.get_my_role() in ('admin', 'dean')
    or public.get_my_role() in ('hod', 'warden', 'caretaker', 'sports')
  );

-- COMPLAINT MESSAGES
drop policy if exists "Scoped participants read complaint messages" on public.complaint_messages;
create policy "Scoped participants read complaint messages"
  on public.complaint_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.student_id = auth.uid()
          or public.get_my_role() in ('admin', 'dean')
          or (
            public.get_my_role() in ('hod', 'warden', 'caretaker', 'sports')
            and c.assigned_role = public.get_my_role()
          )
        )
    )
  );

drop policy if exists "Scoped participants post complaint messages" on public.complaint_messages;
create policy "Scoped participants post complaint messages"
  on public.complaint_messages for insert
  to authenticated
  with check (
    exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.student_id = auth.uid()
          or public.get_my_role() in ('admin', 'dean')
          or (
            public.get_my_role() in ('hod', 'warden', 'caretaker', 'sports')
            and c.assigned_role = public.get_my_role()
          )
        )
    )
  );
