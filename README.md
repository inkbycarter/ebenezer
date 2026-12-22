# Ebenezer — redesigned build

A local-first personal growth application for 2027.

## Run it

This is a static web app. You can open `index.html` directly for a quick visual check, but service-worker/offline installation works when served over HTTP.

Recommended:
1. Install Node.js (LTS).
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npx serve .` (or use the VS Code Live Server extension).
5. Open the localhost URL shown.

No build step or `npm install` is required.

## Included

- Today dashboard with habit check-ins, journal, gratitude, body and study tracking.
- Scripture reading plan, memory verse and prayer journal.
- Private self-mastery check-in.
- Habits, goals and task planning.
- Progress review, journal history, JSON export and restore.
- Local-first storage using localStorage.
- PWA manifest and service worker.

## Supabase (optional)

This archive intentionally excludes `config.js` and does not contain project credentials. Local storage works without Supabase.

To enable cloud sync, set `window.EBENEZER_CONFIG = { url: 'YOUR_PROJECT_URL', key: 'YOUR_ANON_OR_PUBLISHABLE_KEY' }` before `app.js` loads, for example in a private deployment-specific script. Use only the anon/publishable key, never a service-role key. The database schema is in `setup.sql`.

## Important notes

- Entries are not end-to-end encrypted. A Supabase project owner can access synced entries.
- Local data belongs to the current browser profile. Export backups regularly.
- Do not use a shared/public device for private journal entries.
- The 2027 reading plan is date-indexed; dates before 1 January 2027 preview day 1.
