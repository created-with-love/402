# 402

Drag racing with real cars and real physics. Next.js + NestJS + PostgreSQL, unofficial fan project.

**Live:** https://drag-402.vercel.app

```bash
cp .env.example .env        # choose Docker or local Postgres
docker compose up -d        # skip when using local Postgres
pnpm install
pnpm db:deploy && pnpm db:seed
pnpm dev                    # web http://localhost:3402, api http://localhost:4020
```

- `packages/core`: deterministic physics, 223-car catalog (`catalog-data.ts`) and real-world records (`records.ts`)
- `packages/core/src/tuning.ts`: Stage 1 / Stage 2 as a pure function of a car; gains are approximate and stock calibration is untouched
- `packages/core/src/duel.ts`: a recorded run as a short URL code (`/race?d=...`); decoding replays it and rejects codes whose time no longer matches
- `apps/api`: catalog and records API (Nest + Prisma)
- `apps/web`: home page, race with manual shifting, link duels, daily race (`/day`, one pair per Kyiv date), radio, records, legal pages (Next)

Without `API_URL` a production web build serves the catalog and records straight from `packages/core`, so the public site needs no API or database. On Vercel set the root directory to `apps/web`.

`pnpm calibrate` compares simulated and factory times; `pnpm test` enforces the tolerance.
To add a car, add a row to `packages/core/src/catalog-data.ts` and run `pnpm db:seed`.
`scripts/fit.ts` fits the shared model constants on two thirds of the catalog and checks them on the rest.

Car specs and part of the records come from Wikipedia (CC BY-SA 4.0).

Photos come from Wikimedia Commons; authors and licences are in `apps/web/src/lib/photos.json` and on `/credits`.
Engine sound plays real CC BY 3.0 recordings cut into engine cycles (`public/engines`, `public/engine-worklet.js`). Music: Kevin MacLeod, CC BY 4.0.
The track is a canvas scene: `components/scene.ts` (camera, effects), `party.ts` (finish line, after-race party), `crowd.ts` (people). Garage thumbnails (`public/cars/thumb`, 480x300) must be added together with a new photo.
Cars on the track are drawn from `src/lib/car-models.ts`; `silhouettes.json` holds roof outlines measured on side photos.

Set `NEXT_PUBLIC_CONTACT` (email or URL) before publishing: the terms and privacy pages show it.
