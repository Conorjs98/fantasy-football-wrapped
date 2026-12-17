# Fantasy Football Wrapped for Sleeper

A static, zero-backend web app that turns any Sleeper NFL fantasy league into a shareable end-of-season Wrapped. Enter a Sleeper username (to pick from your leagues) or paste a League ID directly.

## What it includes

- **League Reel & League Honors:** League totals, division breakdowns, all-play standings, schedule karma, playoff bracket, League Median what-if (or H2H-only if your league already uses League Median), and dynamic season awards.
- **Per-Manager Story:** Weekly scoring arc, schedule luck, Multiverse what-if simulator, Team MVP, Coaching IQ and start/sit regret, front office activity, waiver receipts, counterfactual trade replays, rivalries, draft replay, and a roast-forward season archetype.
- **Client-Side 1080×1920 Share Cards:** Renders posters and story cards directly in the browser on HTML5 Canvas with Web Share API support for mobile group chats.
- **Zero-Cost Architecture:** Runs 100% client-side against Sleeper's public CORS-enabled API plus slim weekly static NFL reference JSON files (`public/data/`). Includes an optional "Customize with AI" modal that exports a verified fact-sheet prompt for ChatGPT or Claude and validates numbers before applying custom copy.
- **Supports Diverse League Formats:** Arbitrary team counts and regular-season lengths, 0 to 4 divisions, Superflex, DEF/K/IDP slots, multi-position players, FAAB and non-FAAB waivers, H2H ties, Dynasty draft-pick trades, League Median leagues, and Best Ball.

## Local development

```bash
npm install
npm run dev
```

To refresh the weekly static NFL players, scoring stats, and injury-absence files under `public/data/`:

```bash
npm run update-data
```

To build for production:

```bash
npm run build
```

## Deploying on Cloudflare Pages

1. Connect this repository in Cloudflare Pages.
2. Set the build command to `npm run build` and the output directory to `dist`.
3. Static caching rules are preconfigured in `public/_headers`.
4. The GitHub Action in `.github/workflows/update-nfl-data.yml` runs every Tuesday at 13:00 UTC (and manually via `workflow_dispatch`) to update `public/data/` automatically.
