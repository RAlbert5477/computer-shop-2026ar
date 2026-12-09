// Rozszerzenie Lab 09 "Historia użytkownika" — demonstracja na PRAWDZIWYCH
// kontach zalogowanych przez GitHub, bez fabrykowania kont/sesji/tokenów
// (czego lab wprost zabrania: "Konta OAuth i sesje tworzy biblioteka; nie
// preparuj ich przez kopiowanie tokenów do seeda").
//
// Ten skrypt NIE tworzy użytkowników — tylko PRZYPISUJE istniejące,
// deterministyczne zamówienia demonstracyjne (utworzone przez
// `npm run db:seed:ext`, patrz prisma/seedExtensions.ts) do dwóch
// PRAWDZIWYCH kont, które muszą już istnieć w bazie (czyli: zaloguj się
// nimi raz przez GitHub, zanim uruchomisz ten skrypt).
//
// Użycie:
//   npm run link-orders -- twoj-adres@example.com kolega@example.com
//
// Po uruchomieniu: zaloguj się jako pierwszy adres i spróbuj wejść pod
// /order-history/<id> zamówienia przypisanego drugiemu — powinno dać 404.
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const ORDERS_FOR_A = ["ORD-2026-0001", "ORD-2026-0002"];
const ORDERS_FOR_B = ["ORD-2026-0003", "ORD-2026-0004"];

function parseArgs(): { emailA: string; emailB: string } {
  const [emailA, emailB] = process.argv.slice(2);
  if (!emailA || !emailB) {
    throw new Error(
      "Użycie: npm run link-orders -- <email-konta-A> <email-konta-B>\n" +
        "Oba konta muszą już istnieć w bazie — zaloguj się nimi raz przez GitHub przed uruchomieniem.",
    );
  }
  return { emailA, emailB };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }
  const { emailA, emailB } = parseArgs();

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const userA = await prisma.user.findUnique({ where: { email: emailA } });
    const userB = await prisma.user.findUnique({ where: { email: emailB } });

    if (!userA) {
      throw new Error(`Nie znaleziono użytkownika o e-mailu ${emailA} — zaloguj się nim najpierw przez GitHub.`);
    }
    if (!userB) {
      throw new Error(`Nie znaleziono użytkownika o e-mailu ${emailB} — zaloguj się nim najpierw przez GitHub.`);
    }
    if (userA.id === userB.id) {
      throw new Error("Oba adresy e-mail wskazują na to samo konto — potrzebne są dwa RÓŻNE konta.");
    }

    const resultA = await prisma.order.updateMany({
      where: { number: { in: ORDERS_FOR_A } },
      data: { userId: userA.id },
    });
    const resultB = await prisma.order.updateMany({
      where: { number: { in: ORDERS_FOR_B } },
      data: { userId: userB.id },
    });

    if (resultA.count === 0 || resultB.count === 0) {
      console.warn(
        "Uwaga: nie znaleziono zamówień demonstracyjnych — uruchom najpierw `npm run db:seed:ext`.",
      );
    }

    console.log(`Przypisano ${ORDERS_FOR_A.join(", ")} (${resultA.count}) do ${emailA} (id=${userA.id}).`);
    console.log(`Przypisano ${ORDERS_FOR_B.join(", ")} (${resultB.count}) do ${emailB} (id=${userB.id}).`);
    console.log(
      `\nTeraz zaloguj się jako ${emailA} i spróbuj wejść na zamówienie należące do ${emailB} ` +
        "(np. /order-history/<id> znalezione w Prisma Studio) — powinno zwrócić 404.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd skryptu link-demo-orders-to-user:", error);
  process.exitCode = 1;
});
