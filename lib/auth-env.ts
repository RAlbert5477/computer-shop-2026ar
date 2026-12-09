// Czytanie zmiennych środowiskowych uwierzytelniania z JAWNYM sprawdzeniem
// obecności — zamiast maskowania braku przez rzutowanie typu (`as string`),
// zgodnie z wymaganiem laboratorium. Brak "server-only": ten plik jest
// importowany zarówno przez runtime (lib/auth.ts), jak i przez pomocniczy
// plik CLI (auth.ts w katalogu głównym), który działa POZA Next.js.
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length === 0) {
    throw new Error(`Brak wymaganej zmiennej środowiskowej: ${name} (sprawdź .env).`);
  }
  return value;
}
