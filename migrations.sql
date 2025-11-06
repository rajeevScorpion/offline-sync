-- Create replicache_client table
create table if not exists replicache_client (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_mutation_id bigint not null default 0,
  version bigint not null default 0,
  primary key (id, user_id)
);

-- Create todo table
create table if not exists todo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  updated_at timestamp with time zone default now(),
  deleted boolean not null default false
);

-- Enable Row Level Security
alter table todo enable row level security;
alter table replicache_client enable row level security;

-- Create RLS policies for todo table
create policy "User can view own todos"
  on todo for select using (auth.uid() = user_id);

create policy "User can modify own todos"
  on todo for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create RLS policies for replicache_client table
create policy "User manages their replicache client"
  on replicache_client for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create indexes for better performance
create index if not exists idx_todo_user_id on todo(user_id);
create index if not exists idx_todo_updated_at on todo(updated_at);
create index if not exists idx_todo_user_updated on todo(user_id, updated_at);
create index if not exists idx_replicache_client_user_id on replicache_client(user_id);