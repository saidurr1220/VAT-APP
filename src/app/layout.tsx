
import "./globals.css";
import Link from "next/link";

export const metadata = { title: "VAT App Pro v2", description: "VAT invoicing & registers" };

export default function RootLayout({ children }: { children: React.ReactNode }){
  return (
    <html lang="bn"><body className="bg-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto p-4">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">VAT App Pro v2</h1>
          <nav className="flex gap-3 text-sm">
            <Link href="/">Dashboard</Link>
            <Link href="/establishments">Establishments</Link>
            <Link href="/customers">Customers</Link>
            <Link href="/items">Items</Link>
            <Link href="/imports">BoE/Imports</Link>
            <Link href="/invoices">Invoices</Link>
            <Link href="/challans">Challans</Link>
            <Link href="/reports/9-1">9.1</Link>
            <Link href="/reports/63">6.3</Link>
          </nav>
        </header>
        <main className="mt-4">{children}</main>
      </div>
    </body></html>
  );
}
