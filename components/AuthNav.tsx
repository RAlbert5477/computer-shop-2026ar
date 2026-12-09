"use client";

import { authClient } from "@/lib/auth-client";

// Znana, wewnętrzna ścieżka powrotu po logowaniu — NIGDY dowolny URL z
// formularza/query stringa (ochrona przed open redirect).
const POST_LOGIN_PATH = "/basket";

export default function AuthNav() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <span className="text-sm text-gray-400">…</span>;
  }

  if (!session) {
    return (
      <button
        type="button"
        onClick={() => authClient.signIn.social({ provider: "github", callbackURL: POST_LOGIN_PATH })}
        className="rounded border border-gray-300 px-3 py-1 text-sm"
      >
        Zaloguj przez GitHub
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span aria-label="Zalogowany użytkownik">{session.user.name}</span>
      <button
        type="button"
        onClick={() =>
          authClient.signOut({
            fetchOptions: {
              onSuccess: () => {
                window.location.href = "/";
              },
            },
          })
        }
        className="rounded border border-gray-300 px-3 py-1 text-sm"
      >
        Wyloguj
      </button>
    </div>
  );
}
