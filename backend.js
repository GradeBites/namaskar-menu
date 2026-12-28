/* Small Supabase REST/Auth client; no secret credentials are stored in this website. */
(() => {
  const config = window.NAMASKAR_BACKEND || {};
  const base = String(config.url || "").replace(/\/$/, "");
  const key = String(config.publishableKey || "");
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base) && !!key && !key.startsWith("sb_secret_");
  const tokenKey = "namaskar-staff-session-v1";
  let session = null,refreshInFlight=null;
  try { session = JSON.parse(sessionStorage.getItem(tokenKey) || "null"); } catch {}
  function save(s) { session = s; try { if(s)sessionStorage.setItem(tokenKey,JSON.stringify(s));else sessionStorage.removeItem(tokenKey); } catch {} }
  async function request(path,{method="GET",body,staff=false,prefer}={}) {
    if (!configured) throw Error("Supabase is not configured.");
    if(staff) await refresh();
    const headers={apikey:key,Accept:"application/json"};
    if(staff&&session?.access_token)headers.Authorization="Bearer "+session.access_token;
    else if(staff)throw Error("Please sign in.");
    else if(key.startsWith("eyJ"))headers.Authorization="Bearer "+key;
    if(body!==undefined)headers["Content-Type"]="application/json";
    if(prefer)headers.Prefer=prefer;
    const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),15000);
    let res;try{res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",signal:controller.signal});}catch(e){if(e.name==="AbortError")throw Error("Connection timed out. Please try again.");throw e;}finally{clearTimeout(deadline);}
    const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
    if(!res.ok)throw Error(data?.message||data?.msg||data?.error_description||"Request failed ("+res.status+")");
    return data;
  }
  async function refresh(){
    if(!session?.refresh_token)throw Error("Please sign in.");
    if((session.expires_at||0)>Date.now()/1000+60)return;
    if(!refreshInFlight){const currentToken=session.refresh_token;refreshInFlight=(async()=>{try{const d=await request("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:currentToken}});if(session?.refresh_token===currentToken)save({...d,expires_at:Date.now()/1000+(d.expires_in||3600)});}catch(e){if(session?.refresh_token===currentToken)save(null);throw e;}finally{refreshInFlight=null;}})();}
    return refreshInFlight;
  }
  async function signIn(email,password){
    const d=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}});
    save({...d,expires_at:Date.now()/1000+(d.expires_in||3600)});return d.user;
  }
  async function signOut(){try{if(session)await request("/auth/v1/logout",{method:"POST",staff:true});}finally{save(null);}}
  const api=(table,query="",options={})=>request("/rest/v1/"+table+(query?"?"+query:""),options);
  const rpc=(name,body,staff=false)=>request("/rest/v1/rpc/"+name,{method:"POST",body,staff});
  async function uploadPhoto(branch,file){
    if(!['sohar','muscat-hills'].includes(branch))throw Error('Invalid branch.');
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
    if(!ext||file.size>5242880||!file.size)throw Error('Choose a JPG, PNG or WebP image up to 5 MB.');
    await refresh();
    const path=branch+'/'+crypto.randomUUID()+'.'+ext;
    const res=await fetch(base+'/storage/v1/object/namaskar-menu-photos/'+path,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':file.type,'x-upsert':'false'},body:file});
    if(!res.ok)throw Error('Photo upload failed: '+res.status);
    return base+'/storage/v1/object/public/namaskar-menu-photos/'+path;
  }
  window.NamaskarBackend={uploadPhoto,configured,api,rpc,signIn,signOut,get session(){return session;},refresh};
})();
