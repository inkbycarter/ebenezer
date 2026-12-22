# Ebenezer: setup, all in the browser

## 1. Put it online (GitHub Pages)
1. Unzip. On github.com create a public repository (public code; your journal is NOT stored in it).
2. Add file > Upload files. Upload every file, then commit.
3. Settings > Pages > Deploy from a branch > main > /(root). Your address appears there.

## 2. Accounts and sync (Supabase)
1. Create a project at supabase.com.
2. SQL Editor: paste setup.sql and run it.
3. Authentication > URL Configuration: set Site URL to your Pages address.
4. Project Settings > API: copy the Project URL and anon/publishable key into config.js (edit on GitHub). Never use the service_role key.
5. Open the app > Review > Create account.

## 3. Install
Android/desktop Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen.

## Maintain
Edit files on GitHub (press . for the web editor). After adding a new file, list it in sw.js.

## Know the limits
- Entries are not end-to-end encrypted: whoever controls the Supabase project can read them. The Mastery "Open" button is not a password.
- Sync keeps the newest version of each day. Editing the same day on two offline devices keeps only the later one.
- Signing out leaves that account's copy in this browser. Do not use a shared device.
- Free Supabase projects may pause when unused. Export a backup monthly.
- Password reset is not built yet.
