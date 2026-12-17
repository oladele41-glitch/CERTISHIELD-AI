import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"",token=auth.replace(/^Bearer\s+/i,"");
 try{
  const url=Deno.env.get("SUPABASE_URL")!,pubs=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}"),anon=pubs.default||Deno.env.get("SUPABASE_ANON_KEY")||"";
  const sb=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user},error:uerr}=await sb.auth.getUser(token); if(uerr||!user)return json({error:"Session invalide"},401);
  const {organization_id,plan}=await req.json();
  if(!organization_id||!["starter","standard","pro"].includes(plan))return json({error:"Offre invalide"},400);
  const {data:member}=await sb.from("organization_members").select("role").eq("organization_id",organization_id).eq("user_id",user.id).single();
  if(!member||!["owner","admin"].includes(member.role))return json({error:"Droits insuffisants"},403);
  const apiKey=Deno.env.get("DODO_PAYMENTS_API_KEY"); if(!apiKey)return json({error:"DODO_PAYMENTS_API_KEY manquante."},503);
  const productId=Deno.env.get("DODO_PRODUCT_"+plan.toUpperCase()); if(!productId)return json({error:"Identifiant produit Dodo manquant pour "+plan},503);
  const environment=Deno.env.get("DODO_PAYMENTS_ENVIRONMENT")||"test_mode";
  const base=environment==="live_mode"?"https://live.dodopayments.com":"https://test.dodopayments.com";
  const response=await fetch(base+"/checkouts",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({product_cart:[{product_id:productId,quantity:1}],customer:{email:user.email},return_url:"https://oladele41-glitch.github.io/CERTISHIELD-AI/?billing=return",cancel_url:"https://oladele41-glitch.github.io/CERTISHIELD-AI/?billing=cancel",metadata:{organization_id,plan}})});
  const payload=await response.json(); if(!response.ok) return json({error:payload.message||payload.error||"Création du paiement impossible."},502);
  const checkoutUrl=payload.checkout_url||payload.url; if(!checkoutUrl)return json({error:"Dodo n'a pas retourné de lien de paiement."},502);
  return json({ok:true,checkout_url:checkoutUrl});
 }catch(e){return json({error:e instanceof Error?e.message:"Checkout error"},500)}
});