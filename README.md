# Wear Again

A mobile app for selling, exchanging and donating clothes.

Built with React Native, Expo SDK 57, TypeScript, Expo Router and Supabase.

Mobile Application Development coursework project.

## Set up

1. Install Node.js with npm, then install the locked dependencies with `npm ci`.
2. Create a Supabase project. In the SQL Editor, run the files in
   `supabase/migrations` in order, `001` to `005`. A database that already ran
   `supabase/schema.sql` (the same as `001`) only needs `002` to `005`.
   They create the tables, the Row Level Security policies, the photo bucket,
   the Cairo areas and meeting points, and the functions that accept, cancel
   and complete swaps on the server.
3. Create a Google Cloud API key with the YouTube Data API v3 enabled.
4. Copy `.env.example` to `.env` and fill in the values. `.env` is not
   committed. `GOOGLE_MAPS_ANDROID_API_KEY` is only needed for the APK; Expo Go
   shows the map without it.
5. For Scan to List, enable the Cloud Vision API on the Google project, then
   deploy the function and store its key as a secret (the key never reaches the
   app):

   ```sh
   npx supabase secrets set GOOGLE_VISION_API_KEY=your_vision_key
   npx supabase functions deploy describe-garment
   ```

   Without it, Scan to List says recognition is unavailable and the user fills
   in the form by hand.
6. Optional demo data: edit the two emails at the top of
   `supabase/seed/demo.sql` and run it in the SQL Editor.

## Run the app

```sh
npx expo start --go
```

Open the project with an Expo Go version compatible with SDK 57.

```sh
npm run typecheck
npm test
```

## Screens

The app has 18 screens:

| Screen | Route |
| --- | --- |
| Sign in | `/sign-in` |
| Create account | `/sign-up` |
| Browse | `/` |
| Search and filters | `/search` |
| Item details | `/items/[id]` |
| Create listing | `/create` |
| My listings | `/my-listings` |
| Edit listing | `/listings/[id]/edit` |
| Profile | `/profile` |
| Edit profile | `/edit-profile` |
| My completed listings | `/completed-listings` |
| My requests | `/requests` |
| Incoming requests | `/incoming-requests` |
| Request details | `/requests/[id]` |
| Pickup room | `/requests/[id]/pickup` |
| Cairo map | `/map` |
| My wishlist | `/wishlist` |
| Scan to list | `/scan-listing` |

## Architecture

The app follows the Provider pattern with a feature-first structure.

- `src/app` holds the Expo Router files. They only connect routes to screens.
  The root layout uses `Stack.Protected` so signed out users only see the sign
  in screens.
- `src/features/<feature>` holds everything for one feature: its screens, its
  components, its rules (`*-rules.ts`, `auth-validation.ts`) and its Supabase
  calls (`*-api.ts`).
- `src/state` holds the two providers. `AuthProvider` keeps the Supabase session.
  `AppProvider` loads profiles, listings and requests for the signed in user,
  listens for Realtime changes and offers the actions the screens call.
- `src/lib` holds shared helpers: the Supabase client, photo picking and upload,
  haptic feedback and error messages.
- `src/data` holds the types and the fixed options.

Screens read the providers with `useAuth()` and `useApp()` and never call
Supabase directly.

## Data storage

Supabase stores everything in the cloud:

| Table | What it holds |
| --- | --- |
| `profiles` | name, city, bio and avatar of each user |
| `listings` | the clothes, with price, photo, type and status |
| `requests` | purchase, exchange and donation requests, including a swap of one listing for another |
| `areas` | the Cairo districts, their map position, spellings and neighbours |
| `meeting_points` | public places where swaps are handed over |
| `meetups` | the agreed place and time for an accepted request |
| `handover_codes` | one-time codes for the QR handover, stored only as a hash |
| `wishes` | what each user is looking for, used for matching |

Accepting a request, cancelling it and completing the handover run as database
functions, so both garments are reserved or released together and two people
cannot accept the same item at once.

Photos go to the public `photos` storage bucket, in a folder named after the
user's id. Row Level Security is on for every table: everyone signed in can
browse listings and profiles, only owners can change their listings, and a
request is only visible to its requester and the listing owner. The session is
kept on the phone, so users stay signed in after a restart.

## Google API and device features

- **YouTube Data API v3**: the item details screen searches for styling videos
  for the item and opens them in the YouTube app.
- **Camera and photo library** (`expo-image-picker`): listing photos and profile
  pictures.
- **Haptics** (`expo-haptics`): a short vibration when an action succeeds or
  fails.
- **Google Maps** (`react-native-maps`): the Cairo map of listings by district.
- **Location** (`expo-location`): centres the map near the user, only when they
  ask; the position is never saved.
- **Camera QR scanning** (`expo-camera`): completes a handover by scanning the
  other phone's code.
- **Google Cloud Vision** (Edge Function `describe-garment`): suggests the
  category, colour and size from a photo.

## Tests

- Unit and component tests (Jest, `jest-expo`, React Native Testing Library)
  are in `__tests__`. Run them with `npm test`.
- End-to-end flows (Maestro) are in `.maestro`. See `.maestro/README.md`.

## Build

The Android APK is built with EAS Build using the `preview` profile in
`eas.json`. The three `EXPO_PUBLIC_` values are stored as EAS environment
variables for the `preview` environment, not in the project files.

```sh
eas build --platform android --profile preview
```

Repository: https://github.com/george9999cpu/WA
