import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">404 — nie znaleziono strony</h1>
      <p className="mb-4 text-gray-700">
        Strona, której szukasz, nie istnieje lub została przeniesiona.
      </p>
      <Link href="/" className="text-blue-700 underline">
        Wróć na stronę główną
      </Link>
    </>
  );
}
