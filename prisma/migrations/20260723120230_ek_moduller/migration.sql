-- CreateTable
CREATE TABLE "MaintenanceOrder" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no" TEXT NOT NULL,
    "machineId" INTEGER NOT NULL,
    "tip" TEXT NOT NULL,
    "aciklama" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "planlananTarih" DATETIME NOT NULL,
    "tamamlanmaTarihi" DATETIME,
    "sorumluId" INTEGER NOT NULL,
    "maliyet" REAL,
    CONSTRAINT "MaintenanceOrder_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceOrder_sorumluId_fkey" FOREIGN KEY ("sorumluId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Mold" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "hat" TEXT NOT NULL,
    "baskiSayisi" INTEGER NOT NULL,
    "omurLimiti" INTEGER NOT NULL,
    "lokasyon" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "sonRevizyonTarihi" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Audit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ad" TEXT NOT NULL,
    "tip" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL,
    "durum" TEXT NOT NULL,
    "skor" INTEGER
);

-- CreateTable
CREATE TABLE "AuditFinding" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "auditId" INTEGER NOT NULL,
    "madde" TEXT NOT NULL,
    "aciklama" TEXT NOT NULL,
    "onem" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "sorumluId" INTEGER NOT NULL,
    "terminTarihi" DATETIME NOT NULL,
    CONSTRAINT "AuditFinding_auditId_fkey" FOREIGN KEY ("auditId") REFERENCES "Audit" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditFinding_sorumluId_fkey" FOREIGN KEY ("sorumluId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Training" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ad" TEXT NOT NULL,
    "tip" TEXT NOT NULL,
    "gecerlilikAy" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "TrainingRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "trainingId" INTEGER NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "gecerlilikTarihi" DATETIME NOT NULL,
    CONSTRAINT "TrainingRecord_trainingId_fkey" FOREIGN KEY ("trainingId") REFERENCES "Training" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TrainingRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Rfq" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no" TEXT NOT NULL,
    "malzeme" TEXT NOT NULL,
    "miktar" REAL NOT NULL,
    "birim" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "terminTarihi" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "RfqQuote" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "rfqId" INTEGER NOT NULL,
    "tedarikci" TEXT NOT NULL,
    "fiyat" REAL NOT NULL,
    "paraBirimi" TEXT NOT NULL,
    "teslimSuresiGun" INTEGER NOT NULL,
    "secildi" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "RfqQuote_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "Rfq" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Sample" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no" TEXT NOT NULL,
    "customerId" INTEGER NOT NULL,
    "urunAd" TEXT NOT NULL,
    "durum" TEXT NOT NULL,
    "talepTarihi" DATETIME NOT NULL,
    "gonderimTarihi" DATETIME,
    "not" TEXT,
    CONSTRAINT "Sample_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceOrder_no_key" ON "MaintenanceOrder"("no");

-- CreateIndex
CREATE UNIQUE INDEX "Mold_kod_key" ON "Mold"("kod");

-- CreateIndex
CREATE UNIQUE INDEX "Rfq_no_key" ON "Rfq"("no");

-- CreateIndex
CREATE UNIQUE INDEX "Sample_no_key" ON "Sample"("no");
