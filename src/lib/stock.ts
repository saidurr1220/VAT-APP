
import { prisma } from "@/lib/db";
export async function liveStock(orgId: string, estId?: string){
  const items = await prisma.item.findMany({ where:{ orgId, active:true }, select:{ id:true, name:true, hsCode:true, uom:true, kind:true, openingQty:true } });
  const where:any = { orgId }; if(estId) where.establishmentId = estId;
  const moves = await prisma.stockMove.groupBy({ where, by:["itemId","kind"], _sum:{ qty:true } });
  const map = new Map<string,{in:number,out:number}>();
  for(const m of moves){ const r = map.get(m.itemId) ?? {in:0,out:0}; if(m.kind==="IN") r.in += m._sum.qty ?? 0; else r.out += m._sum.qty ?? 0; map.set(m.itemId, r); }
  return items.map(it => { const mv = map.get(it.id) ?? {in:0,out:0}; const stock = it.kind==="GOODS" ? Math.max(0, it.openingQty + mv.in - mv.out) : 0; return { ...it, stock, movedIn: mv.in, movedOut: mv.out }; });
}
