# Ebenezer v2.0

A responsive, local-first personal growth and life management application.

## Run
Serve this directory over HTTP (for example `npx serve .`) and open the local URL. No build step is required.

## Supabase
The existing configuration contract is preserved. Provide `window.EBENEZER_CONFIG = { url, key }` before `app.js` loads, using a Supabase anon/publishable key only. Never use a service-role key in browser code. The app also recognises the legacy `window.CONFIG` name. The archive intentionally does not include project credentials or overwrite a user-owned `config.js`.

Run `setup.sql` in the Supabase SQL editor. The migration retains the existing `entries` table and adds a user-owned `profiles` table and policies. All user data must be protected by RLS.

## Included workspaces
- Today overview with actual recorded data
- Spirituality: annual whole-Bible reading plan, devotion, prayer journal, prayer requests, memory verses
- Self-mastery: habits, accountability, discipline and commitments
- Academics: profile, courses, syllabus topics, study sessions, revision cards and assessments
- Physical Growth: workouts, progressive challenges, challenge logs, runs, sleep and wellbeing
- Personal Development: books, reading sessions, skills, projects and intellectual journal
- Life Management: tasks, calendar events, daily/weekly planning, transactions and budgets
- Shared goals, review history, JSON backup/restore, theme preference
- Responsive navigation and PWA shell

## Data and limitations
Local mode stores data in the current browser profile. Supabase mode syncs the feature collections through the existing RLS-protected `entries` table. Account authentication requires a configured Supabase project. The app does not provide GPS tracking, automatic sleep detection, bank connectivity, or end-to-end encryption. Bible reading references are generated from the 66-book, 1,189-chapter canon; no copyrighted Bible translation text is fabricated or bundled.
