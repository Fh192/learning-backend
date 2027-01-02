-- AlterTable
ALTER TABLE "outbox_events" ADD COLUMN     "lock_token" UUID,
ADD COLUMN     "locked_until" TIMESTAMPTZ;
