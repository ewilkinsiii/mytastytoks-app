# MyTastyToks

A recipe app for iPhone and Android, built with Expo (React Native) and TypeScript.

## Run it

```bash
npm install
npx expo start
```

Press `i` for the iOS simulator (needs Xcode on a Mac), `a` for Android, or scan the
QR code with [Expo Go](https://expo.dev/go) to run it on a real phone in about a minute.

## What's here

| Screen | File | Notes |
| --- | --- | --- |
| Feed | `app/(tabs)/index.tsx` | Scrollable recipe list |
| Search | `app/(tabs)/search.tsx` | Free-text plus category filters; searches ingredients too |
| Saved | `app/(tabs)/saved.tsx` | Device-local, newest first |
| Settings | `app/(tabs)/settings.tsx` | Notification toggles (not yet wired), account placeholders |
| Recipe | `app/recipe/[id].tsx` | Ingredients, method, start-cooking button |
| Cook mode | `app/cook/[id].tsx` | One step at a time, screen held awake, per-step timers |

## Content

**The recipes in `data/recipes.json` are samples, not real MyTastyToks content.**
They exist so the app runs before a backend does.

All content goes through `lib/content.ts`. To switch to a real API, set one
environment variable:

```bash
# .env
EXPO_PUBLIC_API_URL=https://api.mytastytoks.com
```

The app then calls `GET /recipes` and `GET /recipes/:id` instead of reading the
bundled JSON, and the amber "sample recipes" banner disappears. Nothing else
needs to change, as long as the API returns objects matching `lib/types.ts`.

## Not built yet

These are deliberate gaps, in the order they should be closed:

1. **Accounts** — `lib/saved.ts` keeps saved recipes on the device only. Keep its
   exported functions and make the implementation write through to the backend.
2. **Push notifications** — the Settings toggles are local state. They need an
   APNs key, a device-token store, and a recorded opt-in before anything is sent.
3. **Purchases** — nothing yet. What you sell decides the path: digital unlocks
   must use Apple's in-app purchase, physical goods must not.
4. **Account deletion** — App Store guideline 5.1.1(v) requires it in-app once
   account creation exists. Build it alongside sign-in, not before submission.
5. **Real imagery** — `components/recipe-thumb.tsx` draws a colour block from the
   recipe id. Give a recipe an `imageUrl` and it renders that instead.

## Checks

```bash
npx tsc --noEmit     # types
npx eslint . --ext .ts,.tsx
npx expo export --platform ios    # proves it bundles
```
