import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const corsHeaders = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 if(req.method!=="POST")return json({error:"Método no permitido."},405);
 try{
  const authorization=req.headers.get("Authorization")||"";
  if(!authorization.startsWith("Bearer "))return json({error:"Inicia sesión nuevamente."},401);
  const url=Deno.env.get("SUPABASE_URL"),anonKey=Deno.env.get("SUPABASE_ANON_KEY"),secretKeysRaw=Deno.env.get("SUPABASE_SECRET_KEYS");
  if(!url||!anonKey||!secretKeysRaw)return json({error:"Falta configuración segura del servidor."},500);
  let secretKeys: Record<string,string>;
  try { secretKeys=JSON.parse(secretKeysRaw); } catch { return json({error:"La configuración de claves secretas de Supabase no es válida."},500); }
  const serviceKey=secretKeys["default"];
  if(!serviceKey)return json({error:"No se encontró la clave secreta predeterminada de Supabase."},500);
  const caller=createClient(url,anonKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await caller.auth.getUser();
  if(authError||!authData.user)return json({error:"La sesión no es válida."},401);
  if((authData.user.email||"").toLowerCase()!=="moises@nohvastore.com")return json({error:"Solo Moisés puede restablecer esta contraseña."},403);
  const {data:actor,error:actorError}=await caller.from("platform_profiles").select("role,active").eq("user_id",authData.user.id).single();
  if(actorError||actor?.role!=="superadmin"||actor?.active!==true)return json({error:"Tu perfil no tiene autorización de superadmin."},403);
  const payload=await req.json(),password=typeof payload?.password==="string"?payload.password:"";
  if(password.length<8||password.length>128)return json({error:"La contraseña debe tener entre 8 y 128 caracteres."},400);
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:users,error:listError}=await admin.auth.admin.listUsers({page:1,perPage:1000});
  if(listError)return json({error:"No se pudo localizar la cuenta de Shannon."},500);
  const target=users.users.find(u=>(u.email||"").toLowerCase()==="shannon@nohvastore.com");
  if(!target)return json({error:"No se encontró la cuenta de Shannon."},404);
  const {data:targetProfile,error:targetError}=await admin.from("platform_profiles").select("role,active").eq("user_id",target.id).single();
  if(targetError||targetProfile?.role!=="owner"||targetProfile?.active!==true)return json({error:"La cuenta objetivo no coincide con el perfil de propietaria activo."},409);
  const {error:updateError}=await admin.auth.admin.updateUserById(target.id,{password});
  if(updateError)return json({error:"Supabase no pudo actualizar la contraseña: "+updateError.message},400);
  return json({success:true,message:"La contraseña de Shannon fue actualizada."});
 }catch(error){return json({error:error instanceof Error?error.message:"Error interno."},500);}
});
