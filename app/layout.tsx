import type { Metadata } from "next";
import NavLink from "@/components/NavLink";
import VisitCounter from "@/components/VisitCounter";
import AuthNav from "@/components/AuthNav";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sklep komputerowy",
    template: "%s | Sklep komputerowy",
  },
  description: "Lab09 Rogoz Albert",
};

const NAV_LINKS = [
  { href: "/", label: "Strona główna" },
  { href: "/product-list", label: "Katalog produktów" },
  { href: "/basket", label: "Koszyk" },
  { href: "/order-history", label: "Historia zamówień" },
  { href: "/about", label: "O projekcie" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body>
        <header className="site-header">
          <nav aria-label="Nawigacja główna">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.href} href={link.href}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <AuthNav />
            <VisitCounter />
          </div>
        </header>
        <main className="site-main">{children}</main>
        <footer className="site-footer">
          Rogoz Albert @Copyright <br></br>
        </footer>
      </body>
    </html>
  );
}
