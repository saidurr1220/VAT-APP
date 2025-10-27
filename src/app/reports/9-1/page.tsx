
import { prisma } from "@/lib/db";
const ORG="demo-org";
export default async function Page({ searchParams }:{ searchParams:{ est?: string } }){
  const est = searchParams.est || undefined;
  const ests = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG } });
  const where:any = { orgId: ORG }; if(est) where.establishmentId = est;
  const input = await prisma.import.aggregate({ where, _sum:{ vat:true } });
  const invs = await prisma.invoice.findMany({ where, include:{ lines:true } });
  const output = invs.reduce((a,i)=> a + i.lines.reduce((s,l)=> s + Number(l.unitExVat)*l.qty*Number(l.vatRate),0), 0);
  const paid = await prisma.challan.aggregate({ where, _sum:{ amount:true } });
  const closing = Number(input._sum.vat ?? 0) - output - Number(paid._sum.amount ?? 0);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="text-sm text-slate-300">Establishment:</div>
        <a className={`px-2 py-1 rounded border ${!est?'bg-blue-500 text-slate-950 border-blue-500':'border-slate-700'}`} href="/reports/9-1">All</a>
        {ests.map(e => <a key={e.id} className={`px-2 py-1 rounded border ${est===e.id?'bg-blue-500 text-slate-950 border-blue-500':'border-slate-700'}`} href={`/reports/9-1?est=${e.id}`}>{e.name} ({e.bin})</a>)}
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Card title="Input VAT" value={Number(input._sum.vat ?? 0)} />
        <Card title="Output VAT" value={output} />
        <Card title="Paid (PSID)" value={Number(paid._sum.amount ?? 0)} />
        <Card title="Closing" value={closing} />
      </div>
    </div>
  );
}
function Card({title, value}:{title:string, value:number}){
  return <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/40"><div className="text-xs text-slate-400">{title}</div><div className="text-xl font-semibold">৳ {value.toFixed(2)}</div></div>;
}
