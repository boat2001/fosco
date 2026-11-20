-- CreateTable
CREATE TABLE "adboard"."TimetableSlot" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "courseTitle" TEXT NOT NULL,
    "lecturer" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."ExamSchedule" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "courseTitle" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "examDate" DATE NOT NULL,
    "startTime" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "venue" TEXT NOT NULL,
    "invigilator" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."CourseAllocation" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "department" TEXT,
    "courseCode" TEXT NOT NULL,
    "courseTitle" TEXT NOT NULL,
    "lecturer" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "creditHours" INTEGER NOT NULL,
    "academicYear" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Proposed',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."QualityReview" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "reviewer" TEXT NOT NULL,
    "scheduledFor" DATE NOT NULL,
    "rating" TEXT,
    "findings" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QualityReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."StsPlacement" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "indexNo" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "school" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "mentor" TEXT,
    "supervisor" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StsPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."StsAssessment" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "indexNo" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "assessor" TEXT NOT NULL,
    "visitDate" DATE NOT NULL,
    "lessonTopic" TEXT,
    "score" INTEGER NOT NULL,
    "remarks" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StsAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."WelfareCase" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "indexNo" TEXT,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "summary" TEXT NOT NULL,
    "assignedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WelfareCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."StudentSubmission" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "submittedBy" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "receivedOn" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "response" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Received',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."CounsellingSession" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "indexNo" TEXT,
    "concern" TEXT NOT NULL,
    "sessionDate" DATE NOT NULL,
    "followUpDate" DATE,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CounsellingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."GuidanceProgramme" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "facilitator" TEXT NOT NULL,
    "programmeDate" DATE NOT NULL,
    "venue" TEXT NOT NULL,
    "attendance" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuidanceProgramme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."HallAllocation" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "hall" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "bed" TEXT,
    "indexNo" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Allocated',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HallAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."HallIncident" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "hall" TEXT NOT NULL,
    "room" TEXT,
    "reportedBy" TEXT NOT NULL,
    "occurredOn" DATE NOT NULL,
    "severity" TEXT NOT NULL,
    "details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HallIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."SrcActivity" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "lead" TEXT NOT NULL,
    "activityDate" DATE NOT NULL,
    "budget" DECIMAL(12,2),
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SrcActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."SrcDeskItem" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "raisedBy" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "escalatedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SrcDeskItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."PurchaseRequisition" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitCost" DECIMAL(12,2) NOT NULL,
    "supplier" TEXT,
    "neededBy" DATE,
    "status" TEXT NOT NULL DEFAULT 'Requested',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseRequisition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Supplier" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."StockItem" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "reorderLevel" INTEGER NOT NULL,
    "location" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."StockMovement" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "stockItemId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "party" TEXT NOT NULL,
    "reference" TEXT,
    "movedOn" DATE NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."WorkOrder" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "reportedBy" TEXT NOT NULL,
    "assignedTo" TEXT,
    "dueDate" DATE,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."MaintenanceSchedule" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "nextDue" DATE NOT NULL,
    "lastDone" DATE,
    "assignedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaintenanceSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."EstateProperty" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "occupancy" TEXT,
    "status" TEXT NOT NULL DEFAULT 'In use',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EstateProperty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."EstateProject" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "contractor" TEXT,
    "budget" DECIMAL(12,2) NOT NULL,
    "startDate" DATE,
    "dueDate" DATE,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EstateProject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Vehicle" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "registration" TEXT NOT NULL,
    "makeModel" TEXT NOT NULL,
    "seats" INTEGER NOT NULL,
    "driver" TEXT,
    "nextServiceDue" DATE,
    "status" TEXT NOT NULL DEFAULT 'Available',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."TransportTrip" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "driver" TEXT,
    "departsOn" DATE NOT NULL,
    "returnsOn" DATE,
    "passengers" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'Requested',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportTrip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."LibraryItem" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "category" TEXT NOT NULL,
    "shelfMark" TEXT,
    "copies" INTEGER NOT NULL,
    "available" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Available',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."LibraryLoan" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "libraryItemId" TEXT NOT NULL,
    "borrowerName" TEXT NOT NULL,
    "borrowerId" TEXT NOT NULL,
    "issuedOn" DATE NOT NULL,
    "dueOn" DATE NOT NULL,
    "returnedOn" DATE,
    "status" TEXT NOT NULL DEFAULT 'On loan',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryLoan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Correspondence" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "party" TEXT NOT NULL,
    "dated" DATE NOT NULL,
    "assignedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Received',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Correspondence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."Meeting" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "meetingDate" DATE NOT NULL,
    "startTime" TEXT,
    "venue" TEXT NOT NULL,
    "agenda" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Meeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adboard"."AuditFinding" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "recommendation" TEXT,
    "owner" TEXT NOT NULL,
    "dueDate" DATE,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditFinding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimetableSlot_collegeId_idx" ON "adboard"."TimetableSlot"("collegeId");

