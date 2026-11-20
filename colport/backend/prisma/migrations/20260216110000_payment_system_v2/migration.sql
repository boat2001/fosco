-- AlterTable
ALTER TABLE "adboard"."AuditLog"
ADD COLUMN "actorRole" TEXT,
ADD COLUMN "entityType" TEXT;

-- CreateEnum
CREATE TYPE "howfar"."PaymentChannelType" AS ENUM (
  'PAYSTACK',
  'BANK_TELLER',
  'MOMO_DIRECT',
  'BANK_API',
  'MOMO_API'
);

-- CreateEnum
CREATE TYPE "howfar"."PaymentChannelMode" AS ENUM (
  'AUTO',
  'MANUAL'
);

-- CreateEnum
CREATE TYPE "howfar"."FeeInvoiceStatus" AS ENUM (
  'UNPAID',
  'PARTIALLY_PAID',
  'PAID',
  'HAS_PENDING_REVIEW'
);

-- CreateEnum
CREATE TYPE "howfar"."PaymentAttemptStatus" AS ENUM (
  'INITIATED',
  'UNDER_REVIEW',
  'AUTO_VERIFIED',
  'MANUAL_VERIFIED',
  'REJECTED',
  'CANCELLED',
  'FAILED'
);

-- CreateEnum
CREATE TYPE "howfar"."PaymentEvidenceType" AS ENUM (
  'BANK_SLIP',
  'MOMO_SCREENSHOT',
  'TXN_REFERENCE_ONLY'
);

-- CreateEnum
CREATE TYPE "howfar"."PaymentProvider" AS ENUM (
  'PAYSTACK',
  'BANK_API',
  'MOMO_API',
  'MANUAL'
);

-- CreateTable
CREATE TABLE "howfar"."PaymentChannel" (
  "id" TEXT NOT NULL,
  "collegeId" TEXT NOT NULL,
  "type" "howfar"."PaymentChannelType" NOT NULL,
  "label" TEXT NOT NULL,
  "mode" "howfar"."PaymentChannelMode" NOT NULL,
  "bankName" TEXT,
  "accountNumber" TEXT,
  "accountName" TEXT,
  "momoNumber" TEXT,
  "momoMerchantName" TEXT,
  "apiConfig" JSONB,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PaymentChannel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."FeeInvoice" (
  "id" TEXT NOT NULL,
  "invoiceCode" TEXT NOT NULL,
  "collegeId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "periodLabel" TEXT,
  "feeItems" JSONB,
  "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "amountPaidVerified" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "amountPendingReview" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "status" "howfar"."FeeInvoiceStatus" NOT NULL DEFAULT 'UNPAID',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "FeeInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."PaymentAttempt" (
  "id" TEXT NOT NULL,
  "collegeId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "channelId" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "reference" TEXT,
  "status" "howfar"."PaymentAttemptStatus" NOT NULL DEFAULT 'INITIATED',
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "submittedBy" TEXT,
  "reviewReason" TEXT,
  "method" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PaymentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."PaymentEvidence" (
  "id" TEXT NOT NULL,
  "attemptId" TEXT NOT NULL,
  "type" "howfar"."PaymentEvidenceType" NOT NULL,
  "fileUrl" TEXT,
  "reference" TEXT,
  "payerPhone" TEXT,
  "bankName" TEXT,
  "notes" TEXT,
  "paidAt" TIMESTAMP(3),
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PaymentEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."PaymentTransaction" (
  "id" TEXT NOT NULL,
  "attemptId" TEXT NOT NULL,
  "provider" "howfar"."PaymentProvider" NOT NULL,
  "providerReference" TEXT,
  "payload" JSONB,
  "verifiedByAdminId" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."StudentBalance" (
  "id" TEXT NOT NULL,
  "collegeId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "totalBilled" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "totalPaidVerified" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "outstanding" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "StudentBalance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentChannel_collegeId_type_idx" ON "howfar"."PaymentChannel"("collegeId", "type");

-- CreateIndex
CREATE INDEX "PaymentChannel_collegeId_mode_idx" ON "howfar"."PaymentChannel"("collegeId", "mode");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentChannel_collegeId_label_key" ON "howfar"."PaymentChannel"("collegeId", "label");

-- CreateIndex
CREATE INDEX "FeeInvoice_collegeId_studentId_idx" ON "howfar"."FeeInvoice"("collegeId", "studentId");

-- CreateIndex
CREATE INDEX "FeeInvoice_collegeId_status_idx" ON "howfar"."FeeInvoice"("collegeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FeeInvoice_collegeId_invoiceCode_key" ON "howfar"."FeeInvoice"("collegeId", "invoiceCode");

-- CreateIndex
CREATE INDEX "PaymentAttempt_collegeId_status_idx" ON "howfar"."PaymentAttempt"("collegeId", "status");

-- CreateIndex
CREATE INDEX "PaymentAttempt_invoiceId_status_idx" ON "howfar"."PaymentAttempt"("invoiceId", "status");

-- CreateIndex
CREATE INDEX "PaymentAttempt_submittedAt_idx" ON "howfar"."PaymentAttempt"("submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_collegeId_reference_key" ON "howfar"."PaymentAttempt"("collegeId", "reference");

-- CreateIndex
CREATE INDEX "PaymentEvidence_attemptId_idx" ON "howfar"."PaymentEvidence"("attemptId");

-- CreateIndex
CREATE INDEX "PaymentEvidence_reference_idx" ON "howfar"."PaymentEvidence"("reference");

-- CreateIndex
CREATE INDEX "PaymentTransaction_attemptId_idx" ON "howfar"."PaymentTransaction"("attemptId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_provider_providerReference_key" ON "howfar"."PaymentTransaction"("provider", "providerReference");

-- CreateIndex
CREATE INDEX "StudentBalance_collegeId_idx" ON "howfar"."StudentBalance"("collegeId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentBalance_studentId_key" ON "howfar"."StudentBalance"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentBalance_collegeId_studentId_key" ON "howfar"."StudentBalance"("collegeId", "studentId");

-- AddForeignKey
ALTER TABLE "howfar"."FeeInvoice"
ADD CONSTRAINT "FeeInvoice_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "howfar"."Student"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "howfar"."PaymentAttempt"
ADD CONSTRAINT "PaymentAttempt_invoiceId_fkey"
FOREIGN KEY ("invoiceId") REFERENCES "howfar"."FeeInvoice"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "howfar"."PaymentAttempt"
ADD CONSTRAINT "PaymentAttempt_channelId_fkey"
FOREIGN KEY ("channelId") REFERENCES "howfar"."PaymentChannel"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "howfar"."PaymentEvidence"
ADD CONSTRAINT "PaymentEvidence_attemptId_fkey"
FOREIGN KEY ("attemptId") REFERENCES "howfar"."PaymentAttempt"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "howfar"."PaymentTransaction"
ADD CONSTRAINT "PaymentTransaction_attemptId_fkey"
FOREIGN KEY ("attemptId") REFERENCES "howfar"."PaymentAttempt"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "howfar"."StudentBalance"
ADD CONSTRAINT "StudentBalance_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "howfar"."Student"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
