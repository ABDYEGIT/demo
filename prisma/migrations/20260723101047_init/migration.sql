-- CreateTable
CREATE TABLE "Customer" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ad" TEXT NOT NULL,
    "ulke" TEXT NOT NULL,
    "iletisimKisi" TEXT NOT NULL,
    "eposta" TEXT NOT NULL,
    "dil" TEXT NOT NULL DEFAULT 'tr'
);

-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "birim" TEXT NOT NULL,
    "kategori" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Order" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no" TEXT NOT NULL,
    "customerId" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "terminTarihi" DATETIME NOT NULL,
    "durum" TEXT NOT NULL,
    "tutar" REAL NOT NULL,
    "paraBirimi" TEXT NOT NULL,
    CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OrderLine" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orderId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "miktar" REAL NOT NULL,
    "birimFiyat" REAL NOT NULL,
    CONSTRAINT "OrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderLine_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Machine" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "hat" TEXT NOT NULL,
    "tip" TEXT NOT NULL,
    "devreyeAlmaYili" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ad" TEXT NOT NULL,
    "sicilNo" TEXT NOT NULL,
    "bolum" TEXT NOT NULL,
    "vardiya" TEXT NOT NULL,
    "pozisyon" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Document" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ad" TEXT NOT NULL,
    "tip" TEXT NOT NULL,
    "gecerlilikTarihi" DATETIME NOT NULL,
    "sorumluId" INTEGER NOT NULL,
    CONSTRAINT "Document_sorumluId_fkey" FOREIGN KEY ("sorumluId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DowntimeReason" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "kategori" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "DowntimeEvent" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "machineId" INTEGER NOT NULL,
    "reasonId" INTEGER NOT NULL,
    "baslangic" DATETIME NOT NULL,
    "bitis" DATETIME,
    "vardiya" TEXT NOT NULL,
    "kaydedenId" INTEGER NOT NULL,
    "not" TEXT,
    CONSTRAINT "DowntimeEvent_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DowntimeEvent_reasonId_fkey" FOREIGN KEY ("reasonId") REFERENCES "DowntimeReason" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DowntimeEvent_kaydedenId_fkey" FOREIGN KEY ("kaydedenId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductionRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "machineId" INTEGER NOT NULL,
    "tarih" DATETIME NOT NULL,
    "vardiya" TEXT NOT NULL,
    "planlananAdet" INTEGER NOT NULL,
    "uretilenAdet" INTEGER NOT NULL,
    "hataliAdet" INTEGER NOT NULL,
    CONSTRAINT "ProductionRecord_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_kod_key" ON "Product"("kod");

-- CreateIndex
CREATE UNIQUE INDEX "Order_no_key" ON "Order"("no");

-- CreateIndex
CREATE UNIQUE INDEX "Machine_kod_key" ON "Machine"("kod");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_sicilNo_key" ON "Employee"("sicilNo");

-- CreateIndex
CREATE UNIQUE INDEX "DowntimeReason_kod_key" ON "DowntimeReason"("kod");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionRecord_machineId_tarih_vardiya_key" ON "ProductionRecord"("machineId", "tarih", "vardiya");
