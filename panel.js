"use strict";
const $=id=>document.getElementById(id);
const client=window.NamaskarBackend;
const page=document.body.dataset.panel;
const categories={salads:"Salads / Chaat",starters:"Starters",main:"Main Course",biryani:"Biryani",yoghurt:"Yoghurt",sides:"Sides",dessert:"Desserts",drinks:"Beverages",soup:"Soup"};
const branchName=id=>id==="sohar"?"Sohar":id==="muscat-hills"?"Muscat Hills":"All branches";
let staff=null,branch="sohar",rows=[],editing=null,timer=null,polling=false,loadCounter=0,seen=new Set(),firstPoll=true,audioCtx=null,soundEnabled=false;
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function btn(text,fn,cls="secondary"){const x=el("button",text,cls);x.type="button";x.onclick=fn;return x;}
function status(text,ok=false){$("status").textContent=text;$("status").className="status"+(ok?" success":"");}
function loginStatus(text){$("loginStatus").textContent=text;}
function canEdit(){return staff&&["owner","admin"].includes(staff.role)&&page!=="waiter";}
async function checked(fn){try{await fn();}catch(e){status(e.message||"Request failed");}}
// A short, original inharmonic metal desk-bell strike (not music).
function beep(){try{if(!audioCtx||!soundEnabled||audioCtx.state!=="running")return;
 const now=audioCtx.currentTime;
 for(const offset of [0,.42])for(const [freq,amp,decay] of [[946,.075,.85],[1668,.045,.60],[2519,.035,.40],[3475,.012,.26]]){
  const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=now+offset;
  o.type="sine";o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+decay);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+decay+.02);
 }
 }catch{}}
