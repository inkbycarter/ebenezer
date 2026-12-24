# Ebenezer

A personal growth web app (PWA) for 2027. 1 Samuel 7:12.

- Sections: Today, Spirituality, Self-mastery (daily struggle log), Academics, Physical Growth, Personal Development, Goals, Reviews, Settings.
- Local-first: data is saved in the browser. Signing in with email and password syncs it through Supabase (newest edit of a record wins).
- The PIN lock deters casual snooping. It does not encrypt data.
- Setup: put the Supabase URL and publishable key in `config.js`, run `setup.sql`, and set the Site URL and Redirect URL to the deployed address.


## Seasonal experiences (v7.5)

`seasonal.js` adds date-aware celebrations, Nigerian observances, the movable Christian calendar, seasonal visual effects, and milestone celebrations. Open **Settings → Seasonal experiences** and use **Preview** beside any event to test it on desktop or the installed mobile shortcut. Preview mode does not change the device date, Bible plan date, reading logs, or streak records. Use **Exit preview** to return to the live date. The automatic experience toggle is independent of the user's light/dark theme.
