
import { prisma } from "@/lib/db";
const ORG="demo-org";
export default async function Page({ searchParams }:{ searchParams:{ est?: string } }){
  const est = searchParams.est || undefined;
  const ests = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG } });
  const where:any = { orgId: ORG }; if(est) where.establishmentId = est;
  const invs = await prisma.invoice.findMany({ where, include:{ lines:{ include:{ item:true } }, est:true, customer:true }, orderBy:{ date:"desc" } });
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <div className="text-sm text-slate-300">Establishment:</div>
        <a className={`px-2 py-1 rounded border ${!est?'bg-blue-500 text-slate-950 border-blue-500':'border-slate-700'}`} href="/reports/63">All</a>
        {ests.map(e => <a key={e.id} className={`px-2 py-1 rounded border ${est===e.id?'bg-blue-500 text-slate-950 border-blue-500':'border-slate-700'}`} href={`/reports/63?est=${e.id}`}>{e.name} ({e.bin})</a>)}
      </div>
      <h2 className="text-sm text-slate-300 mb-2">6.3 — Sales Register</h2>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>Date</th><th>Invoice</th><th>Est.</th><th>Customer</th><th>Item</th><th className="text-right">Qty</th><th className="text-right">Ex</th><th className="text-right">VAT</th></tr></thead>
          <tbody>
            {invs.flatMap(inv => inv.lines.map(ln => {
              const ex = Number(ln.unitExVat)*ln.qty; const vat = ex*Number(ln.vatRate);
              return (<tr key={ln.id} className="border-b border-slate-800">
                <td>{inv.date.toISOString().slice(0,10)}</td><td>{inv.invoiceNo}</td><td>{inv.est.name}</td><td>{inv.customer?.name||""}</td>
                <td>{ln.item.name}</td><td className="text-right">{ln.qty}</td><td className="text-right">{ex.toFixed(2)}</td><td className="text-right">{vat.toFixed(2)}</td>
              </tr>);
            }))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
