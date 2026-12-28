"use strict";
const root=document.getElementById("receiptContent");
const E=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=String(value);return el;};
const money=n=>(n/1000).toFixed(3)+" "+CONFIG.currency;
function decode(token){if(typeof token!=="string"||token.length>150000||!/^[A-Za-z0-9_-]+$/.test(token))throw Error("Invalid link");return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(token.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0))));}
function render(){
 root.replaceChildren();
 try{
  const d=decode(new URLSearchParams(location.search).get("o"));
  if(!Array.isArray(d)||![4,5].includes(d.length)||d[0]!==1||!Number.isFinite(d[1])||!["car","table"].includes(d[2])||!Array.isArray(d[3])||!d[3].length||d[3].length>MENU.length)throw Error("Invalid order");
  const [,time,mode,rows,branch]=d;const date=new Date(time);if(!Number.isFinite(date.getTime()))throw Error("Invalid date");
  const seen=new Set(),ordered=rows.map(row=>{if(!Array.isArray(row)||row.length!==3)throw Error("Invalid item");const [id,q,p]=row,item=MENU.find(x=>x.id===id);if(!item||seen.has(id)||!Number.isSafeInteger(q)||q<1||q>999||!Number.isSafeInteger(p)||p<0||p>100000000)throw Error("Invalid item");seen.add(id);return {item,q,p};});
  let details=null;try{const v=decode(new URLSearchParams(location.hash.slice(1)).get("d"));if(Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(x=>typeof x==="string"))details=v.slice(0,3);}catch(e){}
  if(CONFIG.demoMode)root.append(E("p","notice","Design preview · Sample menu and prices. No live order."));
  const meta=E("div","receipt-panel receipt-meta");
  for(const [title,value] of [["Customer",details?.[0]||"Not included"],["Branch",branch==="sohar"?"Sohar":branch==="muscat-hills"?"Muscat Hills":"Not included"],["Service",mode==="car"?"Car order":"Table order"],[mode==="car"?"Car / plate number":"Table number",details?.[1]||"Not included"],["Time (Oman)",date.toLocaleString("en-GB",{timeZone:"Asia/Muscat",dateStyle:"medium",timeStyle:"short"})]]){
   const el=E("div");el.append(E("small","",title),E("strong","",value));meta.append(el);
  }
  root.append(meta);
  if(!details)root.append(E("p","notice","Customer details are missing; ask for the full link including the part after #."));
  root.append(E("h2","","Ordered products"));
  let amount=0;
  for(const {item,q,p} of ordered){
   amount+=q*p;const card=E("article","receipt-panel receipt-product"+(item.image?"":" no-photo"));if(item.image){const img=E("img");img.src=imageFor(item);img.alt=item.name;card.append(img);}
   const b=E("div");b.append(E("h3","",item.name),E("p","",item.ar));if(item.desc)b.append(E("p","",item.desc));if(item.descAr)b.append(E("p","",item.descAr));if(item.ingredients?.length)b.append(E("p","","Ingredients: "+item.ingredients.join(", ")));if(item.ingredientsAr?.length)b.append(E("p","","المكونات: "+item.ingredientsAr.join("، ")));const price=E("div","receipt-price");price.append(E("span","",q+" × "+money(p)),E("strong","",money(q*p)));b.append(price);card.append(b);root.append(card);
  }
  if(details?.[2]){const n=E("div","receipt-panel");n.append(E("strong","","Additional message"),E("p","receipt-note",details[2]));root.append(n);}
  const sum=E("div","receipt-total");sum.append(E("span","","Order total"),E("strong","",money(amount)));root.append(sum);
  const print=E("button","primary-btn print-button","Print order");print.type="button";print.onclick=()=>window.print();root.append(print,E("p","fine-print","Customer-shared order details. Verify prices and items before preparation."));
 }catch(e){root.replaceChildren(E("p","receipt-panel","Invalid or incomplete order link. Ask the customer to resend the complete link."));}
}
async function initializeReceipt(){
 root.replaceChildren(E("p","receipt-panel","Loading order details…"));
 try{
  let snapshot=null;try{const value=decode(new URLSearchParams(location.hash.slice(1)).get("d"));if(Array.isArray(value)&&Array.isArray(value[3]))snapshot=value[3];}catch{}
  if(snapshot){
   MENU=snapshot.filter(item=>item&&Number.isSafeInteger(item.id)&&typeof item.name==="string"&&typeof item.ar==="string").map(item=>({...item,image:/^(pictures\/[^<>]+|https:\/\/[^<>]+)$/i.test(item.image||"")?item.image:""}));
   if(!MENU.length)throw Error("No saved items");
  }else if(location.protocol==="file:")throw Error("Missing local preview data");
  else await loadPublishedCatalogue();
  render();
 }catch(e){
  root.replaceChildren(E("p","receipt-panel","Could not load the menu for this order. Open the published website or test with VS Code Live Server, and ask for a fresh order link."));
 }
}
initializeReceipt();window.addEventListener("hashchange",initializeReceipt);
