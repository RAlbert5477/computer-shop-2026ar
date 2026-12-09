-- Rozszerzenie "Indeksy i zapytania": zamiana prostego indeksu na categoryId
-- na indeks złożony (categoryId, amount), uzasadniona wynikiem EXPLAIN
-- (ANALYZE, BUFFERS) na większym zestawie testowym — patrz README, sekcja
-- "Indeksy i zapytania (EXPLAIN)" i scripts/explain-catalog-query.ts.
--
-- Indeks złożony nadal wspiera zapytania filtrujące TYLKO po categoryId
-- (lewy prefiks indeksu), więc nie tracimy nic względem poprzedniego stanu,
-- a zyskujemy wsparcie dla najczęstszego zapytania katalogu: kategoria +
-- dostępność (amount > 0 / amount = 0) razem.

-- DropIndex
DROP INDEX "Product_categoryId_idx";

-- CreateIndex
CREATE INDEX "Product_categoryId_amount_idx" ON "Product"("categoryId", "amount");
