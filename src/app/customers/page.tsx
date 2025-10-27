
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";
async function add(formData: FormData){
  "use server";
  const name = String(formData.get("name")||"").trim(); if(!name) return;
  await prisma.customer.create({ data: {
    orgId: ORG, name,
    bin: (formData.get("bin")||"") as string || null,
    address: (formData.get("address")||"") as string || null,
    phone: (formData.get("phone")||"") as string || null,
    email: (formData.get("email")||"") as string || null,
  }});
  revalidatePath("/customers");
}
export default async function Page(){
  const customers = await prisma.customer.findMany({ where:{ orgId: ORG }, orderBy:{ createdAt:"desc" } });
  return (
    <div className="grid grid-cols-2 gap-4">
      <form action={add} className="space-y-2 rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300">Add Customer</h2>
        <input name="name" placeholder="Customer name" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <input name="bin" placeholder="BIN (optional)" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <input name="address" placeholder="Address" className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        <div className="grid grid-cols-2 gap-2">
          <input name="phone" placeholder="Phone" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <input name="email" placeholder="Email" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
        </div>
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save</button>
      </form>
      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">Customers</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>Name</th><th>BIN</th><th>Phone</th><th>Email</th></tr></thead>
          <tbody>
            {customers.map(c => (<tr key={c.id} className="border-b border-slate-800"><td>{c.name}</td><td>{c.bin||""}</td><td>{c.phone||""}</td><td>{c.email||""}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
