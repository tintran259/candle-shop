-- Mùi hương trên web (BO › Sản phẩm › Mùi hương)
CREATE TABLE "Scent" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "family" TEXT NOT NULL,
    "tagline" TEXT,
    "description" TEXT NOT NULL DEFAULT '',
    "topNotes" TEXT,
    "heartNotes" TEXT,
    "baseNotes" TEXT,
    "moods" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "image" TEXT,
    "materialIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Scent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Scent_slug_key" ON "Scent"("slug");
