CREATE TYPE "Powertrain" AS ENUM ('petrol', 'hybrid', 'electric');
CREATE TYPE "Segment" AS ENUM ('street', 'sport', 'hyper');

-- Рекорди повністю перезаповнює db:seed
DELETE FROM "WorldRecord";
ALTER TABLE "WorldRecord"
  ADD COLUMN "powertrain" "Powertrain" NOT NULL,
  ADD COLUMN "segment" "Segment" NOT NULL,
  ADD COLUMN "photo" TEXT,
  ADD COLUMN "spec" TEXT,
  ADD COLUMN "note" TEXT;
