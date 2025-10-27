
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";
async function add(formData: FormData){
  "use server";
  const establishmentId = String(formData.get("establishmentId")||"");
  await prisma.challan.create({ data: {
    orgId: ORG, establishmentId,
    date: new Date(String(formData.get("date")||"")),
    psid: String(formData.get("psid")||""),
    amount: Number(formData.get("amount")||0),
    bank: (formData.get("bank")||"") as string || null,
    note: (formData.get("note")||"") as string || null
  }});
  revalidatePath("/challans");
}
export default async function Page(){
  const ests = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG } });
  const ch = await prisma.challan.findMany({ where:{ orgId: ORG }, include:{ est:true }, orderBy:{ date:"desc" } });
  const sum = ch.reduce((a,c)=> a + Number(c.amount), 0);
  return (
    <div className="grid grid-cols-2 gap-4">
      <form action={add} className="space-y-2 rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300">Add Treasury Challan</h2>
        <div className="grid grid-cols-2 gap-2">
          <input name="date" type="date" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <select name="establishmentId" className="bg-slate-900 border border-slate-800 rounded px-2 py-1" required>{ests.map(e => <option key={e.id} value={e.id}>{e.name} ({e.bin})</option>)}</select>
        </div>
        <input name="psid" placeholder="PSID" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <input name="amount" type="number" placeholder="Amount" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <div className="grid grid-cols-2 gap-2">
          <input name="bank" placeholder="Bank" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <input name="note" placeholder="Note" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        </div>
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save</button>
      </form>
      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">Challans (Total ৳ {sum.toFixed(2)})</h2>
        <table className="w-full text-sm"><thead><tr className="text-left"><th>Date</th><th>Est.</th><th>PSID</th><th className="text-right">Amount</th><th>Bank</th><th>Note</th></tr></thead>
          <tbody>{ch.map(x => (<tr key={x.id} className="border-b border-slate-800"><td>{x.date.toISOString().slice(0,10)}</td><td>{x.est.name}</td><td>{x.psid}</td><td className="text-right">{Number(x.amount).toFixed(2)}</td><td>{x.bank||""}</td><td>{x.note||""}</td></tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
