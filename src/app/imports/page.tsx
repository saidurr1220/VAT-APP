
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
const ORG="demo-org";

function calcDeclared(assessable:number, vadd:number){ return +(assessable*(1+vadd)).toFixed(2); }

async function createBoE(formData: FormData){
  "use server";
  const number = String(formData.get("number")||"").trim();
  const date = new Date(String(formData.get("date")||""));
  const establishmentId = String(formData.get("establishmentId")||"");
  const lines = JSON.parse(String(formData.get("lines")||"[]")) as { itemId:string, hs:string, uom:string, qty:number, assessable?:number, vadd?:number, vat?:number }[];
  if(!number || !lines.length || !establishmentId) return;

  const boe = await prisma.billOfEntry.create({ data:{
    orgId: ORG, establishmentId, number, date,
    lines: { create: lines.map(l => ({ itemId:l.itemId, hsCode:l.hs, uom:l.uom, qty:l.qty,
      assessablePerUnit: l.assessable ?? null, valueAddPct: typeof l.vadd==='number'?l.vadd:null, declaredUnitExVat: (l.assessable!=null && l.vadd!=null) ? calcDeclared(l.assessable, l.vadd) : null, vat: l.vat ?? null })) }
  }});

  for(const l of lines){
    await prisma.stockMove.create({ data: { orgId: ORG, establishmentId, itemId: l.itemId, kind:"IN", qty:l.qty, refType:"BOE", refId: boe.id } });
    if(l.assessable!=null && l.vadd!=null){
      await prisma.itemRateVersion.create({ data: { itemId: l.itemId, basis:`from_BoE_${number}`, unitExVat: calcDeclared(l.assessable,l.vadd), vatRate:0.15, effectiveFrom: date } });
    }
  }
  // (Optional) monthly import register row for 9.1 can be added later
  revalidatePath("/imports");
}

