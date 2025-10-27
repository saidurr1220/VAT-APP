
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";

async function createInvoice(formData: FormData){
  "use server";
  const date = new Date(String(formData.get("date")||""));
  const invoiceNo = String(formData.get("invoiceNo")||"").trim();
  const customerId = String(formData.get("customerId")||"") || null;
  const payment = String(formData.get("payment")||"Cash");
  const establishmentId = String(formData.get("establishmentId")||"");

  const lines = JSON.parse(String(formData.get("lines")||"[]")) as { itemId:string, qty:number, unitEx:number, vatRate:number }[];
  if(!invoiceNo || !lines.length || !establishmentId) return;

  const inv = await prisma.invoice.create({ data: { orgId: ORG, date, invoiceNo, customerId, payment, establishmentId,
    lines: { create: lines.map(l => ({ itemId: l.itemId, qty: l.qty, unitExVat: l.unitEx, vatRate: l.vatRate })) }
  }});

  for(const l of lines){
    const item = await prisma.item.findUnique({ where:{ id: l.itemId }, select:{ kind:true } });
    if(item?.kind === "GOODS"){
      await prisma.stockMove.create({ data: { orgId: ORG, establishmentId, itemId: l.itemId, kind: "OUT", qty: l.qty, refType:"INVOICE", refId: inv.id } });
    }
  }
  revalidatePath("/invoices");
}

