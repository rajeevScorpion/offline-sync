
# 🛠 Project Guide: Offline-First Replicache + Supabase + Next.js

This guide summarizes the goals, architecture, and specifications for building a real-time sync app using Replicache, Supabase, and Next.js, suitable for use with Claude Code to generate the complete application.

---

## 🔧 Tech Stack

- **Frontend**: Next.js 14+ (App Router), TailwindCSS, shadcn/ui
- **Auth**: Supabase built-in auth (email + password)
- **Backend**: Supabase PostgreSQL with RLS
- **Sync Engine**: Replicache
- **Deployment**: Vercel

---

## 🎯 Core Objective

Enable users to CRUD (Create, Read, Update, Delete) notes and todos instantly in IndexedDB with **0ms UI delay**, using Replicache for background syncing to Supabase. On refresh or reconnect, the app pulls deltas and merges them with local state. 

---

## ✅ Features

- User registration and login via Supabase email/password auth
- Auth-protected dashboard for todos and notes
- Instant UI response via Replicache's optimistic updates
- Offline edits using IndexedDB
- Server-side sync using `last_mutation_id` and `version`
- Pull/push endpoints for syncing with Supabase
- JWT-based authentication on API routes
- PWA-ready structure

---

## 📁 Project Structure (expected)

```
/app
  /api
    /replicache-pull
    /replicache-push
  /login
  /register
  /dashboard
/components/ui
/lib
  supabase.ts
  replicache-client.ts
/styles
/globals.css
.env.example
migrations.sql
README.md
```

---

## 🔌 Replicache Endpoints

### `/api/replicache-pull`
- Input: `{clientID, cookie}`
- Output: changed todos and metadata since `lastMutationID`
- Uses Supabase JWT to filter data by `user_id`

### `/api/replicache-push`
- Input: `{clientID, mutations}`
- Applies changes to database
- Increments `last_mutation_id` and `version`

---

## 🔐 Supabase Postgres Migrations

```sql
create table if not exists replicache_client (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_mutation_id bigint not null default 0,
  version bigint not null default 0,
  primary key (id, user_id)
);

create table if not exists todo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  updated_at timestamp with time zone default now(),
  deleted boolean not null default false
);

alter table todo enable row level security;

create policy "User can view own todos"
  on todo for select using (auth.uid() = user_id);

create policy "User can modify own todos"
  on todo for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table replicache_client enable row level security;

create policy "User manages their replicache client"
  on replicache_client for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

---

## ⚙️ Authentication Flow

- Sign up and login using Supabase email/password
- JWT token managed by Supabase client SDK
- Used to secure Replicache API endpoints

---

## 🧠 Claude Code Instructions

> **Paste this prompt in Claude Code when uploading this Markdown file:**
>
> ---
> 
> 📌 **Prompt for Claude Code:**
>
> Please read the attached Markdown file thoroughly. It describes a complete project to implement an offline-first CRUD app using Replicache, Supabase, and Next.js.
>
> **Tasks:**
>
> 1. Generate a full working codebase based on the architecture and migrations.
> 2. Use `Next.js 14` App Router, TailwindCSS, and shadcn/ui.
> 3. Implement Supabase Auth with email + password and secure API endpoints with JWT.
> 4. Build `/api/replicache-pull` and `/api/replicache-push` routes with Supabase integration.
> 5. Include Supabase migrations and `.env.example`.
> 6. Output the codebase as a downloadable zip or render all code files cleanly.
>
> Start by summarizing your plan, then generate the project.

---

## 📦 Included Files

You should also upload:
- `offline-replicache-supabase.zip` (scaffolded starter project)
- This Markdown file

