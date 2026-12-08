# 402

[![CI](https://github.com/created-with-love/402/actions/workflows/ci.yml/badge.svg)](https://github.com/created-with-love/402/actions/workflows/ci.yml)

A browser drag-racing game: 468 real cars, one quarter mile (402 m), and a physics model checked against factory figures. In English and Ukrainian.

**Play:** https://drag-402.vercel.app (no sign-up)

[![A BMW M5 CS beats an Audi RS6 by 0.22 s](docs/race.webp)](https://drag-402.vercel.app/race)

You hold the throttle, release on green and shift by hand. A run can be sent to a friend as a link: they race a replay of it in the same car. There is also a daily race, a garage for customizing cars, and a finish video recorded in the browser.

Unofficial, non-commercial fan project.

## Quick start

Needs Node 22+, pnpm 12, and Docker or a local PostgreSQL.

```bash
cp .env.example .env             # pick the Docker or the local DATABASE_URL
docker compose up -d             # skip with a local Postgres
pnpm install                     # also builds packages/core and the Prisma client
pnpm db:deploy && pnpm db:seed   # migrations, then the catalog
pnpm dev                         # web http://localhost:3402, API http://localhost:4020
```

To run only the website, with no database or API:

```bash
pnpm install
pnpm --filter web build && pnpm --filter web start
```

| Command | What it does |
|---|---|
| `pnpm test` | Physics accuracy, replay, tuning, data and translation checks |
| `pnpm build` | Production build of every package |
| `pnpm calibrate` | Table of simulated and factory times for each car |
| `pnpm db:seed` | Sync Postgres with the catalog; safe to repeat |
| `pnpm people` | Review cars submitted by players (`ok <id>`, `del <id>`) |

## Architecture

```
packages/core          physics, tuning, replay codes, car catalog, records
   |          \
   | import    \ db:seed
   v            v
apps/web       PostgreSQL <--- apps/api (NestJS + Prisma)
   ^                               |
   +---- HTTP, only with an API ---+
```

| Part | Stack | Responsibility |
|---|---|---|
| `packages/core` | TypeScript, no runtime dependencies | Simulation and source of truth for the data |
| `apps/web` | Next.js 15, React 19, Tailwind 4, Canvas 2D, Web Audio | The game, pages and link previews |
| `apps/api` | NestJS 11, Prisma 7 | Read-only catalog and records API |
| Database | PostgreSQL 17 | Normalized catalog, records, player cars |

Development reads the catalog through the API. **Production has no API or database:** without `API_URL`, the web server imports the same data from `packages/core`. Hosting stays free, with no cold start from a sleeping backend. The API and schema keep the full path working for when server-side features need it.

## How it works

### Physics

`Run` in `packages/core/src/physics.ts` integrates longitudinal motion in 1 ms steps: torque curve, gearing, clutch or converter, turbo lag, weight transfer, tyre grip, drag and rolling resistance.

- **Constants are shared by all cars.** Tuning them per car would make the comparison with factory times meaningless. `packages/core/scripts/fit.ts` fits them on two thirds of the catalog and checks them on the rest.
- **Accuracy is tested.** The 0-100 km/h error is 0.230 s RMS, and 390 of 468 cars are within 0.3 s. `pnpm test` fails above 0.235 s RMS, below 83% within 0.3 s, or if any car is off by more than 0.85 s.
- **Runs are deterministic.** A step uses only basic arithmetic and comparisons, so the browser and the server get the same result.

Some car parameters are estimates and are marked `estimated` in the data. Stage 1 and Stage 2 gains are approximate too.

#### Weather

`packages/core/src/weather.ts` defines five conditions: clear, cool, heat, rain and snow. Each changes air density (drag), engine power, tyre grip and rolling resistance, the same way for every car.

- Clear is the calibrated baseline, so its results match runs recorded before weather existed.
- Power follows the ISO 1585 temperature corrections. They are stored as precomputed constants, because `Math.pow` may differ between browsers.
- Grip and rolling resistance outside clear weather are typical approximate values. In snow every car is on the same winter tyres.
- Electric motors are treated as unaffected by temperature; battery limits in the cold are not modelled.

### Challenge links

A link stores inputs, not a trusted result: car, stage, reaction, launch, shift ticks and weather, plus the expected time. `decodeDuel` replays the run and rejects the link if the time differs. No storage or accounts are needed.

Two trade-offs:

- Changing the physics or a car's data invalidates its old links and personal bests.
- Reaction time and shift moments come from the client, so a valid link does not prove a human drove it. A public leaderboard would need more than this.

### Frontend

- **Race loop:** `components/race/use-race.ts` advances the simulation with `requestAnimationFrame`; physics stays at 1 ms whatever the frame rate.
- **Graphics:** `components/scene.ts` draws the track and `draw-car.ts` the cars, from parameters in `lib/car-models.ts`. Bodies are cached as sprites to aim for 60 fps on phones.
- **Sound:** an AudioWorklet plays real engine recordings cut into engine cycles, choosing cycles close to the current rpm. A random house track gets louder and clearer as the car rolls up to the stage after the finish. The radio is off while a race is open.
- **Finish video:** the finish is replayed and recorded with `MediaRecorder` after the race, so recording never slows the game.
- **Link previews:** `/og` draws the player's car on the server with the same canvas code, through `@napi-rs/canvas`.
- **Languages:** both strings sit next to the code as `tr("укр", "eng")`. The language comes from a cookie, then from `Accept-Language`. Car slugs are the same in both, so links work across languages.
- **State:** records, the garage and settings live in `localStorage`. The daily pair and weather are computed from the Kyiv date, so everyone gets the same ones.

### Backend

| Endpoint | Returns |
|---|---|
| `GET /cars` | The whole catalog |
| `GET /cars/:slug` | One car |
| `GET /records?metric=402&class=stock` | Records; metric `0-100`, `100-200`, `0-200` or `402`, class `stock` or `tuned` |

### Database

- **Catalog:** `Make > Model > Generation > Variant`. `Engine` and `Gearbox` are separate tables because many variants share them.
- **Records:** `WorldRecord`, each with its source and how the figure was obtained.
- **Player cars:** `PlayerCar`, hidden until approved by hand. The browser that submitted a car keeps a token to delete it.

The catalog lives in code, so data changes are reviewed and tested like any other change. Postgres gets a copy from the seed script, which also removes cars no longer in the catalog. Do not edit those tables by hand.

Player cars are the exception: the web app reads and writes them directly through server actions, since production has no API.

## Configuration

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | `.env` | Postgres for the API, migrations and seed |
| `PORT` | `.env` | API port, 4020 by default |
| `API_URL` | web environment | Catalog API. Defaults to `http://localhost:4020` in development; leave unset in production |
| `PEOPLE_DATABASE_URL` | `apps/web/.env.local` | Enables `/people` and publishing cars. Unset means hidden |
| `NEXT_PUBLIC_CONTACT` | web environment | Contact shown on the legal pages |

## Deployment

Vercel builds `apps/web` (set as the root directory) on every push to `main`. To enable player cars, create a Postgres database, run `DATABASE_URL=... pnpm db:deploy`, set `PEOPLE_DATABASE_URL` in Vercel and redeploy.

## Adding a car

1. Add a row to `packages/core/src/catalog-data.ts`, with its engine and gearbox if they are new.
2. Run `pnpm test`, then `pnpm db:seed`.
3. For a new generation, add its body to `apps/web/src/lib/car-models.ts`, a photo to `public/cars`, a 480x300 copy to `public/cars/thumb`, and the author and licence to `src/lib/photos.json`.

Adding or removing cars can change today's daily pair.

## Credits

Car specs and some records come from Wikipedia (CC BY-SA 4.0), photos from Wikimedia Commons. Engine recordings are CC BY 3.0. Radio music is by Kevin MacLeod (CC BY 4.0); the house tracks at the finish are CC BY 3.0 and CC BY-SA 3.0. All authors are listed on [/credits](https://drag-402.vercel.app/credits).