export default async function Page(){
  const items = await prisma.item.findMany({ where:{ orgId: ORG, active:true }, include:{ rates:{ orderBy:{ effectiveFrom:"desc"}, take:1 } } });
  const customers = await prisma.customer.findMany({ where:{ orgId: ORG }, orderBy:{ name:"asc" } });
  const ests = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG }, orderBy:{ name:"asc" } });
  const invoices = await prisma.invoice.findMany({ where:{ orgId: ORG }, include:{ lines:true, customer:true, est:true }, orderBy:{ date:"desc" } });

  const data = items.map(i => ({ id: i.id, name: i.name, hs: i.hsCode, kind: i.kind, ex: Number(i.rates?.[0]?.unitExVat ?? 0), vat: Number(i.rates?.[0]?.vatRate ?? 0.15) }));

  return (
    <div className="space-y-4">
      <form action={createInvoice} className="rounded-xl border border-slate-800 p-3 space-y-2">
        <h2 className="text-sm text-slate-300">Create Invoice</h2>
        <div className="grid grid-cols-5 gap-2">
          <input name="date" type="date" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <input name="invoiceNo" placeholder="INV-2025-001" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <select name="customerId" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"><option value="">Walk-in / BIN optional</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}{c.bin?` (BIN ${c.bin})`:""}</option>)}</select>
          <select name="payment" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"><option>Cash</option><option>Bank</option></select>
          <select name="establishmentId" className="bg-slate-900 border border-slate-800 rounded px-2 py-1" required><option value="">Choose BIN / Establishment</option>{ests.map(e => <option key={e.id} value={e.id}>{e.name} ({e.bin})</option>)}</select>
        </div>
        <Lines items={data} />
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save Invoice</button>
      </form>

      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">Invoices</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>Date</th><th>No</th><th>Est.</th><th>Customer</th><th>Lines</th><th className="text-right">Ex</th><th className="text-right">VAT</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {invoices.map(inv => {
              const t = inv.lines.reduce((a,l)=>{ const ex = Number(l.unitExVat)*l.qty; const v = ex*Number(l.vatRate); return {ex:a.ex+ex, vat:a.vat+v}; }, {ex:0, vat:0});
              return (<tr key={inv.id} className="border-b border-slate-800">
                <td>{inv.date.toISOString().slice(0,10)}</td><td>{inv.invoiceNo}</td><td>{inv.est.name}</td><td>{inv.customer?.name||""}</td><td>{inv.lines.length}</td>
                <td className="text-right">{t.ex.toFixed(2)}</td><td className="text-right">{t.vat.toFixed(2)}</td><td className="text-right">{(t.ex+t.vat).toFixed(2)}</td>
              </tr>);
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Lines({ items }:{ items:any[] }){
  return (
    <div className="rounded border border-slate-800 p-2">
      <input type="hidden" name="lines" id="linesJSON"/>
      <table className="w-full text-sm">
        <thead><tr className="text-left"><th style={{minWidth:220}}>Item</th><th>HS</th><th>Kind</th><th className="text-right">Qty</th><th className="text-right">Unit ex</th><th className="text-right">VAT%</th><th className="text-right">Ex</th><th className="text-right">VAT</th><th className="text-right">Total</th><th></th></tr></thead>
        <tbody id="linesTbody"></tbody>
      </table>
      <div className="flex justify-end gap-2 mt-2"><button type="button" className="bg-slate-700 px-2 py-1 rounded" onClick={() => (window as any).addLine?.()}>+ Add Line</button></div>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify([])}; // placeholder
        })();
      `}}/>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify([])};
        })();
      `}}/>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify([])};
        })();
      `}}/>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify(items)};
          const tbody = document.getElementById('linesTbody'); const hidden=document.getElementById('linesJSON'); const lines=[];
          function render(){
            tbody.innerHTML='';
            lines.forEach((ln,idx)=>{
              const it = items.find(x=>x.id===ln.itemId) || items[0];
              const ex = ln.qty * ln.unitEx; const vat = ex * ln.vatRate;
              const tr = document.createElement('tr');
              tr.innerHTML = \`
                <td><select data-i="\${idx}" data-k="itemId" class="bg-slate-900 border border-slate-800 rounded px-2 py-1" style="min-width:220px">\${items.map(x=>\`<option value="\${x.id}" \${x.id===ln.itemId?'selected':''}>\${x.name}</option>\`).join('')}</select></td>
                <td>\${it?.hs||''}</td><td>\${it?.kind||''}</td>
                <td class="text-right"><input data-i="\${idx}" data-k="qty" type="number" value="\${ln.qty}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-24 text-right"/></td>
                <td class="text-right"><input data-i="\${idx}" data-k="unitEx" type="number" value="\${ln.unitEx}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-28 text-right"/></td>
                <td class="text-right"><input data-i="\${idx}" data-k="vatRate" type="number" value="\${Math.round(ln.vatRate*100)}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-20 text-right"/></td>
                <td class="text-right">\${ex.toFixed(2)}</td><td class="text-right">\${vat.toFixed(2)}</td><td class="text-right">\${(ex+vat).toFixed(2)}</td>
                <td class="text-right"><button data-del="\${idx}" class="bg-slate-700 px-2 py-1 rounded">✕</button></td>\`;
              tbody.appendChild(tr);
            });
            hidden.value = JSON.stringify(lines);
            tbody.querySelectorAll('select,input').forEach(el=> el.addEventListener('change', ()=>{
              const i=+el.getAttribute('data-i'), k=el.getAttribute('data-k');
              if(k==='itemId'){ const it=items.find(x=>x.id===el.value); lines[i].itemId = el.value; lines[i].unitEx = Number(it?.ex||0); lines[i].vatRate = Number(it?.vat||0.15); }
              else if(k==='qty'||k==='unitEx'||k==='vatRate'){ lines[i][k] = Number(el.value); if(k==='vatRate') lines[i][k] = lines[i][k]/100; }
              render();
            }));
            tbody.querySelectorAll('button[data-del]').forEach(b=> b.addEventListener('click', ()=>{ lines.splice(+b.getAttribute('data-del'),1); render(); }));
          }
          window.addLine = function(){ const it = items[0]; lines.push({ itemId: it?.id, qty:1, unitEx: Number(it?.ex||0), vatRate: Number(it?.vat||0.15) }); render(); };
          render();
        })();
      `}}/>
    </div>
  );
}
