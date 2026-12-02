-- AlterTable (non-destructive nullable column for ephemeral-safe PDF regeneration)
ALTER TABLE "PDFReport" ADD COLUMN "payloadJson" TEXT;
