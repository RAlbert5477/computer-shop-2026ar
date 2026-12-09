// Kontrolowana, lokalna zmiana stanu magazynowego JEDNEGO istniejącego produktu —
// do ręcznej weryfikacji trwałości zapisu w bazie (Lab 08, rozdz. 7).
//
// Użycie:  npm run set-amount -- <id> <nowy-stan>
// Przykład: npm run set-amount -- 1 7
//
// Ten skrypt tworzy WŁASNEGO klienta Prisma i zamyka go w finally; nie
// importuje modułu chronionego przez "server-only".
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

function parseArgs(): { id: number; amount: number } {
  const [idRaw, amountRaw] = process.argv.slice(2);

  if (idRaw === undefined || amountRaw === undefined) {
    throw new Error("Użycie: npm run set-amount -- <id> <nowy-stan>");
  }

  const id = Number(idRaw);
  const amount = Number(amountRaw);

  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new Error(`Nieprawidłowe id produktu: ${idRaw}`);
  }
  // Celowo NIE odrzucamy tu wartości ujemnych — to ma zrobić ograniczenie
  // CHECK ("amount" >= 0) w bazie (patrz migracja SQL). Dzięki temu ten
  // skrypt można użyć do realnego sprawdzenia, że baza odrzuca ujemny stan
  // nawet przy pominięciu walidacji aplikacyjnej.
  if (!Number.isSafeInteger(amount)) {
    throw new Error(`Nowy stan magazynowy musi być liczbą całkowitą: ${amountRaw}`);
  }

  return { id, amount };
}

async function main() {
  const { id, amount } = parseArgs();

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new Error(`Produkt o id=${id} nie istnieje.`);
    }

    console.log(`Produkt ${id} (${existing.name}): stan przed zmianą = ${existing.amount}`);

    // updateMany + sprawdzenie count, by wymagać DOKŁADNIE jednego zmienionego
    // rekordu (zamiast update(), które rzuciłoby, gdyby rekord zniknął między
    // odczytem a zapisem — tu i tak sprawdzamy count jawnie). Dla wartości
    // ujemnej ten zapis ma rzucić błąd ograniczenia CHECK z bazy — to jest
    // oczekiwane i wyłapywane niżej w main().catch(...).
    const result = await prisma.product.updateMany({
      where: { id },
      data: { amount },
    });

    if (result.count !== 1) {
      throw new Error(`Oczekiwano dokładnie jednego zmienionego rekordu, zmieniono: ${result.count}`);
    }

    const updated = await prisma.product.findUniqueOrThrow({ where: { id } });
    console.log(`Produkt ${id} (${updated.name}): stan po zmianie = ${updated.amount}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd zmiany stanu magazynowego:", error);
  process.exitCode = 1;
});