-- CreateIndex
CREATE INDEX "ExamSchedule_collegeId_idx" ON "adboard"."ExamSchedule"("collegeId");

-- CreateIndex
CREATE INDEX "CourseAllocation_collegeId_idx" ON "adboard"."CourseAllocation"("collegeId");

-- CreateIndex
CREATE INDEX "QualityReview_collegeId_idx" ON "adboard"."QualityReview"("collegeId");

-- CreateIndex
CREATE INDEX "StsPlacement_collegeId_idx" ON "adboard"."StsPlacement"("collegeId");

-- CreateIndex
CREATE INDEX "StsAssessment_collegeId_idx" ON "adboard"."StsAssessment"("collegeId");

-- CreateIndex
CREATE INDEX "WelfareCase_collegeId_idx" ON "adboard"."WelfareCase"("collegeId");

-- CreateIndex
CREATE INDEX "StudentSubmission_collegeId_idx" ON "adboard"."StudentSubmission"("collegeId");

-- CreateIndex
CREATE INDEX "CounsellingSession_collegeId_idx" ON "adboard"."CounsellingSession"("collegeId");

-- CreateIndex
CREATE INDEX "GuidanceProgramme_collegeId_idx" ON "adboard"."GuidanceProgramme"("collegeId");

-- CreateIndex
CREATE INDEX "HallAllocation_collegeId_idx" ON "adboard"."HallAllocation"("collegeId");

-- CreateIndex
CREATE INDEX "HallIncident_collegeId_idx" ON "adboard"."HallIncident"("collegeId");

-- CreateIndex
CREATE INDEX "SrcActivity_collegeId_idx" ON "adboard"."SrcActivity"("collegeId");

-- CreateIndex
CREATE INDEX "SrcDeskItem_collegeId_idx" ON "adboard"."SrcDeskItem"("collegeId");

-- CreateIndex
CREATE INDEX "PurchaseRequisition_collegeId_idx" ON "adboard"."PurchaseRequisition"("collegeId");

-- CreateIndex
CREATE INDEX "Supplier_collegeId_idx" ON "adboard"."Supplier"("collegeId");

-- CreateIndex
CREATE INDEX "StockItem_collegeId_idx" ON "adboard"."StockItem"("collegeId");

-- CreateIndex
CREATE INDEX "StockMovement_collegeId_idx" ON "adboard"."StockMovement"("collegeId");

-- CreateIndex
CREATE INDEX "StockMovement_stockItemId_idx" ON "adboard"."StockMovement"("stockItemId");

-- CreateIndex
CREATE INDEX "WorkOrder_collegeId_idx" ON "adboard"."WorkOrder"("collegeId");

-- CreateIndex
CREATE INDEX "MaintenanceSchedule_collegeId_idx" ON "adboard"."MaintenanceSchedule"("collegeId");

-- CreateIndex
CREATE INDEX "EstateProperty_collegeId_idx" ON "adboard"."EstateProperty"("collegeId");

-- CreateIndex
CREATE INDEX "EstateProject_collegeId_idx" ON "adboard"."EstateProject"("collegeId");

-- CreateIndex
CREATE INDEX "Vehicle_collegeId_idx" ON "adboard"."Vehicle"("collegeId");

-- CreateIndex
CREATE INDEX "TransportTrip_collegeId_idx" ON "adboard"."TransportTrip"("collegeId");

-- CreateIndex
CREATE INDEX "TransportTrip_vehicleId_idx" ON "adboard"."TransportTrip"("vehicleId");

-- CreateIndex
CREATE INDEX "LibraryItem_collegeId_idx" ON "adboard"."LibraryItem"("collegeId");

-- CreateIndex
CREATE INDEX "LibraryLoan_collegeId_idx" ON "adboard"."LibraryLoan"("collegeId");

-- CreateIndex
CREATE INDEX "LibraryLoan_libraryItemId_idx" ON "adboard"."LibraryLoan"("libraryItemId");

-- CreateIndex
CREATE INDEX "Correspondence_collegeId_idx" ON "adboard"."Correspondence"("collegeId");

-- CreateIndex
CREATE INDEX "Meeting_collegeId_idx" ON "adboard"."Meeting"("collegeId");

-- CreateIndex
CREATE INDEX "AuditFinding_collegeId_idx" ON "adboard"."AuditFinding"("collegeId");

-- AddForeignKey
ALTER TABLE "adboard"."StockMovement" ADD CONSTRAINT "StockMovement_stockItemId_fkey" FOREIGN KEY ("stockItemId") REFERENCES "adboard"."StockItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adboard"."TransportTrip" ADD CONSTRAINT "TransportTrip_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "adboard"."Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adboard"."LibraryLoan" ADD CONSTRAINT "LibraryLoan_libraryItemId_fkey" FOREIGN KEY ("libraryItemId") REFERENCES "adboard"."LibraryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

