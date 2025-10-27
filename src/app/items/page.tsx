
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";
async function add(formData: FormData){
  "use server";
  await prisma.item.create({ data: {
    orgId: ORG,
    hsCode: String(formData.get("hs")||""),
    name: String(formData.get("name")||""),
    uom: String(formData.get("uom")||"pair"),
    kind: String(formData.get("kind")||"GOODS") as any,
    openingQty: Number(formData.get("openingQty")||0),
    active: true,
    rates: { create: { basis: "2024_4.3", unitExVat: Number(formData.get("rate2024")||0), vatRate: 0.15, effectiveFrom: new Date("2024-02-06") } }
  }});
  revalidatePath("/items");
}
export default async function Page(){
  const items = await prisma.item.findMany({ where:{ orgId: ORG }, include:{ rates:{ orderBy:{ effectiveFrom:"desc"}, take:1 } }, orderBy:{ createdAt:"desc" } });
  return (
    <div className="grid grid-cols-2 gap-4">
      <form action={add} className="space-y-2 rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300">Add Item</h2>
        <input name="hs" placeholder="HS Code" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <input name="name" placeholder="Item name" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <div className="grid grid-cols-4 gap-2">
          <input name="uom" placeholder="pair/pcs" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <select name="kind" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"><option>GOODS</option><option>SERVICE</option></select>
          <input name="openingQty" type="number" placeholder="Opening Qty" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <input name="rate2024" type="number" placeholder="Unit ex-VAT (4.3)" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        </div>
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save</button>
      </form>
      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">Items</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>HS</th><th>Item</th><th>Kind</th><th>UoM</th><th className="text-right">Opening</th><th className="text-right">Rate (ex)</th></tr></thead>
          <tbody>
            {items.map(it => (
              <tr key={it.id} className="border-b border-slate-800">
                <td>{it.hsCode}</td><td>{it.name}</td><td>{it.kind}</td><td>{it.uom}</td>
                <td className="text-right">{it.openingQty}</td>
                <td className="text-right">{Number(it.rates[0]?.unitExVat ?? 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
