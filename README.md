# Ebenezer — Personal Growth & Life Management

This release implements the authentication-free, local-first Ebenezer workspace. It is intended to run as a static website and can be installed as a PWA.

## Run it

1. Extract the ZIP into a folder.
2. Serve the folder from a local web server (or deploy the files to a static host). For example:

   ```bash
   python -m http.server 8000
   ```

3. Open `http://localhost:8000`.

Do not open `index.html` directly with `file://` if you want service-worker/offline behaviour.

## What's included

### Today and shared systems
- Daily dashboard with today's intentions, priorities, due habits, open tasks, scheduled items, challenge targets and recorded activity.
- Six dedicated pillar overviews.
- Shared goals linked to habits, tasks, challenges and learning projects.
- Daily and weekly planning, task filtering/sorting, and a calendar with month, week and day views.
- Daily, weekly, monthly and yearly review records. Reviews are written by the user; the app does not fabricate achievements.
- Local profile, theme, opt-in browser notifications, JSON backup/restore and CSV export.

### Spirituality
- Complete 365/366-day Bible reading schedules covering all 66 books and 1,189 chapters.
- Sequential Genesis-to-Revelation and parallel Old/New Testament arrangements.
- Structured passage entries, completion history, missed-day visibility, date navigation and pause/resume.
- Separate devotion, prayer journal and prayer request workspaces.
- Daily curated verse references; the app does not invent Bible quotations. Users can supply the wording and translation, then review saved verses on a spaced schedule.
- Spiritual activity indicators are reflective records, not a score for a person's relationship with God.

### Self-mastery
- Habits with pillar association, schedules, selected weekdays, start dates, pause/archive status and completion logs.
- Daily accountability, discipline reflection and personal commitments.

### Academics
- Editable academic profile, courses, course goals and syllabus topics/subtopics.
- Study planner and persistent focus timer with pause/resume, optional automatic break intervals and manual breaks. Only focus time is saved as study time.
- Revision prompts/flashcards with reveal and spaced review dates.
- Assessments with score validation and saved performance records.

### Physical Growth
- Workout records, progressive challenges and daily challenge logs.
- Challenge targets use the saved start date, initial target, progression interval, increment, weekly rest days, and the selected missed-day policy.
- Pause/resume preserves challenge time. Daily logs support completed, partial, missed and rest-day states.
- Running records calculate pace from distance and duration; distance history is charted.
- Sleep duration is calculated from user-entered bedtime and wake time. Wellbeing records are optional.

### Personal Development
- Reading library with page progress, status, completion and notes.
- Reading sessions, skills, learning projects and an intellectual journal.

### Life Management
- Task manager with search, status filtering and due-date/priority sorting.
- Calendar aggregates events, task deadlines and planned study sessions without creating duplicate task records.
- Daily and weekly planning.
- Manual income/expense tracking, monthly category budgets and savings targets.

## Storage, privacy and authentication

**Authentication is intentionally not included in this release**, as requested. Records are stored in browser `localStorage` under the `eb:v2:local:records` key. Nothing is uploaded to Supabase or any other server. This means records are available only in the same browser profile and are not synchronised across devices. Anyone with access to that browser profile may be able to access its local records. Export regular backups and avoid shared devices for sensitive journals.

`setup.sql` is retained as the existing database setup reference for a future authenticated/cloud edition. It is not used by this release. If you have a separate `config.js` in your working folder, this release neither overwrites nor loads it; no authentication or cloud-sync credentials are bundled or required.

## Backups

Use **Settings → Export all data** to download a JSON backup. Restore merges records by collection and record ID instead of wiping the current workspace. CSV export creates a flat records file for spreadsheet review. Keep a copy of the JSON backup somewhere safe.

## Limitations

- Bible reading schedules contain references only. No copyrighted Bible text is bundled. Memory verse text must be supplied by the user or later connected to a reliable licensed Bible provider.
- Browser notifications work only where supported, after permission is granted, and while the app is open. They cover configured habit, commitment, task, event, prayer-request and memory-verse reminders. They are not a background push-notification service.
- GPS run tracking and automatic sleep/health-device integrations are not included. Physical records are manually entered.
- Local browser storage is not end-to-end encrypted and can be cleared by browser settings. Backups are important.
- The SQL file is not connected in this authentication-free edition.

## Existing data

The app attempts a one-time migration from the legacy `eb:local` key when the new local record store is empty. Export a backup before changing browser profiles or clearing site data.
