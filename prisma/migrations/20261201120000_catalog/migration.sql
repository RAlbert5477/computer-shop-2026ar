-- CreateTable
CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "name" TEXT NOT NULL,
    "nameSortKey" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" TIMESTAMPTZ(3) NOT NULL,
    "image" TEXT NOT NULL,
    "categoryId" INTEGER NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_code_key" ON "Category"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Product_code_key" ON "Product"("code");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ręczne dodatki wymagane przez laboratorium (rozdz. 5) — Prisma 7 nie deklaruje
-- CHECK bezpośrednio w schema.prisma, więc ograniczenia trzymamy w historii migracji.

-- CreateCheckConstraint: dodatni identyfikator produktu
ALTER TABLE "Product"
    ADD CONSTRAINT "product_id_positive"
    CHECK ("id" > 0);

-- CreateCheckConstraint: nieujemna cena (w groszach)
ALTER TABLE "Product"
    ADD CONSTRAINT "product_price_nonnegative"
    CHECK ("price" >= 0);

-- CreateCheckConstraint: nieujemny stan magazynowy
ALTER TABLE "Product"
    ADD CONSTRAINT "product_amount_nonnegative"
    CHECK ("amount" >= 0);

-- Reguły porównywania tekstu dla klucza sortowania: porównanie bajtowe UTF-8,
-- zgodne z Buffer.compare używanym w Lab 06/07 (nie polegamy na domyślnym collation bazy).
ALTER TABLE "Product"
    ALTER COLUMN "nameSortKey" TYPE TEXT COLLATE "C";
