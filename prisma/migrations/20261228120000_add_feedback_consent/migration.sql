-- AlterTable
-- Records the privacy-notice version and timestamp a user agreed to when
-- submitting feedback (Kenya Data Protection Act 2019, s.32(1): the controller
-- bears the burden of proving consent). Nullable so existing rows stay valid.
ALTER TABLE "Feedback" ADD COLUMN "consentVersion" TEXT,
ADD COLUMN "consentAt" TIMESTAMP(3);
