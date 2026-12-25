Expo SDK 58. Its APIs change between versions: read https://docs.expo.dev/versions/v58.0.0/ before writing code.

- `src/lib/api.ts` holds every read and write. Screens never call Supabase directly, except the sign-in screens.
- Booking rules live in the database (`supabase/migrations`), not in the app. The app only words the error codes (`src/lib/errors.ts`).
- Two apps share this code: `isShopApp` in `src/lib/env.ts`. A new screen is in both unless `src/app/_layout.tsx` puts it in one.
- Everything people read is in French, with a no-break space before `? ! : %`. Messages written by the database are in `20261225000400_french.sql`.
- Colours, type and spacing come from `src/theme.ts`.
- Before pushing: `npm run typecheck && npm run lint && npm test && npm run test:db`.
