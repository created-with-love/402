-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Fuel" AS ENUM ('petrol', 'diesel', 'electric');

-- CreateEnum
CREATE TYPE "GearboxKind" AS ENUM ('manual', 'automatic', 'dct', 'single');

-- CreateEnum
CREATE TYPE "Drivetrain" AS ENUM ('RWD', 'FWD', 'AWD');

-- CreateEnum
CREATE TYPE "Tyre" AS ENUM ('touring', 'sport', 'performance');

-- CreateEnum
CREATE TYPE "DataStatus" AS ENUM ('verified', 'estimated');

-- CreateTable
CREATE TABLE "Make" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Make_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Model" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "makeId" INTEGER NOT NULL,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Generation" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "modelId" INTEGER NOT NULL,

    CONSTRAINT "Generation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Engine" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fuel" "Fuel" NOT NULL,
    "turbo" BOOLEAN NOT NULL,
    "powerKw" INTEGER NOT NULL,
    "torqueNm" INTEGER NOT NULL,
    "redline" INTEGER NOT NULL,
    "curve" JSONB NOT NULL,

    CONSTRAINT "Engine_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Gearbox" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "GearboxKind" NOT NULL,
    "ratios" DOUBLE PRECISION[],

    CONSTRAINT "Gearbox_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Variant" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "generationId" INTEGER NOT NULL,
    "engineCode" TEXT NOT NULL,
    "gearboxCode" TEXT NOT NULL,
    "drivetrain" "Drivetrain" NOT NULL,
    "tyre" "Tyre" NOT NULL,
    "finalDrive" DOUBLE PRECISION NOT NULL,
    "massKg" INTEGER NOT NULL,
    "cd" DOUBLE PRECISION NOT NULL,
    "frontalAreaM2" DOUBLE PRECISION NOT NULL,
    "wheelRadiusM" DOUBLE PRECISION NOT NULL,
    "frontWeight" DOUBLE PRECISION NOT NULL,
    "cgHeightRatio" DOUBLE PRECISION NOT NULL,
    "topSpeedKmh" INTEGER NOT NULL,
    "factoryZeroTo100" DOUBLE PRECISION NOT NULL,
    "factoryZeroTo200" DOUBLE PRECISION,
    "dataStatus" "DataStatus" NOT NULL,
    "notes" TEXT NOT NULL,
    "sources" TEXT[],

    CONSTRAINT "Variant_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE UNIQUE INDEX "Make_name_key" ON "Make"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Model_makeId_name_key" ON "Model"("makeId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Generation_modelId_code_key" ON "Generation"("modelId", "code");

-- CreateIndex
CREATE INDEX "Variant_generationId_idx" ON "Variant"("generationId");

-- CreateIndex
CREATE INDEX "Variant_engineCode_idx" ON "Variant"("engineCode");

-- CreateIndex
CREATE INDEX "Variant_gearboxCode_idx" ON "Variant"("gearboxCode");

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_makeId_fkey" FOREIGN KEY ("makeId") REFERENCES "Make"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Generation" ADD CONSTRAINT "Generation_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "Generation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_engineCode_fkey" FOREIGN KEY ("engineCode") REFERENCES "Engine"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_gearboxCode_fkey" FOREIGN KEY ("gearboxCode") REFERENCES "Gearbox"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

