-- Thiệp lời chúc kèm QR (docs/pages/greetings.md)
CREATE TABLE "Greeting" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "editHash" TEXT,
    "template" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL DEFAULT 'draft',
    "source" TEXT NOT NULL DEFAULT 'web',
    "orderId" TEXT,
    "orderCode" TEXT,
    "views" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Greeting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Greeting_code_key" ON "Greeting"("code");
CREATE INDEX "Greeting_orderId_idx" ON "Greeting"("orderId");
