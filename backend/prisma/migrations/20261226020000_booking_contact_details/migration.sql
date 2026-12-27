-- Preserve existing customer details before making the account relation optional.
ALTER TABLE "Booking"
  ADD COLUMN "customerFullName" TEXT,
  ADD COLUMN "customerEmail" TEXT,
  ADD COLUMN "customerPhone" TEXT;

UPDATE "Booking" AS b
SET
  "customerFullName" = u.full_name,
  "customerEmail" = u.email,
  "customerPhone" = u.phone
FROM "User" AS u
WHERE b."userId" = u.id;

ALTER TABLE "Booking"
  ALTER COLUMN "userId" DROP NOT NULL,
  ALTER COLUMN "customerFullName" SET NOT NULL,
  ALTER COLUMN "customerEmail" SET NOT NULL,
  ALTER COLUMN "customerPhone" SET NOT NULL;
