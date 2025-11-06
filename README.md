# Replicache Todo App

An offline-first todo application built with Next.js, Supabase, and Replicache.

## Features

- ✅ User authentication via Supabase (email/password)
- ✅ Offline-first with instant UI updates using Replicache
- ✅ Real-time sync between clients
- ✅ Row Level Security (RLS) for data protection
- ✅ Modern UI with TailwindCSS and shadcn/ui
- ✅ PWA-ready structure

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), TypeScript, TailwindCSS
- **UI Components**: shadcn/ui, Radix UI
- **Backend**: Supabase PostgreSQL with RLS
- **Sync Engine**: Replicache (now open source!)
- **Styling**: TailwindCSS with custom design system

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account and project

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API and copy your:
   - Project URL
   - anon public key
   - service_role key
3. Create a `.env.local` file based on `.env.example`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

### 3. Run Database Migrations

Run the SQL commands from `migrations.sql` in your Supabase SQL Editor:

```sql
-- Copy the contents of migrations.sql and run in Supabase SQL Editor
```

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How It Works

### Authentication Flow

1. Users sign up/login via Supabase Auth
2. JWT tokens are stored and used for API requests
3. API routes validate tokens before processing

### Replicache Sync

1. **Pull Endpoint**: Fetches changes since last sync
2. **Push Endpoint**: Applies client mutations to database
3. **Client-Side**: Optimistic updates with background sync

### Offline-First Design

- All changes are instantly reflected in the UI
- IndexedDB stores data locally
- Automatic sync when connection is restored
- Conflict resolution handled by Replicache

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── replicache-pull/    # Sync pull endpoint
│   │   └── replicache-push/    # Sync push endpoint
│   ├── dashboard/              # Main todo dashboard
│   ├── login/                  # Login page
│   ├── register/               # Registration page
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Home page (redirects to login)
├── components/
│   └── ui/                     # shadcn/ui components
├── lib/
│   ├── mutators.ts             # Replicache mutators
│   ├── replicache-client.ts    # Replicache client setup
│   ├── supabase.ts             # Supabase client configuration
│   └── utils.ts                # Utility functions
├── migrations.sql              # Database schema
├── .env.example                # Environment variables template
└── README.md                   # This file
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Public API key
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (server-side)

## Development

### Running Locally

```bash
npm run dev
```

### Building for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Platforms

The app can be deployed to any platform that supports Next.js.

## Security

- ✅ Row Level Security (RLS) enabled on all tables
- ✅ JWT authentication for API routes
- ✅ Environment variables for sensitive data
- ✅ Input validation and sanitization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for your own applications!