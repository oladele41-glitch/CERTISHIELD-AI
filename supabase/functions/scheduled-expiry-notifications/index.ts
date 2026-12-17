import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const cronSecret=Deno.env.get("CRON_SECRET");
 if(!cronSecret||req.headers.get("x-cron-secret")!==cronSecret)return json({error:"Unauthorized"},401);
 try{
  const url=Deno.env.get("SUPABASE_URL")!,keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"),secret=keys.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!secret)throw new Error("Supabase server key missing");
  const admin=createClient(url,secret,{auth:{persistSession:false}});
  const {data:orgs,error:orgErr}=await admin.from("organizations").select("id");
  if(orgErr)throw orgErr;
  const results:any[]=[];
  for(const org of orgs||[]){
   const {data:prefs}=await admin.from("notification_preferences").select("*").eq("organization_id",org.id).maybeSingle();
   const {data:docs,error}=await admin.from("documents").select("id,title,expiry_date").eq("organization_id",org.id).not("expiry_date","is",null);
   if(error)throw error;
   const days=prefs?.reminder_days||[90,60,30,7];
   const due=(docs||[]).filter((d:any)=>days.some((n:number)=>Math.ceil((new Date(d.expiry_date+"T23:59:59Z").getTime()-Date.now())/86400000)===n));
   for(const d of due){
    const left=Math.ceil((new Date(d.expiry_date+"T23:59:59Z").getTime()-Date.now())/86400000),key="J-"+left;
    if(prefs?.email_enabled!==false&&Deno.env.get("RESEND_API_KEY")){
     const {data:members}=await admin.from("organization_members").select("user_id").eq("organization_id",org.id);
     for(const m of members||[]){
      const {data:u}=await admin.auth.admin.getUserById(m.user_id),recipient=u.user?.email;if(!recipient)continue;
      const {data:exists}=await admin.from("notification_events").select("id").eq("document_id",d.id).eq("channel","email").eq("event_key",key).eq("recipient",recipient).maybeSingle();
      if(exists)continue;
      const send=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+Deno.env.get("RESEND_API_KEY"),"Content-Type":"application/json"},body:JSON.stringify({from:Deno.env.get("RESEND_FROM")||"CERTISHIELD AI <onboarding@resend.dev>",to:[recipient],subject:"Échéance documentaire — "+d.title,html:"<p>Le document <b>"+d.title+"</b> arrive à échéance dans "+left+" jours.</p><p>Connectez-vous à CERTISHIELD AI pour le vérifier.</p>"})});
      const payload=await send.json();await admin.from("notification_events").insert({organization_id:org.id,document_id:d.id,channel:"email",recipient,event_key:key,status:send.ok?"sent":"failed",provider_message_id:payload.id||null,error_message:send.ok?null:JSON.stringify(payload),sent_at:send.ok?new Date().toISOString():null});
      results.push({organization:org.id,document:d.id,channel:"email",sent:send.ok});
     }
    }
    if(prefs?.whatsapp_enabled&&prefs.whatsapp_number&&Deno.env.get("WHATSAPP_ACCESS_TOKEN")&&Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")&&Deno.env.get("WHATSAPP_TEMPLATE_NAME")){
     const recipient=prefs.whatsapp_number;
     const {data:exists}=await admin.from("notification_events").select("id").eq("document_id",d.id).eq("channel","whatsapp").eq("event_key",key).eq("recipient",recipient).maybeSingle();
     if(!exists){
      const wa=await fetch("https://graph.facebook.com/v21.0/"+Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")+"/messages",{method:"POST",headers:{"Authorization":"Bearer "+Deno.env.get("WHATSAPP_ACCESS_TOKEN"),"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to:recipient,type:"template",template:{name:Deno.env.get("WHATSAPP_TEMPLATE_NAME"),language:{code:Deno.env.get("WHATSAPP_TEMPLATE_LANGUAGE")||"fr"},components:[{type:"body",parameters:[{type:"text",text:d.title},{type:"text",text:String(left)}]}]}})});
      const payload=await wa.json();await admin.from("notification_events").insert({organization_id:org.id,document_id:d.id,channel:"whatsapp",recipient,event_key:key,status:wa.ok?"sent":"failed",provider_message_id:payload.messages?.[0]?.id||null,error_message:wa.ok?null:JSON.stringify(payload),sent_at:wa.ok?new Date().toISOString():null});
      results.push({organization:org.id,document:d.id,channel:"whatsapp",sent:wa.ok});
     }
    }
   }
  }
  return json({ok:true,organizations:(orgs||[]).length,results});
 }catch(e){return json({error:e instanceof Error?e.message:"Scheduled notification failure"},500)}
});