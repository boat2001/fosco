-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "adboard";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "godview";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "howfar";

-- CreateTable
CREATE TABLE "adboard"."College" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "code" TEXT NOT NULL,
    "logoUrl" TEXT,
    "primaryColor" TEXT,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "address" TEXT,
    "timezone" TEXT,
    "city" TEXT,
    "country" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "settings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "College_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Admin" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userType" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "title" TEXT,
    "phone" TEXT,
    "department" TEXT,
    "bio" TEXT,
    "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "activeRole" TEXT,
    "mainRole" TEXT,
    "isLecturer" BOOLEAN NOT NULL DEFAULT false,
    "staffId" TEXT,
    "staffType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedAt" TIMESTAMP(3),
    "settings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Role" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "modules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."AuditLog" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."ApprovalRequest" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "requestedBy" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "date" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApprovalRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."ReconciliationEntry" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "date" TEXT,
    "source" TEXT NOT NULL DEFAULT 'Bank',
    "statementTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "systemTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "variance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReconciliationEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."ITRequest" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "status" TEXT NOT NULL DEFAULT 'Open',
    "owner" TEXT NOT NULL DEFAULT 'IT Desk',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ITRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."ITDeployment" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'Staging',
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ITDeployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."SystemAccess" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT,
    "role" TEXT,
    "access" TEXT NOT NULL DEFAULT 'Viewer',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."SystemIntegration" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Online',
    "owner" TEXT NOT NULL DEFAULT 'IT Office',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemIntegration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."SystemBackup" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "frequency" TEXT NOT NULL DEFAULT 'Weekly',
    "nextRun" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemBackup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."CommitteeReport" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "report" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "fileUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommitteeReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."AdmissionIntake" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "programme" TEXT NOT NULL,
    "applicants" INTEGER NOT NULL DEFAULT 0,
    "accepted" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionIntake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."Student" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userType" TEXT NOT NULL DEFAULT 'student',
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "title" TEXT,
    "phone" TEXT,
    "gender" TEXT,
    "department" TEXT,
    "program" TEXT,
    "programme" TEXT,
    "level" TEXT,
    "indexNo" TEXT,
    "applicationNumber" TEXT,
    "hall" TEXT,
    "cohortYear" TEXT,
    "admissionStatus" TEXT NOT NULL DEFAULT 'admitted',
    "year" TEXT,
    "bio" TEXT,
    "studentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "deletedAt" TIMESTAMP(3),
    "settings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."Announcement" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "audience" JSONB,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "views" INTEGER NOT NULL DEFAULT 0,
    "reads" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "scheduleAt" TIMESTAMP(3),
    "attachmentsCount" INTEGER NOT NULL DEFAULT 0,
    "lastEditedAt" TIMESTAMP(3),
    "edits" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."AdmissionApplication" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "applicationNumber" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "middleName" TEXT,
    "programmeCategory" TEXT,
    "programme" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "gender" TEXT,
    "residence" TEXT,
    "digitalAddress" TEXT,
    "parentName" TEXT,
    "parentPhone" TEXT,
    "paymentMethod" TEXT,
    "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
    "paymentReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "documents" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."AcademicSchedule" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "studentId" TEXT,
    "kind" TEXT NOT NULL,
    "subject" TEXT,
    "courseCode" TEXT,
    "courseTitle" TEXT,
    "timeRange" TEXT,
    "duration" TEXT,
    "location" TEXT,
    "instructor" TEXT,
    "day" TEXT,
    "status" TEXT NOT NULL DEFAULT 'upcoming',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "type" TEXT NOT NULL DEFAULT 'self-study',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."ChatThread" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT,
    "type" TEXT NOT NULL DEFAULT 'direct',
    "participants" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastMessage" JSONB,
    "unreadCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."ChatMessage" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."FeeAccount" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Paying',
    "dueDate" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "breakdown" JSONB,
    "paymentHistory" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."FeeItem" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Core',
    "appliesTo" TEXT NOT NULL DEFAULT 'All levels',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."LibraryResource" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "materials" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."LibraryStats" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "studentId" TEXT,
    "borrowedBooks" INTEGER NOT NULL DEFAULT 0,
    "dueBooks" INTEGER NOT NULL DEFAULT 0,
    "readingHours" INTEGER NOT NULL DEFAULT 0,
    "onlineAccess" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryStats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."Notification" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "message" TEXT,
    "type" TEXT NOT NULL DEFAULT 'general',
    "read" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."Payment" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "channel" TEXT,
    "metadata" JSONB,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "howfar"."Ticket" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Complaint',
    "status" TEXT NOT NULL DEFAULT 'open',
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "assignedTo" TEXT NOT NULL DEFAULT 'Admin Desk',
    "sender" TEXT,
    "message" TEXT,
    "responses" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "godview"."AnalyticsEvent" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "userId" TEXT,
    "userType" TEXT,
    "userRole" TEXT,
    "module" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entityId" TEXT,
    "status" TEXT,
    "source" TEXT,
    "ip" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "College_code_key" ON "adboard"."College"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Admin_collegeId_email_key" ON "adboard"."Admin"("collegeId", "email");

