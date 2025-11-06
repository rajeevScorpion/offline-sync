# Simple Offline-First Todo App

An offline-first todo application built with Next.js, Supabase, and IndexedDB. Features instant UI updates with background synchronization.

## Features

- ✅ User authentication via Supabase (email/password)
- ✅ Offline-first with instant UI updates using IndexedDB
- ✅ Real-time sync between clients via Supabase Realtime
- ✅ Optimistic UI with visual sync status indicators
- ✅ Background sync with retry logic
- ✅ Row Level Security (RLS) for data protection
- ✅ Modern UI with TailwindCSS and shadcn/ui
- ✅ Works completely offline with queued sync

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), TypeScript, TailwindCSS
- **UI Components**: shadcn/ui, Radix UI
- **Backend**: Supabase PostgreSQL with RLS
- **Local Storage**: IndexedDB via idb-keyval
- **Real-time**: Supabase Realtime API
- **Styling**: TailwindCSS with custom design system

## Sync Architecture

### Local Cache with IndexedDB

- **Lightweight Storage**: Uses `idb-keyval` for fast IndexedDB operations
- **Instant Read/Write**: All UI operations are immediate from local cache
- **Persistence**: Data survives browser refreshes and offline periods

### Optimistic UI

- **Immediate Feedback**: UI updates instantly when users create/edit/delete items
- **Visual Indicators**: Shows sync status (pending changes, online/offline state)
- **No Waiting**: Never wait for network responses

### Background Sync

- **Automatic Queue**: Changes are queued for background sync
- **Debounced Updates**: Prevents server spam with intelligent queuing
- **Retry Logic**: Failed syncs are retried with exponential backoff
- **Connection Monitoring**: Sync resumes when connectivity is restored

### Real-time Updates

- **Supabase Realtime**: Subscribes to database changes
- **Conflict Resolution**: Server changes are merged intelligently
- **No Duplicate Sync**: Avoids syncing back changes from the same client

### Authentication

- **Supabase Auth**: Email/password authentication
- **JWT Sessions**: Secure session management
- **Protected Data**: All operations are user-scoped with RLS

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

### Data Flow

1. **User Action** → Immediate update to IndexedDB cache
2. **UI Update** → UI reflects change instantly (0ms delay)
3. **Background Sync** → Change queued for server sync
4. **Server Update** → Change persisted to Supabase
5. **Real-time Broadcast** → Other clients receive update

### Offline Experience

- **Offline Creation**: Create todos normally, they're stored locally
- **Offline Edits**: Edit existing todos, changes saved locally
- **Sync Queue**: All changes queued until connection restored
- **Visual Feedback**: See "Pending" indicators for unsynced changes

### Online Experience

- **Instant UI**: Same 0ms delay as offline
- **Background Sync**: Changes sync automatically in background
- **Real-time Updates**: See changes from other users instantly
- **Conflict Resolution**: Server changes merge intelligently

## Project Structure

```
├── app/
│   ├── dashboard/              # Main todo dashboard with sync status
│   ├── login/                  # Login page
│   ├── register/               # Registration page
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Home page (redirects to login)
├── components/
│   └── ui/                     # shadcn/ui components
├── lib/
│   ├── cache.ts                # IndexedDB cache management
│   ├── sync-service.ts         # Background sync and Realtime
│   ├── supabase.ts             # Supabase client configuration
│   └── utils.ts                # Utility functions
├── migrations.sql              # Database schema with RLS
├── .env.example                # Environment variables template
└── README.md                   # This file
```

## Sync Features

### Visual Sync Status

- **Green Indicator**: Online and synced
- **Yellow Indicator**: Syncing in progress
- **Red Indicator**: Offline
- **"Pending" Badge**: Shows unsynced changes

### Retry Mechanism

- **Automatic Retry**: Failed syncs are retried automatically
- **Exponential Backoff**: 1s, 2s, 4s delay between retries
- **Manual Retry**: User can manually trigger retry when offline
- **Persistent Queue**: Changes survive browser refreshes

### Real-time Updates

- **Live Updates**: Changes from other users appear instantly
- **Smart Merging**: Intelligently merges server changes with local state
- **No Echo**: Changes from same client don't trigger redundant updates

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

## Testing Offline Functionality

1. **Create todos online** - They sync to server
2. **Go offline** - Toggle offline mode in browser dev tools
3. **Create/edit/delete todos** - They save locally instantly
4. **Check "Pending" badges** - Shows unsynced changes
5. **Go online** - Changes sync automatically
6. **Check other tabs** - Real-time updates appear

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
- ✅ JWT authentication for secure API access
- ✅ Environment variables for sensitive data
- ✅ Input validation and sanitization
- ✅ User-scoped data with no cross-tenant access

## Performance

- **0ms UI Delay**: All UI operations are instant from local cache
- **Background Sync**: Non-blocking network operations
- **Efficient Storage**: IndexedDB optimized for frequent reads/writes
- **Smart Polling**: Minimal server polling with real-time updates

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for your own applications!