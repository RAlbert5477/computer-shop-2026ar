import "server-only";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Brak zmiennej środowiskowej DATABASE_URL.");
}

// Współdzielona instancja klienta w ramach procesu aplikacji — nie tworzymy
// nowego klienta ani nie wywołujemy $disconnect() przy każdym odczycie.
// globalThis chroni przed wielokrotną inicjalizacją przy przeładowaniach
// modułów w trybie deweloperskim (Fast Refresh).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
