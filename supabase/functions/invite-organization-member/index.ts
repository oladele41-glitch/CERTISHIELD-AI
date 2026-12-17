import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"", token=auth.replace(/^Bearer\s+/i,"");
 if(!token) return json({error:"Authentication required"},401);
 try {
  const url=Deno.env.get("SUPABASE_URL")!;
  const pubs=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");
  const anon=pubs.default||Deno.env.get("SUPABASE_ANON_KEY")||"";
  const secrets=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
  const secret=secrets.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!secret) throw new Error("Clé serveur Supabase introuvable.");
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user},error:uerr}=await userClient.auth.getUser(token);
  if(uerr||!user) return json({error:"Session invalide"},401);
  const {organization_id,email,role}=await req.json();
  if(!organization_id||!email||!["admin","quality_manager","viewer"].includes(role)) return json({error:"Paramètres invalides"},400);
  const {data:membership,error:merr}=await userClient.from("organization_members").select("role").eq("organization_id",organization_id).eq("user_id",user.id).single();
  if(merr||!membership||!["owner","admin"].includes(membership.role)) return json({error:"Droits insuffisants"},403);
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const cleanEmail=String(email).trim().toLowerCase();
  const {data:invited,error:ierr}=await admin.auth.admin.inviteUserByEmail(cleanEmail,{redirectTo:"https://oladele41-glitch.github.io/CERTISHIELD-AI/"});
  if(ierr) throw ierr;
  const {error:insertErr}=await admin.from("organization_invitations").upsert({organization_id,email:cleanEmail,role,invited_by:user.id,invited_user_id:invited.user.id,status:"pending",expires_at:new Date(Date.now()+7*86400000).toISOString()},{onConflict:"organization_id,email"});
  if(insertErr) throw insertErr;
  const {error:memberErr}=await admin.from("organization_members").upsert({organization_id,user_id:invited.user.id,role},{onConflict:"organization_id,user_id"});
  if(memberErr) throw memberErr;
  await admin.from("audit_events").insert({organization_id,actor_id:user.id,entity_type:"member",entity_id:invited.user.id,action:"member_invited",details:{email:cleanEmail,role}});
  return json({ok:true,message:"Invitation envoyée.",email:cleanEmail,role});
 } catch(e) { return json({error:e instanceof Error?e.message:"Invitation impossible"},500); }
});