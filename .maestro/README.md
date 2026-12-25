# End-to-end flows

[Maestro](https://docs.maestro.dev) drives the built app the way a person
would: real taps on a simulator or emulator, no mocks. These flows run
against a **real account and a real API**, so they clean up after themselves —
anything a flow creates, it deletes before it finishes.

## Running them

Maestro needs a build installed on a simulator or emulator. Expo Go will not
do: the app uses native modules (camera, speech), so build a development
client first.

```sh
# once
curl -fsSL https://get.maestro.mobile.dev | bash
npx expo run:ios          # or: npx expo run:android

# then
npm run e2e                                   # the whole suite, in order
maestro test .maestro/flows/06-pantry.yaml    # one flow
maestro test .maestro --include-tags pantry   # one area
maestro studio                                # poke at selectors by hand
```

Tags in use: `auth`, `content`, `planning`, `pantry`, `camera`, `settings`.

## Signing in

`subflows/sign-in.yaml` signs in with an emailed code, which a test cannot
read from an inbox. It relies on Clerk **test mode**, on by default for a
development instance: any address carrying the `+clerk_test` subaddress sends
no real email and verifies with the fixed code `424242`.

The address and code live in `config.yaml`. Point them at another account
without editing the file:

```sh
maestro test .maestro -e EMAIL=you+clerk_test@mytastytoks.com
```

Two things to know. The test user has to **exist** — create it once through
the app or the Clerk dashboard. And the flows read from that account, so a
brand-new one with no recipes will skip the filtering steps rather than fail;
`02-recipes.yaml` checks for the empty state first.

## Selectors

Flows tap by `testID` wherever a control has one, and fall back to visible
copy only where the copy is the thing being tested. If you rename a `testID`,
grep this directory before you push.

## What is deliberately not covered

- **Extracting a recipe from TikTok.** It spends tokens and takes minutes.
  `03-add-recipe.yaml` checks the form, not the submission.
- **An actual barcode scan.** A simulator has no camera to point at a
  barcode. `07` and `08` cover the way in, both permission states and the
  manual fallback; the lookup and its unknown-code path are covered against
  the API instead.
- **Deleting the account.** `09-settings.yaml` asserts the row is there and
  leaves it alone.

## In CI

`.eas/workflows/e2e-test-ios.yml` and `e2e-test-android.yml` build the
`e2e-test` profile from `eas.json` and run every flow on each pull request.
Run one by hand with:

```sh
eas workflow:run .eas/workflows/e2e-test-ios.yml
```

The pull-request trigger only fires once the GitHub repo is linked to the
EAS project.
