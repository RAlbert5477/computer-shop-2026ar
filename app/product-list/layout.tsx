import Link from "next/link";
import type { ReactNode } from "react";

export default function ProductListLayout({
  children,
  recommended,
}: {
  children: ReactNode;
  recommended: ReactNode;
}) {
  return (
    <div>
      <Link href="/" className="mb-4 inline-block text-sm text-blue-700 underline">
        ← Powrót do strony głównej
      </Link>
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="min-w-0 flex-1">{children}</div>
        <aside className="w-full shrink-0 lg:w-64">{recommended}</aside>
      </div>
    </div>
  );
}
