/**
 * Bazar Rei da Defender | Reserva de 24h entre visitantes.
 * Cloudflare Worker + Durable Object (armazenamento transacional).
 * Configure TURNSTILE_SECRET com `npx wrangler secret put TURNSTILE_SECRET`.
 * Sem esse segredo, o endpoint de reservas NÃO aceita solicitações.
 * O front-end só ativa "Reservar por 24h" com API + Turnstile configurados.
 */
const json=(obj,status=200,headers={})=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json;charset=utf-8","Cache-Control":"no-store",...headers}});
const idOk=s=>typeof s==="string" && /^[a-zA-Z0-9_-]{2,60}$/.test(s);
function cors(req,env){const origin=req.headers.get("Origin");const allow=String(env.ALLOWED_ORIGIN||"").trim();if(!allow||origin!==allow)return null;return {"Access-Control-Allow-Origin":allow,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"}}
async function isPublished(id,env){const u=String(env.CATALOG_URL||"");if(!u.startsWith("https://"))return false;const r=await fetch(u,{cf:{cacheEverything:true,cacheTtl:30}});if(!r.ok)return false;const data=await r.json();const items=Array.isArray(data)?data:data.products;return Array.isArray(items)&&items.some(p=>p.id===id&&p.published===true&&p.status!=="vendido")}
async function verifyTurnstile(req,env,token){if(!env.TURNSTILE_SECRET||typeof token!=="string"||token.length>4000||!token)return false;const fd=new FormData();fd.set("secret",env.TURNSTILE_SECRET);fd.set("response",token);const ip=req.headers.get("CF-Connecting-IP");if(ip)fd.set("remoteip",ip);const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:fd});if(!r.ok)return false;return (await r.json()).success===true}
export default {
 async fetch(request,env){
  const headers=cors(request,env);
  if(!headers)return json({ok:false,error:"Origem não autorizada."},403);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
  const url=new URL(request.url);
  if(request.method==="GET"&&url.pathname==="/health")return json({ok:true,service:"bazar-reservas"},200,headers);
  const inventory=env.INVENTORY.get(env.INVENTORY.idFromName("rei-da-defender"));
  if(request.method==="GET"&&url.pathname==="/status"){
    const ids=String(url.searchParams.get("ids")||"").split(",").filter(idOk);
    if(ids.length>500)return json({ok:false,error:"Muitos itens."},400,headers);
    const result=await inventory.fetch("https://durable-internal/status?ids="+encodeURIComponent(ids.join(",")));
    return json(await result.json(),result.status,headers);
  }
  if(request.method==="POST"&&url.pathname==="/reserve"){
    if(!env.TURNSTILE_SECRET)return json({ok:false,error:"Reservas ainda não estão habilitadas."},503,headers);
    let data;try{data=await request.json()}catch{return json({ok:false,error:"Dados inválidos."},400,headers)}
    if(!idOk(data.itemId))return json({ok:false,error:"Código do item inválido."},400,headers);
    if(!await verifyTurnstile(request,env,data.turnstileToken))return json({ok:false,error:"Confirme a verificação de segurança."},403,headers);
    let published=false;try{published=await isPublished(data.itemId,env)}catch{}
    if(!published)return json({ok:false,error:"Este item não está publicado ou não está disponível."},409,headers);
    const result=await inventory.fetch(new Request("https://durable-internal/reserve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({itemId:data.itemId})}));
    return json(await result.json(),result.status,headers);
  }
  return json({ok:false,error:"Endpoint inexistente."},404,headers);
 }
};
export class InventoryDO {
 constructor(ctx,env){this.ctx=ctx;this.env=env}
 async fetch(req){
  const url=new URL(req.url);
  if(req.method==="GET"&&url.pathname==="/status"){
   const ids=String(url.searchParams.get("ids")||"").split(",").filter(idOk).slice(0,500);
   const result={};const now=Date.now();
   for(const id of ids){const entry=await this.ctx.storage.get("item:"+id);if(entry){if(entry.status==="vendido")result[id]=entry;else if(entry.status==="em_negociacao"&&new Date(entry.expiresAt).getTime()>now)result[id]=entry}}
   return json({ok:true,items:result});
  }
  if(req.method==="POST"&&url.pathname==="/reserve"){
   const {itemId}=await req.json();if(!idOk(itemId))return json({ok:false,error:"Código inválido."},400);
   const claim=await this.ctx.storage.transaction(async transaction=>{
    const prev=await transaction.get("item:"+itemId);
    if(prev&&prev.status==="vendido")return {ok:false,error:"Item vendido."};
    if(prev&&prev.status==="em_negociacao"&&new Date(prev.expiresAt).getTime()>Date.now())return {ok:false,error:"Esta peça já está em negociação.",expiresAt:prev.expiresAt};
    const expiresAt=new Date(Date.now()+24*60*60*1000).toISOString();
    const record={status:"em_negociacao",expiresAt};
    await transaction.put("item:"+itemId,record);
    return {ok:true,itemId,expiresAt,status:record.status};
   });
   return json(claim,claim.ok?200:409);
  }
  return json({ok:false,error:"Não encontrado."},404);
 }
}