export default async function Page(){
  const items = await prisma.item.findMany({ where:{ orgId: ORG }, orderBy:{ name:"asc" } });
  const ests = await prisma.orgEstablishment.findMany({ where:{ orgId: ORG }, orderBy:{ name:"asc" } });
  const boes = await prisma.billOfEntry.findMany({ where:{ orgId: ORG }, include:{ lines:true, est:true }, orderBy:{ date:"desc" } });

  const data = items.map(i => ({ id:i.id, name:i.name, hs:i.hsCode, uom:i.uom }));

  return (
    <div className="space-y-4">
      <form action={createBoE} className="rounded-xl border border-slate-800 p-3 space-y-2">
        <h2 className="text-sm text-slate-300">Add Bill of Entry (BoE) + 4.3 Auto</h2>
        <div className="grid grid-cols-4 gap-2">
          <input name="number" placeholder="BoE Number" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <input name="date" type="date" className="bg-slate-900 border border-slate-800 rounded px-2 py-1"/>
          <select name="establishmentId" className="bg-slate-900 border border-slate-800 rounded px-2 py-1" required><option value="">Choose BIN / Establishment</option>{ests.map(e => <option key={e.id} value={e.id}>{e.name} ({e.bin})</option>)}</select>
          <input type="hidden" name="lines" id="boeLines"/>
        </div>
        <BoELines items={data}/>
        <button className="bg-blue-500 text-slate-950 rounded px-3 py-1 font-semibold">Save BoE</button>
      </form>

      <div className="rounded-xl border border-slate-800 p-3">
        <h2 className="text-sm text-slate-300 mb-2">BoE List</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left"><th>Date</th><th>No</th><th>Est.</th><th>Lines</th><th className="text-right">Total Qty</th></tr></thead>
          <tbody>
            {boes.map(b => (<tr key={b.id} className="border-b border-slate-800"><td>{b.date.toISOString().slice(0,10)}</td><td>{b.number}</td><td>{b.est.name}</td><td>{b.lines.length}</td><td className="text-right">{b.lines.reduce((a,l)=>a+l.qty,0)}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BoELines({ items }:{ items:any[] }){
  return (
    <div className="rounded border border-slate-800 p-2">
      <table className="w-full text-sm">
        <thead><tr className="text-left"><th style={{minWidth:220}}>Item</th><th>HS</th><th>UoM</th><th className="text-right">Qty</th><th className="text-right">Assessable/unit</th><th className="text-right">Value-add %</th><th className="text-right">Declared ex (auto)</th><th className="text-right">Import VAT (৳)</th><th></th></tr></thead>
        <tbody id="boeBody"></tbody>
      </table>
      <div className="flex justify-end mt-2"><button type="button" className="bg-slate-700 px-2 py-1 rounded" onClick={() => (window as any).addBoELine?.()}>+ Add Line</button></div>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify([])};
        })();
      `}}/>
      <script dangerouslySetInnerHTML={{__html:`
        (function(){
          const items = ${JSON.stringify(items)};
          const body=document.getElementById('boeBody'); const hidden=document.getElementById('boeLines'); const lines=[];
          function calc(a,v){ if(a==null||v==null||a==='') return ''; return (Number(a)*(1+Number(v))).toFixed(2); }
          function render(){
            body.innerHTML='';
            lines.forEach((ln,idx)=>{
              const it = items.find(x=>x.id===ln.itemId) || items[0];
              const tr = document.createElement('tr');
              tr.innerHTML = \`
                <td><select data-i="\${idx}" data-k="itemId" class="bg-slate-900 border border-slate-800 rounded px-2 py-1" style="min-width:220px">\${items.map(x=>\`<option value="\${x.id}" \${x.id===ln.itemId?'selected':''}>\${x.name}</option>\`).join('')}</select></td>
                <td><input data-i="\${idx}" data-k="hs" value="\${ln.hs||it.hs}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-32"/></td>
                <td><input data-i="\${idx}" data-k="uom" value="\${ln.uom||it.uom}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-20"/></td>
                <td class="text-right"><input data-i="\${idx}" data-k="qty" type="number" value="\${ln.qty||0}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-20 text-right"/></td>
                <td class="text-right"><input data-i="\${idx}" data-k="assessable" type="number" value="\${ln.assessable??''}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-28 text-right"/></td>
                <td class="text-right"><input data-i="\${idx}" data-k="vadd" type="number" step="0.01" value="\${(ln.vadd!=null?Math.round(ln.vadd*100):'')}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-24 text-right"/></td>
                <td class="text-right">\${calc(ln.assessable, ln.vadd)}</td>
                <td class="text-right"><input data-i="\${idx}" data-k="vat" type="number" value="\${ln.vat??''}" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 w-28 text-right"/></td>
                <td class="text-right"><button data-del="\${idx}" class="bg-slate-700 px-2 py-1 rounded">✕</button></td>\`;
              body.appendChild(tr);
            });
            hidden.value = JSON.stringify(lines);
            body.querySelectorAll('select,input').forEach(el=> el.addEventListener('change', ()=>{
              const i = +el.getAttribute('data-i'); const k = el.getAttribute('data-k');
              let val = el.value;
              if(k==='qty'||k==='assessable'||k==='vat') val = Number(val||0);
              if(k==='vadd') val = Number(val||0)/100;
              lines[i][k] = val;
              if(k==='itemId'){ const it=items.find(x=>x.id===val); lines[i].hs = it?.hs; lines[i].uom = it?.uom; }
              render();
            }));
            body.querySelectorAll('button[data-del]').forEach(b=> b.addEventListener('click', ()=>{ lines.splice(+b.getAttribute('data-del'),1); render(); }));
          }
          window.addBoELine = function(){ const it = items[0]; lines.push({ itemId: it.id, hs: it.hs, uom: it.uom, qty:0, assessable:null, vadd:null }); render(); };
          render();
        })();
      `}}/>
    </div>
  );
}
