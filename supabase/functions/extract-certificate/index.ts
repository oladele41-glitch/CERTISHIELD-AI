import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return json({error:"Method not allowed"},405);
 const auth=req.headers.get("Authorization")||"";
 const token=auth.replace(/^Bearer\s+/i,"");
 if(!token) return json({error:"Authentication required"},401);
 const url=Deno.env.get("SUPABASE_URL")!;
 const pubs=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");
 const anon=pubs.default||Deno.env.get("SUPABASE_ANON_KEY")||"";
 const sb=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error:userErr}=await sb.auth.getUser(token);
 if(userErr||!user) return json({error:"Invalid session"},401);
 try {
  const {document_id}=await req.json();
  if(!document_id) return json({error:"document_id required"},400);
  const {data:doc,error:docErr}=await sb.from("documents").select("id,storage_path,mime_type,organization_id,title").eq("id",document_id).single();
  if(docErr||!doc) return json({error:"Document not found or access denied"},404);
  await sb.from("documents").update({extraction_status:"processing",extraction_error:null}).eq("id",doc.id);
  const {data:file,error:fileErr}=await sb.storage.from("supplier-documents").download(doc.storage_path);
  if(fileErr||!file) throw new Error("Impossible de lire le document privé.");
  const key=Deno.env.get("OPENAI_API_KEY");
  if(!key) throw new Error("OPENAI_API_KEY manquante : l'analyse IA n'est pas encore configurée.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  let content:any;
  if(doc.mime_type==="application/pdf"){
   let binary=""; for(let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
   const dataUrl="data:application/pdf;base64,"+btoa(binary);
   content=[{type:"input_file",filename:"certificate.pdf",file_data:dataUrl},{type:"input_text",text:"Analyse ce certificat agroalimentaire. Extrais les champs demandés."}];
  } else {
   let binary=""; for(let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
   const dataUrl="data:"+doc.mime_type+";base64,"+btoa(binary);
   content=[{type:"input_image",image_url:dataUrl,detail:"high"},{type:"input_text",text:"Analyse ce certificat agroalimentaire. Extrais les champs demandés."}];
  }
  const prompt="Tu es un assistant d'extraction documentaire. N'invente jamais une valeur. Retourne uniquement un objet JSON avec: document_type, issuer, supplier_name, certificate_number, issue_date (YYYY-MM-DD ou null), expiry_date (YYYY-MM-DD ou null), standard, scope, confidence (0-1), warnings (array). Toute donnée illisible doit être null et expliquée dans warnings. Ce résultat est une aide à la saisie et exige validation humaine.";
  const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4.1-mini",input:[{role:"user",content:[{type:"input_text",text:prompt},...content]}],text:{format:{type:"json_object"}}})});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error?.message||"Erreur du service IA.");
  const textOut=(result.output||[]).flatMap((o:any)=>o.content||[]).find((c:any)=>c.type==="output_text")?.text;
  if(!textOut) throw new Error("Aucun résultat exploitable reçu de l'IA.");
  const extracted=JSON.parse(textOut);
  const {error:updateErr}=await sb.from("documents").update({extracted_data:extracted,extraction_status:"completed",extraction_error:null,extracted_at:new Date().toISOString(),expiry_date:extracted.expiry_date||undefined,reference_number:extracted.certificate_number||undefined}).eq("id",doc.id);
  if(updateErr) throw updateErr;
  return json({ok:true,extracted});
 } catch(e) {
  const message=e instanceof Error?e.message:"Extraction failed";
  try { const body=await req.clone().json(); if(body.document_id) await sb.from("documents").update({extraction_status:"failed",extraction_error:message.slice(0,500)}).eq("id",body.document_id); } catch {}
  return json({error:message},500);
 }
});