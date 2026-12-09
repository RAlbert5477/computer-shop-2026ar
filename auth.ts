// Pomocniczy plik WYŁĄCZNIE dla CLI Better Auth, uruchamianego poza Next.js:
//   npx --no-install auth generate --config ./auth.ts --adapter prisma --output auth.prisma
//
// Celowo NIE importuje lib/db.ts (ten ma "import \"server-only\"", co nie ma
// sensu/nie działa poza żądaniem Next.js) ani lib/auth.ts wprost — tworzy
// WŁASNEGO, jednorazowego klienta Prisma tylko do odczytania przez generator
// konfiguracji modeli/providerów. Generator nie łączy się faktycznie z bazą.
//
// NIE importować tego pliku z aplikacji Next.js — runtime używa lib/auth.ts.
import "dotenv/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { PrismaClient } from "./lib/generated/prisma/client.js";
import { requireEnv } from "./lib/auth-env.js";

const prisma = new PrismaClient();

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  baseURL: requireEnv("BETTER_AUTH_URL"),
  socialProviders: {
    github: {
      clientId: requireEnv("GITHUB_CLIENT_ID"),
      clientSecret: requireEnv("GITHUB_CLIENT_SECRET"),
      scope: ["user:email"],
    },
  },
  session: {
    cookieCache: { enabled: false },
  },
});
