# Ebenezer v8.4

A personal growth web app (PWA) for 2027. 1 Samuel 7:12.

Version 8.4 integrates the Stitch visual direction across the existing functional screens. The original data model, navigation actions, email/password sign-in, Supabase sync, reading plan, and record workflows are retained; the Stitch HTML mockups are used as design references rather than replacing the app with static pages.

- Sections: Today, Spirituality, Self-mastery (daily struggle log), Academics, Physical Growth, Personal Development, Goals, Reviews, Settings.
- Local-first: data is saved in the browser. Signing in with email and password syncs it through Supabase (newest edit of a record wins).
- The PIN lock deters casual snooping. It does not encrypt data.
- Setup: put the Supabase URL and publishable key in `config.js`, run `setup.sql`, and set the Site URL and Redirect URL to the deployed address.
