CREATE TABLE "PlayerCar" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "story" TEXT NOT NULL DEFAULT '',
    "owner" BOOLEAN NOT NULL DEFAULT false,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "token" UUID NOT NULL DEFAULT gen_random_uuid(),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerCar_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PlayerCar_code_key" ON "PlayerCar"("code");
CREATE UNIQUE INDEX "PlayerCar_token_key" ON "PlayerCar"("token");
CREATE INDEX "PlayerCar_approved_createdAt_idx" ON "PlayerCar"("approved", "createdAt");