-- CreateIndex
CREATE INDEX "Admin_collegeId_idx" ON "adboard"."Admin"("collegeId");

-- CreateIndex
CREATE INDEX "Role_collegeId_idx" ON "adboard"."Role"("collegeId");

-- CreateIndex
CREATE INDEX "AuditLog_collegeId_idx" ON "adboard"."AuditLog"("collegeId");

-- CreateIndex
CREATE INDEX "ApprovalRequest_collegeId_idx" ON "adboard"."ApprovalRequest"("collegeId");

-- CreateIndex
CREATE INDEX "ReconciliationEntry_collegeId_idx" ON "adboard"."ReconciliationEntry"("collegeId");

-- CreateIndex
CREATE INDEX "ITRequest_collegeId_idx" ON "adboard"."ITRequest"("collegeId");

-- CreateIndex
CREATE INDEX "ITDeployment_collegeId_idx" ON "adboard"."ITDeployment"("collegeId");

-- CreateIndex
CREATE INDEX "SystemAccess_collegeId_idx" ON "adboard"."SystemAccess"("collegeId");

-- CreateIndex
CREATE INDEX "SystemIntegration_collegeId_idx" ON "adboard"."SystemIntegration"("collegeId");

-- CreateIndex
CREATE INDEX "SystemBackup_collegeId_idx" ON "adboard"."SystemBackup"("collegeId");

-- CreateIndex
CREATE INDEX "CommitteeReport_collegeId_idx" ON "adboard"."CommitteeReport"("collegeId");

-- CreateIndex
CREATE INDEX "AdmissionIntake_collegeId_idx" ON "adboard"."AdmissionIntake"("collegeId");

-- CreateIndex
CREATE UNIQUE INDEX "Student_collegeId_email_key" ON "howfar"."Student"("collegeId", "email");
-- CreateIndex
CREATE UNIQUE INDEX "Student_collegeId_indexNo_key" ON "howfar"."Student"("collegeId", "indexNo");
-- CreateIndex
CREATE UNIQUE INDEX "Student_collegeId_applicationNumber_key" ON "howfar"."Student"("collegeId", "applicationNumber");

-- CreateIndex
CREATE INDEX "Student_collegeId_idx" ON "howfar"."Student"("collegeId");

-- CreateIndex
CREATE INDEX "Announcement_collegeId_idx" ON "howfar"."Announcement"("collegeId");

-- CreateIndex
CREATE INDEX "AdmissionApplication_collegeId_idx" ON "howfar"."AdmissionApplication"("collegeId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionApplication_collegeId_applicationNumber_key" ON "howfar"."AdmissionApplication"("collegeId", "applicationNumber");

-- CreateIndex
CREATE INDEX "AcademicSchedule_collegeId_idx" ON "howfar"."AcademicSchedule"("collegeId");

-- CreateIndex
CREATE INDEX "AcademicSchedule_studentId_idx" ON "howfar"."AcademicSchedule"("studentId");

-- CreateIndex
CREATE INDEX "ChatThread_collegeId_idx" ON "howfar"."ChatThread"("collegeId");

-- CreateIndex
CREATE INDEX "ChatMessage_collegeId_idx" ON "howfar"."ChatMessage"("collegeId");

-- CreateIndex
CREATE INDEX "ChatMessage_threadId_idx" ON "howfar"."ChatMessage"("threadId");

-- CreateIndex
CREATE INDEX "FeeAccount_collegeId_idx" ON "howfar"."FeeAccount"("collegeId");

-- CreateIndex
CREATE INDEX "FeeAccount_studentId_idx" ON "howfar"."FeeAccount"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "FeeAccount_collegeId_studentId_key" ON "howfar"."FeeAccount"("collegeId", "studentId");

-- CreateIndex
CREATE INDEX "FeeItem_collegeId_idx" ON "howfar"."FeeItem"("collegeId");

-- CreateIndex
CREATE INDEX "LibraryResource_collegeId_idx" ON "howfar"."LibraryResource"("collegeId");

-- CreateIndex
CREATE INDEX "LibraryStats_collegeId_idx" ON "howfar"."LibraryStats"("collegeId");

-- CreateIndex
CREATE INDEX "LibraryStats_studentId_idx" ON "howfar"."LibraryStats"("studentId");

-- CreateIndex
CREATE INDEX "Notification_collegeId_idx" ON "howfar"."Notification"("collegeId");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "howfar"."Notification"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_reference_key" ON "howfar"."Payment"("reference");

-- CreateIndex
CREATE INDEX "Payment_collegeId_idx" ON "howfar"."Payment"("collegeId");

-- CreateIndex
CREATE INDEX "Payment_studentId_idx" ON "howfar"."Payment"("studentId");

-- CreateIndex
CREATE INDEX "Ticket_collegeId_idx" ON "howfar"."Ticket"("collegeId");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_collegeId_idx" ON "godview"."AnalyticsEvent"("collegeId");
