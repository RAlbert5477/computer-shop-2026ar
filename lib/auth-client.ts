"use client";
import { createAuthClient } from "better-auth/react";

// Brak jawnego baseURL: klient zakłada to samo pochodzenie co strona
// (wystarczające lokalnie i na Lab 10 pod jednym adresem wdrożenia). Brak
// też jakiejkolwiek zmiennej NEXT_PUBLIC_ — tu nie ma czego ujawniać
// (żadnych sekretów, tylko wywołania do /api/auth/*).
export const authClient = createAuthClient();
