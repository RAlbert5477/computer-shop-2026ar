import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Sklep komputerowy</h1>
      <p className="mb-4 text-gray-700">
        Witaj w sklepie!
      </p>
      <p>
        Przejdź do{" "}
        <Link href="/product-list" className="text-blue-700 underline">
          katalogu produktów
        </Link>
        , aby zobaczyć pełną ofertę.
      </p>
    </>
  );
}