$("sound").onclick=async()=>{try{if(soundEnabled){soundEnabled=false;$("soundLabel").textContent="Enable bell";$("sound").setAttribute("aria-pressed","false");return;}audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();await audioCtx.resume();soundEnabled=true;$("soundLabel").textContent="Bell enabled";$("sound").setAttribute("aria-pressed","true");beep();}catch{status("Sound unavailable in this browser.");}};
async function showDashboard(){
 if(!client.configured){showUnconnected();return;}
 await client.refresh();
 const uid=client.session?.user?.id;if(!uid)throw Error("Please sign in.");
 const roleData=await client.api("namaskar_staff","user_id=eq."+encodeURIComponent(uid),{staff:true});
 staff=roleData?.[0];if(!staff){await client.signOut();throw Error("Access not approved. Ask the owner to assign your branch and role.");}
 if((page==="owner"&&staff.role!=="owner")||(page==="admin"&&!["owner","admin"].includes(staff.role))){await client.signOut();throw Error("This account does not have access to this dashboard.");}
 branch=staff.branch||"sohar";$("queueScope").textContent=branchName(branch)+" · Auto-refresh every 5 seconds";$("branch").value=branch;$("branch").disabled=staff.role!=="owner";
 $("identity").textContent=staff.email+" · "+staff.role;
 $("login").hidden=true;$("dashboard").hidden=false;
 $("menuEditor").hidden=!canEdit();$("settings").hidden=!canEdit();$("staffPanel").hidden=!(staff.role==="owner"&&page==="owner");
 await loadBranch();if(!$("staffPanel").hidden)await loadStaff();
 clearInterval(timer);timer=setInterval(pollRequests,5000);
}
$("loginForm").onsubmit=async event=>{
 event.preventDefault();$("signIn").disabled=true;loginStatus("Signing in…");
 try{await client.signIn($("email").value.trim(),$("password").value);$("password").value="";await showDashboard();loginStatus("");}
 catch(e){loginStatus(e.message||"Sign-in failed");}finally{$("signIn").disabled=!client.configured;}
};
$("logout").onclick=async()=>{clearInterval(timer);try{await client.signOut();}catch{}location.reload();};
$("branch").onchange=()=>{branch=$("branch").value;seen.clear();firstPoll=true;$("requestCount").textContent="—";$("requestList").replaceChildren(el("p","Loading branch requests…","empty"));$("queueUpdated").textContent="Loading…";$("queueScope").textContent=branchName(branch)+" · Auto-refresh every 5 seconds";editing=null;$("editForm").hidden=true;checked(loadBranch);};
async function loadBranch(){
 const version=++loadCounter;status("Loading "+branchName(branch)+"…");
 await pollRequests();
 if(canEdit()){
  const [list,b]=await Promise.all([client.api("namaskar_menu_items","branch=eq."+branch+"&order=product_id.asc",{staff:true}),client.api("namaskar_branches","id=eq."+branch,{staff:true})]);
  if(version!==loadCounter)return;rows=list||[];$("whatsapp").value=b?.[0]?.whatsapp||"";renderRows();
 }
 if(version===loadCounter)status("");
}
async function pollRequests(){
 if(!staff||polling)return;polling=true;const activeBranch=branch;
 try{
  const list=await client.api("namaskar_service_requests","branch=eq."+activeBranch+"&status=eq.pending&order=created_at.asc",{staff:true});
  if(branch!==activeBranch){return;}
  const newRows=(list||[]).filter(r=>!seen.has(r.id));if(!firstPoll&&newRows.length)beep();seen=new Set((list||[]).map(r=>r.id));firstPoll=false;
  const root=$("requestList");root.replaceChildren();$("requestCount").textContent=String(list?.length||0);$("queueUpdated").textContent="Updated "+new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Muscat",hour:"2-digit",minute:"2-digit",second:"2-digit"});
  if(!list?.length){root.append(el("p","No active requests.","empty"));return;}
  for(const r of list){
   const box=el("article",undefined,"request"+(r.kind==="bill"?" bill-request":""));
   box.append(el("div",r.kind==="bill"?"Bill requested":"Waiter requested","request-kind"),el("strong","Table "+r.table_number),el("p",new Date(r.created_at).toLocaleTimeString("en-GB",{timeZone:"Asia/Muscat",hour:"2-digit",minute:"2-digit"}),"muted"),btn("Mark completed",()=>checked(async()=>{const success=await client.rpc("namaskar_complete_request",{p_id:r.id},true);if(!success)throw Error("Request already completed or access denied.");await pollRequests();status("Request completed.",true);}),""));
   root.append(box);
  }
 }catch(e){if(branch===activeBranch){$("queueUpdated").textContent="Connection unavailable";status("Waiter requests unavailable: "+e.message);}}finally{polling=false;if(branch!==activeBranch)pollRequests();}
}
$("refresh").onclick=()=>checked(pollRequests);
function renderRows(){
 const q=$("searchMenu").value.trim().toLowerCase(),list=rows.filter(r=>[r.name,r.arabic,categories[r.category]].join(" ").toLowerCase().includes(q));$("menuCount").textContent=list.length+" items · "+branchName(branch);
 const root=$("menuRows");root.replaceChildren();
 for(const r of list){const tr=el("tr"),name=el("td");name.append(el("strong",r.name),el("small",r.arabic));tr.append(name,el("td",categories[r.category]||r.category),el("td",Number(r.price).toFixed(3)),el("td",r.available?"Available":"Hidden"));const actions=el("td");actions.append(btn("Edit",()=>edit(r)));tr.append(actions);root.append(tr);}
}
$("searchMenu").oninput=renderRows;
for(const [id,name] of Object.entries(categories)){$("itemCategory").append(new Option(name,id));}
function edit(r){if($("itemPhoto"))$("itemPhoto").value="";editing=r?.product_id??null;$("editTitle").textContent=r?"Edit "+r.name:"Add menu item";$("itemName").value=r?.name||"";$("itemArabic").value=r?.arabic||"";$("itemCategory").value=r?.category||"starters";$("itemPrice").value=r?.price??"";$("itemImage").value=r?.image||"";$("itemAvailable").checked=r?.available??true;$("editForm").hidden=false;$("editForm").scrollIntoView({behavior:"smooth",block:"start"});}
$("newItem").onclick=()=>edit(null);$("cancelEdit").onclick=()=>{$("editForm").hidden=true;editing=null;};
$("editForm").onsubmit=e=>{e.preventDefault();const saveButton=$("editForm").querySelector("button[type=submit]");if(saveButton.disabled)return;saveButton.disabled=true;checked(async()=>{
 const activeBranch=branch, activeId=editing; let image=$("itemImage").value.trim(); const photo=$("itemPhoto")?.files[0];if(image&&!/^(pictures\/[^<>]+|https:\/\/[^<>]+)$/i.test(image))throw Error("Use a pictures/ path or HTTPS URL.");
 const record={branch:activeBranch,name:$("itemName").value.trim(),arabic:$("itemArabic").value.trim(),category:$("itemCategory").value,price:Number($("itemPrice").value).toFixed(3),image,available:$("itemAvailable").checked};
 if(!record.name||!record.arabic)throw Error("Enter both item names.");
 if(photo){status("Uploading photo…");record.image=await client.uploadPhoto(activeBranch,photo);}

 if(activeId!==null){const {branch:ignored,...changes}=record;const updated=await client.api("namaskar_menu_items","branch=eq."+activeBranch+"&product_id=eq."+activeId,{method:"PATCH",body:changes,staff:true,prefer:"return=representation"});if(!updated?.length)throw Error("No item updated. Check access and refresh.");}
 else await client.api("namaskar_menu_items","",{method:"POST",body:record,staff:true,prefer:"return=representation"});
 $("editForm").hidden=true;editing=null;await loadBranch();status("Menu item saved.",true);
}).finally(()=>{saveButton.disabled=false;});};
$("settingsForm").onsubmit=e=>{e.preventDefault();checked(async()=>{const number=$("whatsapp").value.replace(/\D/g,"");if(!/^[1-9]\d{7,14}$/.test(number))throw Error("Enter a valid international number.");const saved=await client.api("namaskar_branches","id=eq."+branch,{method:"PATCH",body:{whatsapp:number},staff:true,prefer:"return=representation"});if(!saved?.length)throw Error("No branch updated. Check your access.");status("Branch WhatsApp number saved.",true);});};
async function loadStaff(){
 const records=await client.api("namaskar_staff","order=email.asc",{staff:true}),root=$("staffRows");root.replaceChildren();
 for(const r of records||[]){const tr=el("tr");tr.append(el("td",r.email),el("td",r.role),el("td",branchName(r.branch)));const act=el("td");if(r.role!=="owner")act.append(btn("Revoke",()=>checked(async()=>{if(!confirm("Revoke access for "+r.email+"?"))return;await client.rpc("namaskar_remove_staff",{p_user:r.user_id},true);await loadStaff();status("Access revoked.",true);})));tr.append(act);root.append(tr);}
}
$("staffForm").onsubmit=e=>{e.preventDefault();checked(async()=>{await client.rpc("namaskar_assign_staff",{p_email:$("staffEmail").value.trim(),p_role:$("staffRole").value,p_branch:$("staffBranch").value},true);$("staffEmail").value="";await loadStaff();status("Access granted.",true);});};
function showUnconnected(){loginStatus("Live staff access needs a Namaskar Supabase connection. Customer ordering still works through WhatsApp.");$("signIn").disabled=true;$("setupLink").hidden=false;}
if(!client.configured){showUnconnected();}
else if(client.session)showDashboard().catch(e=>loginStatus(e.message));
