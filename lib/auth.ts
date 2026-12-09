import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { requireEnv } from "@/lib/auth-env";

// Instancja runtime używana przez aplikację Next.js. Współdzieli JEDNEGO
// klienta Prisma z resztą aplikacji (lib/db.ts) — żadnego drugiego klienta
// ani osobnego połączenia do bazy dla logowania.
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  baseURL: requireEnv("BETTER_AUTH_URL"),
  socialProviders: {
    github: {
      clientId: requireEnv("GITHUB_CLIENT_ID"),
      clientSecret: requireEnv("GITHUB_CLIENT_SECRET"),
      // OAuth App (nie GitHub App) + zakres user:email — wymagane do
      // odczytu adresu e-mail logującego się użytkownika.
      scope: ["user:email"],
    },
  },
  session: {
    // Wyłączone celowo: test unieważnienia sesji (wylogowanie / sesje na
    // wielu urządzeniach) ma sprawdzać AKTUALNY stan w bazie przy każdym
    // żądaniu, a nie podpisany cookie cache, który mógłby jeszcze chwilę
    // "ważnie" wyglądać mimo unieważnienia rekordu Session w Postgresie.
    cookieCache: { enabled: false },
  },
  // Domyślne ochrony biblioteki (CSRF/state/origin, bezpieczne cookies)
  // pozostają włączone — nigdzie nie ustawiamy disableCSRFCheck ani
  // disableOriginCheck na true.
});
