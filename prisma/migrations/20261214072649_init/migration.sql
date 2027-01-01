-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "broker" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "isPropFirm" BOOLEAN NOT NULL DEFAULT false,
    "initialBalance" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Execution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "price" REAL NOT NULL,
    "commission" REAL NOT NULL DEFAULT 0,
    "executedAt" DATETIME NOT NULL,
    "externalId" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Execution_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RoundTrip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "entryTime" DATETIME NOT NULL,
    "exitTime" DATETIME,
    "entryPrice" REAL NOT NULL,
    "exitPrice" REAL,
    "quantity" REAL NOT NULL,
    "grossPnl" REAL,
    "netPnl" REAL,
    "rMultiple" REAL,
    "mae" REAL,
    "mfe" REAL,
    "strategy" TEXT,
    "notes" TEXT,
    CONSTRAINT "RoundTrip_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "mood" TEXT,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PropFirmAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "firmName" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'EVALUATION',
    "initialBalance" REAL NOT NULL,
    "profitTarget" REAL NOT NULL,
    "maxDrawdown" REAL NOT NULL,
    "dailyDrawdown" REAL,
    "drawdownType" TEXT NOT NULL DEFAULT 'STATIC',
    "evaluationCost" REAL,
    CONSTRAINT "PropFirmAccount_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Payout" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "propAccountId" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "paidAt" DATETIME NOT NULL,
    "profitSplit" REAL NOT NULL,
    CONSTRAINT "Payout_propAccountId_fkey" FOREIGN KEY ("propAccountId") REFERENCES "PropFirmAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Execution_accountId_symbol_executedAt_idx" ON "Execution"("accountId", "symbol", "executedAt");

-- CreateIndex
CREATE INDEX "Execution_executedAt_idx" ON "Execution"("executedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Execution_accountId_externalId_key" ON "Execution"("accountId", "externalId");

-- CreateIndex
CREATE INDEX "RoundTrip_accountId_symbol_exitTime_idx" ON "RoundTrip"("accountId", "symbol", "exitTime");

-- CreateIndex
CREATE INDEX "RoundTrip_exitTime_idx" ON "RoundTrip"("exitTime");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_date_key" ON "JournalEntry"("date");

-- CreateIndex
CREATE UNIQUE INDEX "PropFirmAccount_accountId_key" ON "PropFirmAccount"("accountId");
