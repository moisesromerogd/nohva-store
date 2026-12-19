/**
 * Nohva Platform v12 — Supabase Auth bootstrap.
 * Public anon key only; provider API keys and service_role never belong in the browser.
 */
const NOHVA_SUPABASE_URL = 'https://hnqjmbgztgkfzienptiy.supabase.co';
const NOHVA_SUPABASE_ANON_KEY = 'sb_publishable_Rd_Q8QgY_O0FUkpP4w9SLg_ZEQ_O01b';
window.NOHVA_SUPABASE_ANON_KEY = NOHVA_SUPABASE_ANON_KEY;
const nohvaSupabase = window.supabase.createClient(NOHVA_SUPABASE_URL, NOHVA_SUPABASE_ANON_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let nohvaSession=null, nohvaProfile=null;
async function nohvaRequireSession(){
 const {data:{session},error}=await nohvaSupabase.auth.getSession(); if(error) throw error;
 if(!session){window.location.replace('../login.html');return null;}
 const {data:profile,error:pe}=await nohvaSupabase.from('platform_profiles').select('user_id,display_name,role,active').eq('user_id',session.user.id).single();
 if(pe||!profile||!profile.active){await nohvaSupabase.auth.signOut();window.location.replace('../login.html?reason=unauthorized');return null;}
 nohvaSession=session;nohvaProfile=profile;document.documentElement.dataset.role=profile.role;document.documentElement.dataset.userId=session.user.id;return {session,profile};
}
function nohvaIsSuperadmin(){return !!nohvaProfile&&nohvaProfile.role==='superadmin';}
function nohvaIsOwner(){return !!nohvaProfile&&['owner','superadmin'].includes(nohvaProfile.role);}
function nohvaGuardOwnerElements(){if(nohvaIsOwner())return;document.querySelectorAll('[data-owner-only]').forEach(el=>el.remove());}
function nohvaGuardSuperadminElements(){if(nohvaIsSuperadmin())return;document.querySelectorAll('[data-superadmin-only]').forEach(el=>el.remove());}
function nohvaResolveLoginIdentifier(identifier){const value=String(identifier||'').trim().toLowerCase();const aliases={moises:'moises@nohvastore.com',shannon:'shannon@nohvastore.com'};return aliases[value]||value;}
async function nohvaSignIn(identifier,password){const email=nohvaResolveLoginIdentifier(identifier);const {data,error}=await nohvaSupabase.auth.signInWithPassword({email,password});if(error)throw error;return data;}
async function nohvaSignOut(){const {error}=await nohvaSupabase.auth.signOut();if(error)throw error;window.location.replace('../login.html');}
window.nohvaSupabase=nohvaSupabase;window.nohvaRequireSession=nohvaRequireSession;window.nohvaIsOwner=nohvaIsOwner;window.nohvaIsSuperadmin=nohvaIsSuperadmin;window.nohvaGuardOwnerElements=nohvaGuardOwnerElements;window.nohvaGuardSuperadminElements=nohvaGuardSuperadminElements;window.nohvaSignIn=nohvaSignIn;window.nohvaSignOut=nohvaSignOut;window.nohvaResolveLoginIdentifier=nohvaResolveLoginIdentifier;window.nohvaGetProfile=()=>nohvaProfile;window.nohvaGetSession=()=>nohvaSession;
