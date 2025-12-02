-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create a table for public profiles (optional, but good practice)
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text not null,
  full_name text,
  updated_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone." on public.profiles
  for select using (true);

create policy "Users can insert their own profile." on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on public.profiles
  for update using (auth.uid() = id);

-- Documents Table
create table public.documents (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  storage_path text not null, -- Path in Supabase Storage
  encrypted_key text not null, -- The document's encryption key, encrypted with server secret
  iv text not null, -- IV used for the file encryption
  owner_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on documents
alter table public.documents enable row level security;

-- Only owner can see their documents (for now, or admins)
create policy "Users can view own documents" on public.documents
  for select using (auth.uid() = owner_id);

create policy "Users can insert own documents" on public.documents
  for insert with check (auth.uid() = owner_id);

-- Document Access Table
create table public.document_access (
  id uuid default uuid_generate_v4() primary key,
  document_id uuid references public.documents on delete cascade not null,
  user_email text not null, -- Allow granting by email before they sign up? Or strictly users. Let's use email for flexibility.
  user_id uuid references auth.users, -- Optional, if they are registered
  granted_by uuid references auth.users not null,
  expires_at timestamp with time zone,
  revoked boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on document_access
alter table public.document_access enable row level security;

create policy "Owner can view access records" on public.document_access
  for select using (auth.uid() = granted_by);

create policy "Owner can manage access" on public.document_access
  for insert with check (auth.uid() = granted_by);

create policy "Owner can update access (revoke)" on public.document_access
  for update using (auth.uid() = granted_by);

-- Document Views Log Table
create table public.document_views_log (
  id uuid default uuid_generate_v4() primary key,
  document_id uuid references public.documents on delete cascade not null,
  user_id uuid references auth.users,
  ip_address text,
  user_agent text,
  viewed_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on logs
alter table public.document_views_log enable row level security;

create policy "Owner can view logs" on public.document_views_log
  for select using (
    exists (
      select 1 from public.documents
      where documents.id = document_views_log.document_id
      and documents.owner_id = auth.uid()
    )
  );

-- Storage Bucket Setup (You need to create a bucket named 'secure_documents' in Supabase Dashboard)
-- Policy for storage: Only authenticated users can upload? Or only admin?
-- For now, let's assume we handle storage uploads via server-side (Service Role) to ensure encryption.
-- So we might not need public RLS on storage if we proxy everything.
