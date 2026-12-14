# Ourly (React Web App)

A React, TypeScript, Vite, and Express rewrite of **Ourly** — a private warm editorial space for two partners featuring:

- **Live Partner Map (Mapbox GL JS)**: Interactive live GPS partner map with curved geodesic arc, pulsing partner avatar pins, live distance badge, saved spots editor, and Coastal Outdoors / Warm Editorial map styles.
- **Us Dashboard**: Days together counter, upcoming milestone countdown, daily streak badge, mood check-ins, quick nudges, and partner invite codes.
- **Private Chat**: Real-time messaging (synced across browser tabs via `localStorage` and `BroadcastChannel`), replies, emoji reactions, gallery image attachments, and Quick Snap Camera integration.
- **Shared Hub**: Shared Plans with category filters, tinted stationery Love Notes with pinning, and Keepsake Memories journal.
- **Watch Together & Activities**: Synced movie timer, live emoji reactions, and shared Cozy Bucket List.
- **Ourly AI Companion & Quick Snap AI Captions**: Server-side Gemini API (`@google/genai`) endpoints for tailored date ideas, streaming daily love sparks, multi-turn companion chat, and photo caption suggestions.
- **Warm Linen & Espresso Plum Themes**: System, Linen (light), and Plum (dark) appearance modes with `PlayfairDisplay` and `PlusJakartaSans` typography.

## Local Development

```bash
npm install
npm run dev
```

The server runs on port `3000`. Configure `GEMINI_API_KEY` (server-side) and `VITE_MAPBOX_TOKEN` (client-side Mapbox public token) as documented in `.env.example`.
