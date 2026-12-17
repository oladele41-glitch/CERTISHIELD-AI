import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"", token=auth.replace(/^Bearer\s+/i,"");
 try{
  const url=Deno.env.get("SUPABASE_URL")!, secrets=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"), secret=secrets.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!secret) throw new Error("Clé serveur Supabase indisponible.");
  const admin=createClient(url,secret,{auth:{persistSession:false}});
  const userKey=(JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default)||Deno.env.get("SUPABASE_ANON_KEY")||"";
  const userClient=createClient(url,userKey,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user}}=await userClient.auth.getUser(token);
  if(!user) return json({error:"Session invalide"},401);
  const {organization_id}=await req.json();
  const {data:member}=await userClient.from("organization_members").select("role").eq("organization_id",organization_id).eq("user_id",user.id).single();
  if(!member||!["owner","admin"].includes(member.role)) return json({error:"Droits insuffisants"},403);
  const {data:prefs}=await admin.from("notification_preferences").select("*").eq("organization_id",organization_id).maybeSingle();
  const {data:docs,error}=await admin.from("documents").select("id,title,expiry_date,organization_id").eq("organization_id",organization_id).not("expiry_date","is",null);
  if(error) throw error;
  const days=[...(prefs?.reminder_days||[90,60,30,7])];
  const due=(docs||[]).filter((d:any)=>days.some(n=>Math.ceil((new Date(d.expiry_date+"T23:59:59Z").getTime()-Date.now())/86400000)===n));
  const results=[];
  for(const d of due){
   const left=Math.ceil((new Date(d.expiry_date+"T23:59:59Z").getTime()-Date.now())/86400000);
   if(prefs?.email_enabled!==false){
    const {data:members}=await admin.from("organization_members").select("user_id").eq("organization_id",organization_id);
    for(const m of members||[]){
     const {data:u}=await admin.auth.admin.getUserById(m.user_id);
     const recipient=u.user?.email; if(!recipient) continue;
     const key="J-"+left;
     const {data:existing}=await admin.from("notification_events").select("id").eq("document_id",d.id).eq("channel","email").eq("event_key",key).eq("recipient",recipient).maybeSingle();
     if(existing) continue;
     if(Deno.env.get("RESEND_API_KEY")){
      const send=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+Deno.env.get("RESEND_API_KEY"),"Content-Type":"application/json"},body:JSON.stringify({from:Deno.env.get("RESEND_FROM")||"CERTISHIELD AI <onboarding@resend.dev>",to:[recipient],subject:"Échéance documentaire — "+d.title,html:"<p>Le document <b>"+d.title+"</b> arrive à échéance dans "+left+" jours.</p><p>Connectez-vous à CERTISHIELD AI pour le vérifier.</p>"})});
      const payload=await send.json(); await admin.from("notification_events").insert({organization_id,document_id:d.id,channel:"email",recipient,event_key:key,status:send.ok?"sent":"failed",provider_message_id:payload.id||null,error_message:send.ok?null:JSON.stringify(payload),sent_at:send.ok?new Date().toISOString():null}); results.push({document:d.id,channel:"email",sent:send.ok});
     } else results.push({document:d.id,channel:"email",sent:false,reason:"RESEND_API_KEY missing"});
    }
   }
   if(prefs?.whatsapp_enabled&&prefs.whatsapp_number){
    const tokenWA=Deno.env.get("WHATSAPP_ACCESS_TOKEN"), phoneId=Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
    if(!tokenWA||!phoneId){results.push({document:d.id,channel:"whatsapp",sent:false,reason:"WhatsApp credentials missing"});continue;}
    const templateName=Deno.env.get("WHATSAPP_TEMPLATE_NAME"), language=Deno.env.get("WHATSAPP_TEMPLATE_LANGUAGE")||"fr";
    if(!templateName){results.push({document:d.id,channel:"whatsapp",sent:false,reason:"WHATSAPP_TEMPLATE_NAME missing"});continue;}
    const wa=await fetch("https://graph.facebook.com/v21.0/"+phoneId+"/messages",{method:"POST",headers:{"Authorization":"Bearer "+tokenWA,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to:prefs.whatsapp_number,type:"template",template:{name:templateName,language:{code:language},components:[{type:"body",parameters:[{type:"text",text:d.title},{type:"text",text:String(left)}]}]}})});
    const payload=await wa.json(); await admin.from("notification_events").insert({organization_id,document_id:d.id,channel:"whatsapp",recipient:prefs.whatsapp_number,event_key:"J-"+left,status:wa.ok?"sent":"failed",provider_message_id:payload.messages?.[0]?.id||null,error_message:wa.ok?null:JSON.stringify(payload),sent_at:wa.ok?new Date().toISOString():null}); results.push({document:d.id,channel:"whatsapp",sent:wa.ok});
   }
  }
  return json({ok:true,checked:(docs||[]).length,due:due.length,results});
 }catch(e){return json({error:e instanceof Error?e.message:"Notification error"},500)}
});