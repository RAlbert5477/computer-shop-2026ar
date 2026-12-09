import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Odczytuje i weryfikuje sesję BIEŻĄCEGO żądania na serwerze (nagłówki, w tym
 * cookie, pochodzą z aktualnego requestu — funkcja wywoływana jest podczas
 * obsługi żądania, nigdy przy inicjalizacji modułu). To jedyne miejsce w
 * aplikacji, które ustala tożsamość właściciela danych: `session.user.id`.
 * Sam fakt istnienia cookie po stronie klienta NIC nie potwierdza — dopiero
 * ten odczyt (który sprawdza stan w bazie, bo cookieCache jest wyłączony)
 * jest wiarygodny.
 */
export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}
