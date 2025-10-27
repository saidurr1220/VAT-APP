
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";

async function add(formData: FormData){
  "use server";
  await prisma.orgEstablishment.create({
    data:{
      orgId: ORG,
      name: String(formData.get("name")||""),
      bin: String(formData.get("bin")||""),
      kind: String(formData.get("kind")||"TRADING") as any,
      isDefault: Boolean(formData.get("isDefault"))
    }
  });
  revalidatePath("/establishments");
}

export default async function Page(){
  const rows = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG }, orderBy:{ createdAt:"desc" } });
  return (
    <div className="grid grid-cols-2 gap-4">
      <form action={add} className="space-y-2 rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300">Add Establishment (BIN)</h2>
        <input name="name" placeholder="Name" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <input name="bin" placeholder="BIN" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <div className="grid grid-cols-2 gap-2">
          <select name="kind" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"><option>TRADING</option><option>SERVICE</option></select>
          <label className="text-sm"><input type="checkbox" name="isDefault" className="mr-2"/>Default</label>
        </div>
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save</button>
      </form>
      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">All Establishments</h2>
        <table className="w-full text-sm"><thead><tr className="text-left"><th>Name</th><th>BIN</th><th>Type</th><th>Default</th></tr></thead>
          <tbody>
            {rows.map(r => (<tr key={r.id} className="border-b border-slate-800"><td>{r.name}</td><td>{r.bin}</td><td>{r.kind}</td><td>{r.isDefault?'Yes':''}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
