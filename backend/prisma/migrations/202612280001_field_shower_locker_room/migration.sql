ALTER TABLE "Field"
  ADD COLUMN "hasShower" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "hasLockerRoom" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "FieldInspection"
  ADD COLUMN "verifiedHasShower" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "verifiedHasLockerRoom" BOOLEAN NOT NULL DEFAULT false;
