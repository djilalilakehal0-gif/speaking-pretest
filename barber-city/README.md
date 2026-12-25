# Barber City

Two apps for a barbershop, men's and children's cuts, Android and iOS, from one codebase and one database:

| App | For | App id | Built with |
| --- | --- | --- | --- |
| **Barber City** | Customers | `com.barbercity.app` | default |
| **Barber City Manager** | The owner and the barbers | `com.barbercity.manager` | `EXPO_PUBLIC_APP=shop` |

`src/app/_layout.tsx` decides which screens each app has. Both speak French, and so do the messages the database writes. Prices are in euros (`shop_settings.currency`).

Expo SDK 58, React Native, TypeScript, Supabase.

**Customers** browse prices, pick a barber and a time, book for themselves or their children, move or cancel, and get reminders.
**Barbers** see their own calendar, finish visits and take payments.
**Admins** also run services, prices, the team, shifts, offers, customers, payments, reports, opening hours and booking rules.

## Run it locally

Needs Node 22+, Docker and `psql`.

```bash
cd barber-city
npm ci
npm run db:start          # local Supabase; prints the URL and the anon key
cp .env.example .env.local   # paste those two values
npm run db:demo           # optional: demo accounts and three months of history
npm start                 # the customer app; npm run start:shop for the manager
```

Demo accounts, all with the password `barbercity`: `admin@demo.test`, `barber@demo.test`, `customer@demo.test`.
On a real phone, use your computer's LAN address in `.env.local` instead of `127.0.0.1`.
Push needs a development build (`npx expo run:android` or `run:ios`); Expo Go can't receive it.

## Go live

### 1. Database

Create a project at supabase.com, then:

```bash
npx supabase login
npx supabase link --project-ref YOUR_REF
npx supabase db push --include-seed   # tables, rules and the starter menu
npx supabase config push              # email confirmation, password rules, code emails
```

Never run `scripts/demo.sql` there: its passwords are public.
In **Authentication > SMTP** connect your own mail service. Supabase's built-in one sends only a few emails an hour.

### 2. The first admin

Sign up in either app, then run this once in the SQL editor. Later roles are given in Barber City Manager, under Customers.
A barber signs up in the manager app and waits there until you do.

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');
```

In the manager app, open **More** and set the address, phone, currency, time zone, opening hours, team and prices.
The seeded menu, barbers and offers are samples: replace them.

### 3. Push notifications

```bash
npx eas-cli init                      # put the project id in EAS_PROJECT_ID
npx eas-cli credentials               # Android: FCM key. iOS: APNs key
SECRET=$(openssl rand -hex 32)
npx supabase secrets set PUSH_FUNCTION_SECRET=$SECRET
npx supabase functions deploy push-dispatch
echo $SECRET
```

Then tell the database where to send them, in the SQL editor:

```sql
select vault.create_secret('https://YOUR_REF.supabase.co/functions/v1/push-dispatch', 'push_function_url');
select vault.create_secret('THE_SECRET', 'push_function_secret');
```

Without this step everything else works, and messages still appear inside the app.

### 4. Store builds

Add the variables below to the EAS `production` environment, then:

```bash
npx eas-cli build --platform all --profile production        # customers
npx eas-cli build --platform all --profile production-shop   # manager
npx eas-cli submit --platform all --profile production       # then production-shop
```

| Variable | What it is |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public key. Never the service role key |
| `EAS_PROJECT_ID` | Needed for push |
| `GOOGLE_SERVICES_JSON` | Path to Firebase's `google-services.json`, with both app ids in it. Android push only |

The app ids are in `app.config.ts`. They can't change after the first release.
Both stores also ask for a privacy policy URL.

### APK from GitHub

`.github/workflows/build-barber-city-apk.yml` tests every pull request. On `main` it publishes two signed APKs to Releases:
`BarberCity.apk` and `BarberCityManager.apk`.
The workflow holds the live project's URL and publishable key. To point builds at another project, set the repository
variables `BARBER_CITY_SUPABASE_URL` and `BARBER_CITY_SUPABASE_ANON_KEY`.

### iPhone, without the App Store

`.github/workflows/pages.yml` publishes both apps as websites on every push to `main`:

- Customers: https://djilalilakehal0-gif.github.io/speaking-pretest/barber-city/
- Manager: https://djilalilakehal0-gif.github.io/speaking-pretest/barber-city-manager/

Opened in Safari, they explain how to add themselves to the home screen, where they run full screen under their own icon.
The addresses never change, so they are safe to print. Messages appear inside the app; there are no push alerts here.
To build the same folders locally: `npm run build:pages -- dist-pages`.

## How booking stays correct

- Free times come from one database function that combines opening hours, shifts, closures, time off and existing bookings.
- A Postgres exclusion constraint makes two overlapping bookings for one barber impossible, whatever the app sends.
- Customers can't write to bookings, payments or roles. Each change goes through a function that checks who is asking.
- Notice, how far ahead people can book, the cancellation window and open bookings per customer are set in the app.

Payments are recorded, not charged: customers pay at the shop.

## Checks

```bash
npm run typecheck && npm run lint
npm test                  # time, money and form helpers
npm run test:db           # booking rules and permissions. Wipes local bookings and accounts
npm run db:reset && npm run db:demo && npm run build:web && npm run build:web:shop && npm run build:pages && npm run test:e2e   # both apps in a browser
```

## Where things are

| | |
| --- | --- |
| `src/app` | Screens. `manage/` is the manager app |
| `src/components` | Design system |
| `src/lib/api.ts` | Every read and write |
| `supabase/migrations` | Tables, permissions, booking rules, reports |
| `supabase/functions/push-dispatch` | Sends queued notifications |

Photos: Unsplash, under the Unsplash licence.
