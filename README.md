# MyTastyToks

The MyTastyToks mobile app for iPhone and Android: Expo (React Native),
TypeScript, Expo Router, NativeWind.

It is a client for the existing [mytastytoks.com](https://mytastytoks.com)
backend, not a standalone app. Recipes are extracted from TikTok videos by the
server's AI; the app signs you into the same account and shows the same
recipes.

---

## Running it

```bash
npm install
npx expo start
```

**Expo Go will not run this app.** It uses native modules the Go client does
not bundle — camera, speech synthesis, speech recognition. Build a development
client once, then `npx expo start` attaches to it:

```bash
npx expo run:ios        # needs Xcode, macOS only
npx expo run:android    # needs Android Studio
```

Rebuild the dev client (not just restart) whenever a native module is added or
`app.json` changes. `--clear` only resets the JavaScript bundler cache.

### Environment

Create `.env` at the project root:

```bash
EXPO_PUBLIC_API_URL=https://mytastytoks.com/api
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
```

Both are read at build time and **ship inside the bundle**, so anything
prefixed `EXPO_PUBLIC_` is public. The Clerk *publishable* key is designed for
that. `CLERK_SECRET_KEY` must never appear here — it belongs on the server
only.

Leave `EXPO_PUBLIC_API_URL` unset and the app falls back to the sample recipes
in `data/recipes.json` and shows a banner saying so. That path needs no
account and is useful for working on layout offline.

---

## What's here

Five tabs, and a set of pushed screens reached from them.

| Tab | File | Notes |
| --- | --- | --- |
| Recipes | `app/(tabs)/index.tsx` | Your recipes, with search over titles and ingredients |
| Add | `app/(tabs)/add.tsx` | Paste a TikTok link for the AI to read, or type a recipe in |
| Meals | `app/(tabs)/meals.tsx` | Calendar and Menus segments; pantry and shopping list in the header |
| Saved | `app/(tabs)/saved.tsx` | Server-backed bookmarks |
| Settings | `app/(tabs)/settings.tsx` | Account, token usage, read-aloud, account deletion |

| Screen | File |
| --- | --- |
| Recipe, and editing one | `app/recipe/[id].tsx`, `app/recipe/edit/[id].tsx` |
| Cook mode | `app/cook/[id].tsx` |
| Menus | `app/meal/new.tsx`, `app/meal/[id].tsx`, `app/meal/add-recipe/[id].tsx` |
| Calendar | `app/calendar/add/[date].tsx` |
| Shopping list | `app/shopping-list/index.tsx`, `app/shopping-list/build/[start].tsx` |
| Pantry | `app/pantry/index.tsx`, `app/pantry/add.tsx`, `app/pantry/scan.tsx` |

The tab bar is full at five, so the pantry and the shopping list are reached
from icons in the Meals header rather than tabs of their own.

### Cook mode

One step at a time, screen held awake, per-step timers. Steps can be read
aloud (`lib/speak.ts`), and these phrases are recognised while cooking
(`lib/voice-commands.ts`): **next**, **previous**, **repeat**, **complete**,
**start timer**, **pause**. Each has synonyms; both can be turned off.

> API recipes store instructions as plain strings with no timer attached, so
> per-step timers only fire on recipes that carry one.

### Signing in

Sign-in is the first screen, not an optional extra: `/api/recipes` is behind
`requireAuth` and returns only the signed-in user's own recipes.

The instance accepts **emailed codes only** — no password step — so the app
asks for an email, then a six-digit code (`components/sign-in-screen.tsx`).
Accounts are created on the website, not in the app.

---

## Architecture

Everything that touches the network goes through **`lib/content.ts`**. It owns
the base URL, attaches the Clerk token, maps the server's shapes
(`lib/api-types.ts`) to the app's (`lib/types.ts`), and turns a 401 into a
`NotAuthorizedError` the screens can show. Nothing else calls `fetch`.

The token getter is registered **during render** in the root layout's `Gate`,
not in an effect. React runs child effects before parent effects, so an effect
there would let a tab's first request fire unauthenticated.

Other pieces worth knowing:

| File | Does |
| --- | --- |
| `lib/revalidate.ts` | `bumpContent()` after a write; screens watching `useContentVersion()` refetch |
| `lib/saved.ts` | Bookmarks, toggled optimistically and rolled back on failure |
| `lib/shopping.ts` | Quantity parsing, the ten-category vocabulary, list building |
| `lib/dates.ts` | Local `YYYY-MM-DD` keys and UTC month maths, so a day never slips a timezone |
| `hooks/use-async.ts` | The load / error / retry shape every screen uses |

API surface in use: `/auth`, `/recipes`, `/bookmarks`, `/meals`,
`/meal-calendar`, `/shopping-list`, `/pantry`.

---

## Testing

### Static checks

```bash
npx tsc --noEmit                   # types
npm run lint                       # eslint, incl. the React Compiler rules
npx expo export --platform ios     # proves it bundles
```

SDK 58 enables React Compiler lint rules. The common ones: no `setState` in an
effect that could be derived during render, no writing a ref during render,
and dependency arrays must be literal.

### End-to-end tests

[Maestro](https://docs.maestro.dev) drives a real build on a simulator or
emulator. Nine flows live in `.maestro/flows`, covering sign-in, recipes,
adding a recipe, the meal calendar, the shopping list, the pantry, the
scanner's two permission states and settings.

**Install Maestro and a build, once:**

```bash
curl -fsSL https://get.maestro.mobile.dev | bash
npx expo run:ios          # or: npx expo run:android
```

**Run them:**

```bash
npm run e2e                                    # the whole suite, in order
maestro test .maestro/flows/06-pantry.yaml     # one flow
maestro test .maestro --include-tags pantry    # one area
maestro studio                                 # explore selectors by hand
```

Tags: `auth`, `content`, `planning`, `pantry`, `camera`, `settings`.

**Before the first run,** create the test user the flows sign in as. They sign
in, they do not sign up. Sign-in uses Clerk test mode, on by default for a
development instance: an address carrying the `+clerk_test` subaddress sends
no real email and verifies with the fixed code `424242`. The address and code
are `env` in `.maestro/config.yaml`, or pass your own:

```bash
maestro test .maestro -e EMAIL=you+clerk_test@mytastytoks.com
```

The flows run against a **live account and a real API**, so each one deletes
whatever it creates. Three things are left out on purpose — extracting a
recipe from TikTok (spends tokens, takes minutes), an actual barcode scan (a
simulator has no camera to point at one) and account deletion.
`.maestro/README.md` has the detail.

Flows tap by `testID` wherever a control has one. If you rename one, grep
`.maestro` before pushing.

### In CI

`.eas/workflows/e2e-test-ios.yml` and `e2e-test-android.yml` build the
`e2e-test` profile from `eas.json` and run every flow on each pull request.
By hand:

```bash
eas workflow:run .eas/workflows/e2e-test-ios.yml
```

The pull-request trigger fires only once the GitHub repo is linked to the EAS
project.

---

## Expo MCP

`.mcp.json` registers Expo's remote MCP server, so an agent opened on this
repo picks it up with no per-machine setup. That covers docs, builds, workflow
runs and TestFlight crashes.

The local half — router sitemap, app logs, and tapping or screenshotting a
simulator — needs the dev server running with MCP enabled:

```bash
npx expo whoami || npx expo login
npm run start:mcp
```

Reconnect the MCP connection each time the dev server stops or starts. Local
iOS support is simulator-only, and macOS-only.

---

## Still open

Server-side, in `DarkStarUD/tastytok`:

1. **`DELETE /api/account` does not exist.** The app's deletion row calls it;
   the route was written and handed over but is not deployed. App Store
   guideline 5.1.1(v) requires in-app deletion.
2. **No CORS middleware is mounted.** The `cors` package is a dependency but
   unused, so a browser fetch from the Expo web target is blocked.
3. **`DELETE /api/shopping-list/completed` is unreachable** — it is registered
   after `DELETE /api/shopping-list/:id`, so Express matches the parameter
   route with `id="completed"`. "Clear ticked" deletes items one at a time
   instead.
4. **`PATCH /api/recipes/:id` uses truthiness guards**, so an empty value
   cannot clear a field.
5. **Token defaults disagree**: new users get 200, a monthly reset restores
   300, and the error message claims 300.

In the app:

6. **Push notifications** — the Settings toggles are still local state. They
   need an APNs key, a device-token store and a recorded opt-in.
7. **Purchases** — nothing yet. Digital unlocks must use Apple's in-app
   purchase; physical goods must not.
