-- Каталог перезаповнюється через db:seed, тож тимчасове значення 0 безпечне
ALTER TABLE "Engine" ADD COLUMN "cylinders" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Engine" ALTER COLUMN "cylinders" DROP DEFAULT;

CREATE TYPE "RecordClass" AS ENUM ('stock', 'tuned');
CREATE TYPE "RecordBasis" AS ENUM ('measured', 'derived', 'claimed', 'unverified');

CREATE TABLE "WorldRecord" (
    "id" SERIAL NOT NULL,
    "metric" TEXT NOT NULL,
    "class" "RecordClass" NOT NULL,
    "car" TEXT NOT NULL,
    "timeS" DOUBLE PRECISION NOT NULL,
    "trapKmh" DOUBLE PRECISION,
    "basis" "RecordBasis" NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    CONSTRAINT "WorldRecord_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "WorldRecord_metric_class_timeS_idx" ON "WorldRecord"("metric", "class", "timeS");
CREATE UNIQUE INDEX "WorldRecord_metric_class_car_key" ON "WorldRecord"("metric", "class", "car");
