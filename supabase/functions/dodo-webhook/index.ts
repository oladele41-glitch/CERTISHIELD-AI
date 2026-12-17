import { createClient } from "npm:@supabase/supabase-js@2";
import { Webhook } from "npm:standardwebhooks@1.0.0";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const secret=Deno.env.get("DODO_PAYMENTS_WEBHOOK_KEY"); if(!secret)return json({error:"Webhook secret not configured"},503);
  const raw=await req.text(), wh=new Webhook(secret);
  const verified=await wh.verify(raw,{"webhook-id":req.headers.get("webhook-id")||"","webhook-signature":req.headers.get("webhook-signature")||"","webhook-timestamp":req.headers.get("webhook-timestamp")||""}) as any;
  const id=req.headers.get("webhook-id"); if(!id)return json({error:"Missing webhook id"},400);
  const url=Deno.env.get("SUPABASE_URL")!,secrets=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"),key=secrets.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!key)return json({error:"Supabase server key missing"},503);
  const admin=createClient(url,key,{auth:{persistSession:false}});
  const data=verified.data||{},metadata=data.metadata||{},organization_id=metadata.organization_id,plan=metadata.plan;
  const {error:insertError}=await admin.from("billing_events").insert({organization_id:organization_id||null,provider:"dodo",provider_event_id:id,event_type:verified.type||"unknown",payload:verified});
  if(insertError&&insertError.code==="23505")return json({received:true,duplicate:true});
  if(insertError)throw insertError;
  const type=String(verified.type||"");
  const subscriptionId=data.subscription_id||data.id||null;
  const customerId=data.customer?.customer_id||data.customer_id||null;
  if(organization_id&&["subscription.active","subscription.renewed","subscription.updated","subscription.cancelled","subscription.expired","subscription.failed","subscription.on_hold"].includes(type)){
   const status=type==="subscription.active"||type==="subscription.renewed"?"active":type==="subscription.cancelled"?"cancelled":type==="subscription.expired"?"inactive":type==="subscription.failed"||type==="subscription.on_hold"?"past_due":"active";
   await admin.from("organization_subscriptions").upsert({organization_id,plan:["starter","standard","pro"].includes(plan)?plan:"starter",status,billing_provider:"dodo",provider_customer_id:customerId,provider_subscription_id:subscriptionId,current_period_start:data.previous_billing_date||null,current_period_end:data.next_billing_date||data.expires_at||null,updated_at:new Date().toISOString()},{onConflict:"organization_id"});
  }
  await admin.from("billing_events").update({processed_at:new Date().toISOString()}).eq("provider_event_id",id);
  return json({received:true});
 }catch(e){return json({error:e instanceof Error?e.message:"Invalid webhook"},401)}
});