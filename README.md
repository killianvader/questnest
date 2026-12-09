# QuestNest

Family learning app: daily quests, chores and rewards, screen-time rules, games, stories, languages and family chat.

## How it's built
- Static website (no build step): `index.html`, `app.js` (the app), game modules (`island.js`, `town.js`, …).
- `platform.js` adds parent sign-in, family setup and connects the app to Supabase.
- Supabase project `questnest` (Mark Jedi org): database, sign-in, live sync, and the `ai` Edge Function for stories and homework photos.

## Deploy (Vercel)
1. Vercel → Add New → Project → import this GitHub repo.
2. Framework preset: **Other**. No build command, output directory: root.
3. Deploy, then add your domain under Settings → Domains.

## Supabase settings to finish
- Authentication → URL Configuration: set **Site URL** to your domain and add it to **Redirect URLs**.
- Edge Functions → Secrets: add `ANTHROPIC_API_KEY` (from console.anthropic.com). Optional: `DAILY_AI_LIMIT` (default 40 per family per day).
