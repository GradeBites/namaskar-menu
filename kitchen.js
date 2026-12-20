"use strict";
const $=id=>document.getElementById(id), E=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e;};
let data={},seen=new Set(),newIds=new Set(),audio,ringTimer=null,pollTimer=null;
const money=v=>Number(v||0).toFixed(3)+" OMR";
function alertSound(){if(!audio)return;try{const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;osc.frequency.value=850;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);osc.connect(g);g.connect(audio.destination);osc.start(t);osc.stop(t+.45);}catch(e){}}
function ringing(){if(newIds.size&&!ringTimer){alertSound();ringTimer=setInterval(alertSound,2500);}else if(!newIds.size&&ringTimer){clearInterval(ringTimer);ringTimer=null;}}
function render(){const root=$("tickets");root.replaceChildren();const orders=Object.entries(data).sort((a,b)=>Number(b[1].time)-Number(a[1].time));
 if(!orders.length){root.append(E("p","receipt-panel","No orders yet."));return;}
 for(const [id,o] of orders){if(!o||typeof o!=="object")continue;const box=E("article","ticket"+(newIds.has(id)?" new":"")+(o.done?" done":"")),top=E("div","ticket-top");
 top.append(E("strong","",o.type==="order"?"Food order":o.type==="waiter"?"Waiter request":"Bill request"),E("span","kitchen-status",new Date(o.time).toLocaleTimeString("en-GB",{timeZone:"Asia/Muscat",hour:"2-digit",minute:"2-digit"})));
 box.append(top,E("h2","",(o.mode==="car"?"Car: ":"Table: ")+String(o.place||"")),E("p","ticket-note","Customer: "+String(o.name||"")));
 for(const i of Array.isArray(o.items)?o.items:[]){const row=E("div","ticket-row");if(typeof i.image==="string"&&(/^https?:\/\//i.test(i.image)||i.image.startsWith("pictures/"))){const img=E("img");img.src=i.image;img.alt=String(i.name||"Dish");row.append(img);}
 const t=E("div");t.append(E("strong","",String(i.name||"Dish")+" × "+String(i.qty||0)),E("p","kitchen-status",money(Number(i.qty)*Number(i.price))));row.append(t);box.append(row);}
 if(o.note)box.append(E("p","ticket-note","Note: "+String(o.note)));
 if(o.type==="order")box.append(E("h2","","Total: "+money(o.total)));
 if(!o.done){const b=E("button","primary-btn","Acknowledge");b.onclick=()=>ack(id);box.append(b);}root.append(box);}
}
async function ack(id){if(!CONFIG.demoMode){try{const r=await fetch(CONFIG.firebaseUrl.replace(/\/$/,"")+"/orders/"+encodeURIComponent(id)+".json",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({done:true})});if(!r.ok)throw Error("Update failed");}catch(e){$("status").textContent="Could not acknowledge. Check connection.";return;}}
 data[id].done=true;newIds.delete(id);ringing();render();}
async function poll(){try{const r=await fetch(CONFIG.firebaseUrl.replace(/\/$/,"")+'/orders.json?orderBy=%22%24key%22&limitToLast=30',{cache:"no-store"});if(!r.ok)throw Error("Connection failed");data=(await r.json())||{};for(const [id,o] of Object.entries(data)){if(!o?.done&&!seen.has(id))newIds.add(id);if(o?.done)newIds.delete(id);seen.add(id);}for(const id of [...newIds])if(!data[id])newIds.delete(id);$("status").textContent="Connected";render();ringing();}catch(e){$("status").textContent="Offline / not authorized";}}
$("start").addEventListener("click",async()=>{
 try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();}catch(e){}
 if(CONFIG.demoMode){try{await loadPublishedCatalogue();}catch(e){$("status").textContent="Open the menu with Live Server first";return;}$("status").textContent="Demo only";data={demo:{type:"order",mode:"table",name:"Test customer",place:"05",time:Date.now(),items:[{name:MENU[0].name,qty:2,price:MENU[0].price,image:MENU[0].image}],total:MENU[0].price*2,done:false}};newIds=new Set(["demo"]);render();ringing();return;}
 if(!CONFIG.firebaseUrl){$("status").textContent="Add a Firebase configuration first";return;}
 $("start").disabled=true;poll();if(!pollTimer)pollTimer=setInterval(poll,4000);
});
if(CONFIG.demoMode){$("intro").textContent="Preview a sample kitchen order and alert. No live database is connected.";$("start").textContent="Test kitchen alert";}
render();
