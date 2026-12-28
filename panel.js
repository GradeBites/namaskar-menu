"use strict";
const $=id=>document.getElementById(id);
const client=window.NamaskarBackend;
const page=document.body.dataset.panel;
const categories={salads:"Salads / Chaat",starters:"Starters",main:"Main Course",biryani:"Biryani",yoghurt:"Yoghurt",sides:"Sides",dessert:"Desserts",drinks:"Beverages",soup:"Soup"};
const branchName=id=>id==="sohar"?"Sohar":id==="muscat-hills"?"Muscat Hills":"All branches";
let staff=null,branch="sohar",rows=[],editing=null,timer=null,polling=false,loadCounter=0,seen=new Set(),audioCtx=null,soundEnabled=false;
let voiceBuffer=null,pendingRequests=[],alertQueue=[],alertGeneration=0,draining=false;
const activeAudio=new Set();
// The voice sprite contains offline-generated English announcements for tables 1–100.
const VOICE_CLIPS={"1":[0,1.431188],"2":[1.431188,1.404438],"3":[2.835625,1.53225],"4":[4.367875,1.33775],"5":[5.705625,1.54],"6":[7.245625,1.393188],"7":[8.638813,1.51425],"8":[10.153063,1.208],"9":[11.361062,1.653875],"10":[13.014938,1.404438],"11":[14.419375,1.620875],"12":[16.04025,1.532188],"13":[17.572437,1.607],"14":[19.179437,1.755625],"15":[20.935063,1.669437],"16":[22.6045,1.79],"17":[24.3945,1.8365],"18":[26.231,1.585562],"19":[27.816562,1.904375],"20":[29.720938,1.621063],"21":[31.342,1.73825],"22":[33.08025,1.854625],"23":[34.934875,1.925],"24":[36.859875,1.763187],"25":[38.623063,1.930813],"26":[40.553875,1.83775],"27":[42.391625,1.976312],"28":[44.367937,1.711937],"29":[46.079875,2.034687],"30":[48.114562,1.40225],"31":[49.516813,1.652],"32":[51.168813,1.714625],"33":[52.883437,1.753437],"34":[54.636875,1.614688],"35":[56.251562,1.781375],"36":[58.032938,1.68775],"37":[59.720687,1.819],"38":[61.539687,1.532188],"39":[63.071875,1.8795],"40":[64.951375,1.5365],"41":[66.487875,1.73825],"42":[68.226125,1.836062],"43":[70.062187,1.925],"44":[71.987188,1.763187],"45":[73.750375,1.930813],"46":[75.681187,1.83275],"47":[77.513937,1.93],"48":[79.443938,1.711937],"49":[81.155875,2.026562],"50":[83.182438,1.532563],"51":[84.715,1.755625],"52":[86.470625,1.854625],"53":[88.32525,1.928625],"54":[90.253875,1.76675],"55":[92.020625,1.938187],"56":[93.958812,1.83775],"57":[95.796562,1.931875],"58":[97.728437,1.778812],"59":[99.50725,2.035125],"60":[101.542375,1.73475],"61":[103.277125,1.852562],"62":[105.129688,1.976063],"63":[107.10575,2.029625],"64":[109.135375,1.869063],"65":[111.004437,2.0355],"66":[113.039937,1.93775],"67":[114.977688,2.03575],"68":[117.013437,1.827438],"69":[118.840875,2.139625],"70":[120.9805,1.661437],"71":[122.641937,1.8445],"72":[124.486437,1.973875],"73":[126.460313,2.068938],"74":[128.52925,1.9085],"75":[130.43775,2.077062],"76":[132.514813,1.92775],"77":[134.442563,1.992188],"78":[136.43475,1.805187],"79":[138.239937,2.078438],"80":[140.318375,1.336563],"81":[141.654937,1.57025],"82":[143.225188,1.66925],"83":[144.894438,1.73475],"84":[146.629188,1.577375],"85":[148.206562,1.744625],"86":[149.951188,1.64775],"87":[151.598938,1.737437],"88":[153.336375,1.525187],"89":[154.861562,1.836437],"90":[156.698,1.672937],"91":[158.370937,1.898875],"92":[160.269813,1.99325],"93":[162.263062,2.068938],"94":[164.332,1.904875],"95":[166.236875,2.068563],"96":[168.305438,1.97275],"97":[170.278188,2.0705],"98":[172.348688,1.843312],"99":[174.192,2.16475],"100":[176.35675,1.769125],"waiter":[178.125875,1.283875],"bill":[179.40975,1.2295],"test":[180.63925,2.34],"sample":[182.97925,3.379688]};
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function btn(text,fn,cls="secondary"){const x=el("button",text,cls);x.type="button";x.onclick=fn;return x;}
function status(text,ok=false){$("status").textContent=text;$("status").className="status"+(ok?" success":"");}
function loginStatus(text){$("loginStatus").textContent=text;}
function canEdit(){return staff&&["owner","admin"].includes(staff.role)&&page!=="waiter";}
async function checked(fn){try{await fn();}catch(e){status(e.message||"Request failed");}}
// Bell and voice share one unlocked Web Audio context, so announcements
// don't depend on browser text-to-speech voices or a network speech service.
function soundStatus(message){$("soundStatus").textContent=message;}
function trackAudio(node){activeAudio.add(node);node.onended=()=>activeAudio.delete(node);return node;}
function cancelAnnouncements(){
 alertGeneration++;alertQueue=[];draining=false;
 for(const source of activeAudio){try{source.stop();}catch{}}
 activeAudio.clear();
}
function beep(now){
 for(const offset of [0,.42])for(const [freq,amp,decay] of [[946,.075,.85],[1668,.045,.60],[2519,.035,.40],[3475,.012,.26]]){
  const o=trackAudio(audioCtx.createOscillator()),g=audioCtx.createGain(),t=now+offset;
  o.type="sine";o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+decay);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+decay+.02);
 }
}
async function loadVoice(){
 if(voiceBuffer)return;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch("waiter-voice.mp3?v=15",{signal:controller.signal});
  if(!response.ok)throw Error("Voice sound file unavailable");
  const decoded=await audioCtx.decodeAudioData(await response.arrayBuffer());
  const [start,length]=VOICE_CLIPS.sample;
  if(decoded.duration<start+length-.12)throw Error("Voice sound file incomplete");
  voiceBuffer=decoded;
 }finally{clearTimeout(timer);}
}
function playAlert(keys,generation){
 return new Promise((resolve,reject)=>{
  if(!soundEnabled||generation!==alertGeneration){resolve();return;}
  let last=null,timeout=null;
  const finish=()=>{if(timeout!==null)clearTimeout(timeout);resolve();};
  try{
   if(!voiceBuffer||audioCtx.state!=="running")throw Error("Audio is paused");
   const now=audioCtx.currentTime+.04;
   beep(now);
   let at=now+1.42;
   for(const key of keys){
    const clip=VOICE_CLIPS[key];if(!clip)throw Error("Unknown announcement");
    const [offset,duration]=clip,source=trackAudio(audioCtx.createBufferSource());
    source.buffer=voiceBuffer;source.connect(audioCtx.destination);
    source.start(at,offset,duration);at+=duration+.06;last=source;
   }
   if(!last){finish();return;}
   last.onended=()=>{activeAudio.delete(last);finish();};
   timeout=setTimeout(()=>{try{last.stop();}catch{}finish();},Math.max(1000,(at-audioCtx.currentTime+2)*1000));
  }catch(error){if(timeout!==null)clearTimeout(timeout);reject(error);}
 });
}
async function drainAlerts(){
 if(draining||!soundEnabled||!voiceBuffer)return;
 if(audioCtx.state!=="running"){soundStatus("Audio paused. Disable and enable bell & voice again, and keep this tab open.");return;}
 const generation=alertGeneration;draining=true;
 try{
  while(soundEnabled&&generation===alertGeneration&&alertQueue.length){
   const next=alertQueue.shift();
   await playAlert(next.keys,generation);
  }
 }catch(error){if(generation===alertGeneration){soundStatus("Could not play announcement. Disable and enable bell & voice again.");cancelAnnouncements();}}
 finally{if(generation===alertGeneration)draining=false;}
}
function queueRequests(list){
 if(!soundEnabled)return;
 for(const r of list){
  const table=Number(r.table_number);
  if(!Number.isInteger(table)||table<1||table>100||!["waiter","bill"].includes(r.kind))continue;
  if(alertQueue.some(alert=>alert.id===r.id))continue;
  alertQueue.push({id:r.id,keys:[String(table),r.kind]});
 }
 drainAlerts();
}
function queueTest(key){if(!soundEnabled)return;alertQueue.push({id:null,keys:[key]});drainAlerts();}
function setSoundButton(on){
 $("soundLabel").textContent=on?"Bell & voice enabled":"Enable bell & voice";
 $("sound").setAttribute("aria-pressed",String(on));$("soundTest").disabled=!on;
}
$("sound").onclick=async()=>{
 if(soundEnabled){soundEnabled=false;cancelAnnouncements();setSoundButton(false);soundStatus("Sound off. Enable bell & voice to hear table requests.");return;}
 const button=$("sound");button.disabled=true;soundStatus("Loading bell and voice announcements…");
 try{
  audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
  await audioCtx.resume();await loadVoice();
  soundEnabled=true;setSoundButton(true);soundStatus("Sound enabled. Keep this dashboard open to hear new calls.");
  queueTest("test");queueRequests(pendingRequests);
 }catch(error){soundEnabled=false;cancelAnnouncements();setSoundButton(false);soundStatus("Voice audio could not load. Tap Enable bell & voice to retry; check browser audio and website connection.");}
 finally{button.disabled=false;}
};
$("soundTest").onclick=()=>queueTest("sample");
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
$("logout").onclick=async()=>{clearInterval(timer);soundEnabled=false;cancelAnnouncements();try{await client.signOut();}catch{}location.reload();};
$("branch").onchange=()=>{branch=$("branch").value;seen.clear();pendingRequests=[];cancelAnnouncements();$("requestCount").textContent="—";$("requestList").replaceChildren(el("p","Loading branch requests…","empty"));$("queueUpdated").textContent="Loading…";$("queueScope").textContent=branchName(branch)+" · Auto-refresh every 5 seconds";editing=null;$("editForm").hidden=true;checked(loadBranch);};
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
  const newRows=(list||[]).filter(r=>!seen.has(r.id));pendingRequests=list||[];seen=new Set(pendingRequests.map(r=>r.id));
   alertQueue=alertQueue.filter(alert=>alert.id===null||seen.has(alert.id));queueRequests(newRows);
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
