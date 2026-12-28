"use strict";
const $=id=>document.getElementById(id);

// Read menu information directly from the editable product HTML blocks.
useCatalogue(document);
const menuSections = Array.from(document.querySelectorAll("#menuGrid > [data-category]"));
let menuCards = new Map(Array.from(document.querySelectorAll("#menuGrid article[data-id]"), card => [Number(card.dataset.id), card]));
const STATIC_MENU=MENU.slice(), staticCards=new Map(Array.from(menuCards,([id,card])=>[id,card.cloneNode(true)]));
const tr={
  en:{selectBranch:"Select your branch",branchLabel:"Branch",restaurant:"Indian restaurant",locations:"Locations",hero:"A taste of India.",heroDesc:"From fragrant spices to comforting classics, find your favourite dish.",explore:"Explore the menu ↗",demo:"Design preview · Sample menu, prices and illustrative food photography.",ourMenu:"Our menu",chooseDish:"Choose what you’re craving.",search:"Search dishes",noResults:"No dishes match your search.",yourOrder:"Your order",service:"Choose your service",carOrder:"Car order",tableOrder:"Table order",name:"Your name",namePh:"Enter your name",carLabel:"Car number",tableLabel:"Table number",carPh:"Enter your car number",tablePh:"Enter your table number",selection:"Selected items",note:"Additional message",notePh:"e.g. Less spicy, no onions...",total:"Order total",needHelp:"Need a hand?",waiter:"Call a waiter",bill:"Request the bill",ingredients:"Ingredients",addOrder:"Add to order",ourLocations:"Our locations",viewReceipt:"View complete order",sendWhatsapp:"Open WhatsApp",copyLink:"Copy order link",picture:"Save order picture",add:"+ Add",items:"items",each:"each",empty:"No dishes selected yet.",added:"Added to your order.",needItem:"Please add at least one dish.",needName:"Please enter your name.",needPlace:"Please enter your car or table number.",preview:"Preview order",submit:"Submit order via WhatsApp",demoFine:"Sample menu and prices. Verify them before sending a real order.",liveFine:"Open WhatsApp and press Send to submit your order.",ready:"Order ready",previewReady:"Order preview",previewDesc:"This is a sample order. No message has been sent.",sendDesc:"Open WhatsApp, then press Send to confirm your order with the restaurant.",unconfigured:"Restaurant details will be added here.",openMaps:"Open in Maps",copied:"Order link copied.",copyFail:"Could not copy. Open the order page and copy its address.",demoRequest:"Live service requests are not configured.",photoNote:"Order picture saved.",pricePending:"Price to be confirmed"},
  ar:{selectBranch:"اختر الفرع",branchLabel:"الفرع",restaurant:"مطعم هندي",locations:"المواقع",hero:"مذاق الهند.",heroDesc:"من التوابل العطرة إلى الأطباق الكلاسيكية، اختر طبقك المفضل.",explore:"استكشف القائمة ↗",demo:"معاينة التصميم · قائمة وأسعار وصور توضيحية.",ourMenu:"قائمة الطعام",chooseDish:"اختر ما تشتهيه.",search:"ابحث عن طبق",noResults:"لا توجد أطباق مطابقة لبحثك.",yourOrder:"طلبك",service:"اختر طريقة الخدمة",carOrder:"طلب السيارة",tableOrder:"طلب الطاولة",name:"اسمك",namePh:"أدخل اسمك",carLabel:"رقم السيارة",tableLabel:"رقم الطاولة",carPh:"أدخل رقم سيارتك",tablePh:"أدخل رقم طاولتك",selection:"الأصناف المختارة",note:"رسالة إضافية",notePh:"مثلاً: بدون بصل، حار أقل...",total:"إجمالي الطلب",needHelp:"هل تحتاج مساعدة؟",waiter:"استدعاء النادل",bill:"طلب الفاتورة",ingredients:"المكونات",addOrder:"أضف إلى الطلب",ourLocations:"مواقعنا",viewReceipt:"عرض الطلب الكامل",sendWhatsapp:"فتح واتساب",copyLink:"نسخ رابط الطلب",picture:"حفظ صورة الطلب",add:"+ أضف",items:"أصناف",each:"للقطعة",empty:"لم تختر أي أطباق بعد.",added:"تمت الإضافة إلى طلبك.",needItem:"يرجى إضافة طبق واحد على الأقل.",needName:"يرجى إدخال اسمك.",needPlace:"يرجى إدخال رقم السيارة أو الطاولة.",preview:"معاينة الطلب",submit:"إرسال الطلب عبر واتساب",demoFine:"قائمة وأسعار تجريبية. يرجى التحقق منها قبل إرسال طلب فعلي.",liveFine:"افتح واتساب واضغط إرسال لإرسال طلبك.",ready:"طلبك جاهز",previewReady:"معاينة الطلب",previewDesc:"هذا طلب تجريبي. لم يتم إرسال أي رسالة.",sendDesc:"افتح واتساب واضغط إرسال لتأكيد الطلب مع المطعم.",unconfigured:"ستتم إضافة تفاصيل المطعم هنا.",openMaps:"فتح الخريطة",copied:"تم نسخ رابط الطلب.",copyFail:"تعذر النسخ. افتح صفحة الطلب وانسخ عنوانها.",demoRequest:"لم يتم إعداد طلبات الخدمة الفعلية.",photoNote:"تم حفظ صورة الطلب.",pricePending:"السعر قيد التأكيد"}
};
const placeByMode={car:"",table:""};
let lang="en", category="all", mode="car", cart={}, current=null, qty=1, selectedReceipt=null, actionModal=null, toastTimer;
const T=k=>tr[lang][k]||k;
const branchSelect=$("branchSelect");
const branchIds=["sohar","muscat-hills"];
let branch=branchIds.includes(new URLSearchParams(location.search).get("branch"))?new URLSearchParams(location.search).get("branch"):"sohar";
let menuReady=!window.NamaskarBackend?.configured, loadVersion=0;
branchSelect.value=branch;
const branchInfo=(id=branch)=>CONFIG.locations.find(l=>l.id===id);
const branchName=()=>branch==="sohar"?"Sohar":"Muscat Hills";
const branchNameLocal=()=>lang==="ar"?(branch==="sohar"?"صحار":"مسقط هيلز"):branchName();
const available=p=>!!p&&p.branches?.includes(branch);
function branchLabels(){
 branchSelect.options[0].textContent=lang==="ar"?"صحار":"Sohar";
 branchSelect.options[1].textContent=lang==="ar"?"مسقط هيلز":"Muscat Hills";
 $("checkoutBranch").textContent=T("branchLabel")+": "+branchNameLocal();
}
function menuStatus(message){const el=$("liveMenuStatus");el.textContent=message;el.hidden=!message;}
function safeImage(v){v=String(v||"").trim();return /^(pictures\/[^<>]+|https:\/\/[^<>]+)$/i.test(v)?v:"";}
function buildLiveCard(row){
 const id=Number(row.product_id), card=staticCards.get(id)?.cloneNode(true)||document.createElement("article");
 if(!staticCards.has(id)){card.className="food-card compact-card";card.innerHTML='<button class="food-photo" data-action="details" type="button" hidden><img class="dish-image" loading="lazy" alt=""></button><div class="food-body"><button class="dish-name" data-action="details" type="button"><span class="name-en" lang="en"></span><span class="name-ar" lang="ar"></span></button><div class="dish-details"><p class="description-en"></p><p class="description-ar"></p><div class="dish-ingredients" hidden><ul class="ingredients-en"></ul><ul class="ingredients-ar"></ul></div></div><div class="food-bottom"><span class="food-price"><span class="price-value"></span> OMR</span><button class="add-btn" type="button" data-action="add" data-i18n="add">+ Add</button></div></div>';}
 card.dataset.id=String(id);card.dataset.branches=branch;
 card.querySelector(".name-en").textContent=row.name;card.querySelector(".name-ar").textContent=row.arabic;
 card.querySelector(".price-value").textContent=Number(row.price).toFixed(3);
 const img=card.querySelector(".dish-image"),src=safeImage(row.image);if(src)img.src=src;else img.removeAttribute("src");
 img.addEventListener("error",()=>{card.querySelector(".food-photo").hidden=true;card.classList.remove("has-photo");});
 return card;
}
async function syncBranch(){
 const version=++loadVersion;
 if(!window.NamaskarBackend?.configured){MENU=STATIC_MENU.slice();menuReady=true;menuStatus("");applyLang();return;}
 menuReady=false;menuStatus(lang==="ar"?"جاري تحميل قائمة الفرع…":"Loading branch menu…");renderMenu();
 try{
  const [rows,settings]=await Promise.all([NamaskarBackend.api("namaskar_menu_items","branch=eq."+branch+"&available=eq.true&order=product_id.asc"),NamaskarBackend.api("namaskar_branches","id=eq."+branch)]);
  if(version!==loadVersion)return;
  if(!Array.isArray(rows)||!rows.length||!settings?.length||!/^\d{8,15}$/.test(String(settings[0].whatsapp||"")))throw Error("Menu or branch contact is unavailable");
  for(const section of menuSections)section.querySelector(".menu-group-grid").replaceChildren();
  for(const row of rows){const group=menuSections.find(s=>s.dataset.category===row.category);if(group)group.querySelector(".menu-group-grid").append(buildLiveCard(row));}
  useCatalogue(document);menuCards=new Map(Array.from(document.querySelectorAll("#menuGrid article[data-id]"),card=>[Number(card.dataset.id),card]));bindMenu();
  const info=branchInfo();info.whatsapp=settings[0].whatsapp;info.phone="+"+settings[0].whatsapp;
  menuReady=true;menuStatus("");applyLang();
 }catch(e){if(version!==loadVersion)return;menuReady=false;menuStatus(lang==="ar"?"تعذر تحميل القائمة المباشرة. يرجى تحديث الصفحة.":"Live menu unavailable. Refresh before ordering.");renderMenu();}
}
branchSelect.addEventListener("change",()=>{
 const next=branchSelect.value;if(next===branch)return;
 if(Object.keys(cart).length&&!confirm(lang==="ar"?"تغيير الفرع سيؤدي إلى مسح الطلب. متابعة؟":"Changing branch will clear your current order. Continue?")){branchSelect.value=branch;return;}
 branch=next;placeByMode.car="";placeByMode.table="";$("locationNumber").value="";cart={};current=null;selectedReceipt=null;category="all";closeModal();$("search").value="";branchLabels();applyLang();syncBranch();
});
const money=n=>Number(n).toFixed(3)+" "+CONFIG.currency;
const product=id=>MENU.find(p=>p.id===Number(id));
const localized=(p,k,ar)=>lang==="ar"?(p[ar]||p[k]):p[k];
const categoryLabel=p=>categoryFor(p)?.[lang]||"";
const units=n=>Math.round(Number(n)*1000);
const items=()=>Object.entries(cart).filter(([id,q])=>available(product(id))&&q>0).map(([id,q])=>({p:product(id),qty:q,price:units(product(id).price)}));
const total=()=>items().reduce((s,x)=>s+x.qty*x.price,0);
const count=()=>items().reduce((s,x)=>s+x.qty,0);
const waNumber=(id=branch)=>String(branchInfo(id)?.whatsapp||"").replace(/\D/g,"").replace(/^00/,"");
const hasWhatsApp=()=>/^\d{8,15}$/.test(waNumber());
const isLive=()=>!CONFIG.demoMode&&hasWhatsApp();
function E(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;}
function notify(s){$("toast").textContent=s;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2300);}
function button(cls,text,handler,label){const b=E("button",cls,text);b.type="button";if(label)b.setAttribute("aria-label",label);b.addEventListener("click",handler);return b;}
function photo(p,cls){const img=E("img",cls);img.src=imageFor(p);img.alt=localized(p,"name","ar");img.loading="lazy";return img;}
function openModal(id){closeModal();actionModal=$(id);actionModal.hidden=false;document.body.style.overflow="hidden";actionModal.querySelector("button")?.focus();}
function closeModal(){if(actionModal)actionModal.hidden=true;actionModal=null;document.body.style.overflow="";}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModal));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal();}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});
function applyLang(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 document.querySelectorAll("[data-i18n]").forEach(e=>e.textContent=T(e.dataset.i18n));
 document.querySelectorAll("[data-ph]").forEach(e=>e.placeholder=T(e.dataset.ph));
 $("langToggle").textContent=lang==="en"?"العربية":"English";
 $("submitOrder").textContent=T(hasWhatsApp()?"submit":"preview");$("dockLabel").textContent=T(hasWhatsApp()?"submit":"preview");$("finePrint").textContent=T(isLive()?"liveFine":"demoFine");
 $("demoNotice").hidden=!CONFIG.demoMode;
 $("contactWhatsApp").textContent=lang==="ar"?"تواصل مع المطعم عبر واتساب":"Contact restaurant directly on WhatsApp";
 if(hasWhatsApp())$("contactWhatsApp").href=waUrl("");else $("contactWhatsApp").href="#checkout";
 branchLabels();renderMode();renderCategories();renderMenu();renderCart();
}
function renderMode(){
 document.querySelectorAll("[data-mode]").forEach(b=>{const active=b.dataset.mode===mode;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
 const field=$("locationNumber");
 $("locationLabel").textContent=T(mode==="car"?"carLabel":"tableLabel");field.placeholder=T(mode==="car"?"carPh":"tablePh");
 field.inputMode=mode==="table"?"numeric":"text";field.maxLength=mode==="table"?3:30;
 $("serviceHint").textContent=window.NamaskarBackend?.configured&&mode==="table"?(lang==="ar"?"يصل طلبك مباشرة إلى موظفي الفرع.":"Your request goes directly to branch staff."):(lang==="ar"?"يفتح الطلب واتساب للتواصل مع الفرع.":"Requests open WhatsApp to contact the selected branch.");
}
function renderCategories(){const root=$("categoryNav");root.replaceChildren();for(const c of CATEGORIES){if(c.id!=="all"&&!MENU.some(p=>available(p)&&p.category===c.id))continue;const b=button("category-btn"+(category===c.id?" active":""),c[lang],()=>{category=c.id;renderCategories();renderMenu();});b.setAttribute("aria-pressed",String(c.id===category));root.append(b);}}
// Keep all products in HTML. Search and category filters only hide/show them.
function renderMenu(){
 const q=$("search").value.trim().toLocaleLowerCase();
 let visibleCount=0;
 for(const section of menuSections){
  let groupVisible=false;
  for(const card of section.querySelectorAll("article[data-id]")){
   const p=product(card.dataset.id);
   const match=available(p)&&(category==="all"||p.category===category)&&(!q||[p.name,p.ar,p.desc,p.descAr,categoryLabel(p)].join(" ").toLocaleLowerCase().includes(q));
   card.hidden=!match;
   if(!p)continue;
   if(match){groupVisible=true;visibleCount++;}
   const photoBtn=card.querySelector(".food-photo");
   const thumbnail=card.querySelector(".dish-image");
   photoBtn.hidden=!p.image;
   card.classList.toggle("has-photo",!!p.image);
   thumbnail.alt=localized(p,"name","ar");
   photoBtn.setAttribute("aria-label",localized(p,"name","ar"));
   const nameBtn=card.querySelector(".dish-name");
   nameBtn.setAttribute("title",lang==="ar"?"عرض تفاصيل المنتج":"View item details");
   const add=card.querySelector('[data-action="add"]');
   add.textContent=T("add");add.disabled=p.price==null||!menuReady;
   const en=card.querySelector(".description-en"), ar=card.querySelector(".description-ar");
   en.hidden=lang!=="en"||!p.desc;
   ar.hidden=lang!=="ar"||!p.descAr;
   card.querySelector(".dish-details").hidden=!(lang==="ar"?p.descAr:p.desc);
  }
  section.hidden=!groupVisible;
 }
 $("emptySearch").hidden=visibleCount>0;
}

function bindMenu(){
 for(const [id,card] of menuCards){
  card.querySelectorAll('[data-action="details"]').forEach(btn=>btn.addEventListener("click",()=>openProduct(id)));
  card.querySelector('[data-action="add"]').addEventListener("click",()=>addToCart(id,1));
 }
}
bindMenu();
function addToCart(id,q){const p=product(id);if(!available(p)||p.price==null||!menuReady)return;cart[id]=Math.min(999,(cart[id]||0)+q);renderCart();notify(T("added"));}
function openProduct(id){
 current=product(id);qty=1;if(!available(current)||!menuReady)return;
 $("pmPhoto").hidden=!current.image;$("pmPhoto").replaceChildren(...(current.image?[photo(current)]:[]));$("pmName").textContent=localized(current,"name","ar");$("pmAr").textContent=lang==="ar"?current.name:current.ar;$("pmDesc").textContent=localized(current,"desc","descAr");
 $("pmDesc").hidden=!localized(current,"desc","descAr");const ing=localized(current,"ingredients","ingredientsAr")||[];$("pmIngredientsTitle").hidden=!ing.length;$("pmIng").hidden=!ing.length;$("pmIng").replaceChildren(...ing.map(s=>E("li","",s)));
 $("pmPrice").textContent=current.price==null?T("pricePending"):money(current.price);$("pmQty").textContent=qty;$("pmAdd").disabled=current.price==null||!menuReady;openModal("productModal");
}
$("pmMinus").addEventListener("click",()=>{$("pmQty").textContent=qty=Math.max(1,qty-1);});
$("pmPlus").addEventListener("click",()=>{$("pmQty").textContent=qty=Math.min(999,qty+1);});
$("pmAdd").addEventListener("click",()=>{if(current)addToCart(current.id,qty);closeModal();});
function renderCart(){
 $("headerCount").textContent=count();$("cartCount").textContent=count()+" "+T("items");$("cartTotal").textContent=money(total()/1000);$("dockTotal").textContent=money(total()/1000);$("dockCount").textContent=count()+" "+T("items");
 const root=$("cartItems");root.replaceChildren();
 if(!count()){root.append(E("p","empty-state",T("empty")));return;}
 for(const {p,qty:q,price} of items()){
  const row=E("div","cart-line"),cl=E("div","cart-main"),text=E("div");text.append(E("strong","",localized(p,"name","ar")),E("small","",money(price/1000)+" "+T("each")));if(p.image)cl.append(photo(p,"cart-thumb"));cl.append(text);
  const controls=E("div","qty-controls");
  controls.append(button("","−",()=>{cart[p.id]--;if(cart[p.id]<=0)delete cart[p.id];renderCart();},"Remove one"),E("b","",q),button("","+",()=>{cart[p.id]=Math.min(999,cart[p.id]+1);renderCart();},"Add one"));
  row.append(cl,controls);root.append(row);
 }
}
// Location cards always have space for a real restaurant photo.
function renderLocations(){
 const root=$("locList");root.replaceChildren();
 for(const l of CONFIG.locations){
  const card=E("article","loc-card");
  const frame=E("div","loc-photo");
  const placeholder=E("span","loc-photo-placeholder",lang==="ar"?"صورة الفرع":"Location photo");
  frame.append(placeholder);
  if(l.photo){
   const im=E("img");
   im.alt=localized(l,"name","ar");
   im.hidden=true;
   im.addEventListener("load",()=>{im.hidden=false;placeholder.hidden=true;});
   im.addEventListener("error",()=>{im.hidden=true;placeholder.hidden=false;});
   frame.append(im);
   im.src=l.photo;
  }
  card.append(frame,E("h3","",localized(l,"name","ar")));
  const address=localized(l,"address","addressAr"),hours=localized(l,"hours","hoursAr");
  if(address){
   const row=E("p","loc-detail");
   row.append(E("strong","",lang==="ar"?"العنوان: ":"Address: "),document.createTextNode(address));
   card.append(row);
  }
  if(hours){
   const row=E("p","loc-detail");
   row.append(E("strong","",lang==="ar"?"ساعات العمل: ":"Opening hours: "),document.createTextNode(hours));
   card.append(row);
  }
  if(l.phone){
   const row=E("p","loc-detail");
   const a=E("a","loc-phone",l.phone);
   a.href="tel:"+l.phone.replace(/[^\d+]/g,"");
   a.dir="ltr";
   row.append(E("strong","",lang==="ar"?"الهاتف: ":"Phone: "),a);
   card.append(row);
  }
  if(!address&&!hours&&!l.phone&&!l.map)card.append(E("p","",T("unconfigured")));
  if(l.map&&/^https?:\/\//i.test(l.map)){
   const a=E("a","secondary-btn loc-map",T("openMaps"));
   a.href=l.map;a.target="_blank";a.rel="noopener";
   card.append(a);
  }
  root.append(card);
 }
 openModal("locModal");
}
$("locBtn").addEventListener("click",renderLocations);$("footerLoc").addEventListener("click",renderLocations);
$("langToggle").addEventListener("click",()=>{lang=lang==="en"?"ar":"en";applyLang();});
$("search").addEventListener("input",renderMenu);
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{const next=b.dataset.mode;if(next===mode)return;placeByMode[mode]=$("locationNumber").value;mode=next;$("locationNumber").value=placeByMode[mode];renderMode();}));
function checkInfo(){
 if(!$("customerName").value.trim()){notify(T("needName"));$("customerName").focus();return false;}
 if(!$("locationNumber").value.trim()){notify(T("needPlace"));$("locationNumber").focus();return false;}
 return true;
}
const encode=value=>btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)),b=>String.fromCharCode(b)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function snapshot(){
 return {time:Date.now(),branch,mode,name:$("customerName").value.trim(),place:$("locationNumber").value.trim(),note:$("customerNote").value.trim(),rows:items().map(x=>[x.p.id,x.qty,x.price]),amount:total()};
}
function receiptURL(o){
 const url=new URL("order.html",CONFIG.siteUrl||location.href);
 url.searchParams.set("o",encode([1,o.time,o.mode,o.rows,o.branch]));
 // GitHub Pages receipts read index.html. A local file preview cannot fetch
 // local HTML in some browsers, so include a snapshot of just the selected dishes.
 const details=[o.name,o.place,o.note];
 details.push(o.rows.map(row=>{const p=product(row[0]);return {id:p.id,name:p.name,ar:p.ar,image:p.image,desc:p.desc,descAr:p.descAr};}));
 url.hash="d="+encode(details);
 return url.href;
}
function orderMessage(o,link){
 const lines=[CONFIG.demoMode?"NAMASKAR — TEST ORDER (sample menu and prices)":"NAMASKAR — NEW FOOD ORDER",
  "Branch: "+(o.branch==="sohar"?"Sohar":"Muscat Hills"),o.mode==="car"?"Car order":"Table order",
  "Customer: "+o.name,(o.mode==="car"?"Car: ":"Table: ")+o.place,""];
 o.rows.forEach(([id,q,p])=>lines.push(product(id).name+" × "+q+" — "+money(q*p/1000)));
 lines.push("","Items: "+o.rows.reduce((s,r)=>s+r[1],0),"Total: "+money(o.amount/1000));
 if(o.note)lines.push("Note: "+o.note);
 if(!link)return lines.join("\n");
 const receiptAddress=new URL(link);
 const localTest=/^(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|\[::1\])/i.test(receiptAddress.hostname);
 if(/^https?:/.test(link)&&!localTest)lines.push("","View complete order (images & details):",link);
 return lines.join("\n");
}
function waUrl(msg,id=branch){
 const number=waNumber(id);if(!/^\d{8,15}$/.test(number))throw Error("Branch WhatsApp is unavailable.");
 return "https://wa.me/"+number+(msg?"?text="+encodeURIComponent(msg):"");
}
// Keep click-to-chat URLs compact. Always preserve the complete text and receipt
// in the on-page checkout, even if a browser or WhatsApp cannot prefill a long order.
const WA_DRAFT_URL_BUDGET=2000;
function alternativeWhatsAppUrl(draft,id){
 const number=waNumber(id);if(!/^\d{8,15}$/.test(number))throw Error("Branch WhatsApp is unavailable.");
 const message=draft.manual?"":draft.message;
 const query="phone="+number+(message?"&text="+encodeURIComponent(message):"");
 return (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")?"whatsapp://send?":"https://web.whatsapp.com/send?")+query;
}
function whatsappDraft(o){
 const link=receiptURL(o),full=orderMessage(o,link),plain=orderMessage(o,"");
 const fullUrl=waUrl(full,o.branch),plainUrl=waUrl(plain,o.branch);
 if(fullUrl.length<=WA_DRAFT_URL_BUDGET)return {url:fullUrl,full,message:full,manual:false,receiptSeparate:false};
 if(plainUrl.length<=WA_DRAFT_URL_BUDGET)return {url:plainUrl,full,message:plain,manual:false,receiptSeparate:true};
 return {url:waUrl("",o.branch),full,message:full,manual:true,receiptSeparate:false};
}
async function postToKitchen(type,o){
 if(!isLive()||!CONFIG.firebaseUrl)return;
 const payload={type,name:o.name,place:o.place,mode:o.mode,note:o.note,time:o.time,total:type==="order"?o.amount/1000:0,done:false,
  items:type==="order"?o.rows.map(([id,q,p])=>{const item=product(id);return {name:item.name,qty:q,price:p/1000,image:imageFor(item)?new URL(imageFor(item),location.href).href:""};}):[]};
 try{const r=await fetch(CONFIG.firebaseUrl.replace(/\/$/,"")+"/orders.json",{method:"POST",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});if(!r.ok)notify("Kitchen sync unavailable.");}catch(e){notify("Kitchen sync unavailable.");}
}
function checkoutError(message){
 const node=$("checkoutError");
 node.textContent=message;node.hidden=!message;
 if(message)notify(message);
}
function validTableNumber(value){return /^\d{1,3}$/.test(value)&&Number(value)>=1&&Number(value)<=100;}
function locationError(){const value=$("locationNumber").value.trim();if(!value)return T("needPlace");if(mode==="table"&&!validTableNumber(value))return lang==="ar"?"أدخل رقم طاولة من ١ إلى ١٠٠":"Enter a table number from 1 to 100.";return "";}
function readySnapshot(){
 checkoutError("");
 if(!menuReady){checkoutError(lang==="ar"?"يرجى تحديث القائمة":"Live menu is not ready. Please refresh.");return null;}
 if(!count()){checkoutError(T("needItem"));document.getElementById("menu")?.scrollIntoView({behavior:"smooth"});return null;}
 if(!$("customerName").value.trim()){checkoutError(T("needName"));$("customerName").focus();return null;}
 const missing=locationError();if(missing){checkoutError(missing);$("locationNumber").focus();return null;}
 return snapshot();
}
function prepareOrderPreview(o,draft=hasWhatsApp()?whatsappDraft(o):null){
 selectedReceipt=o;const link=receiptURL(o);
 $("sendTitle").textContent=T(isLive()?"ready":"previewReady");
 $("sendDesc").textContent=T(hasWhatsApp()?"sendDesc":"previewDesc");
 $("orderPreview").replaceChildren(E("div","total-row",branchNameLocal()+" · "+money(o.amount/1000)));
 $("receiptLink").href=link;$("sendLink").hidden=!draft;$("sendAlternate").hidden=!draft;
 $("orderMessageText").value=draft?.full||orderMessage(o,link);
 $("orderMessageLabel").textContent=lang==="ar"?"نص الطلب الكامل":"Complete order message";
 $("copyOrderText").hidden=!draft;
 $("sendLink").textContent=T("sendWhatsapp");
 if(draft){
  $("sendLink").href=draft.url;
  $("sendAlternate").href=alternativeWhatsAppUrl(draft,o.branch);
  $("sendAlternate").textContent=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")?(lang==="ar"?"فتح تطبيق واتساب":"Open WhatsApp app instead"):(lang==="ar"?"فتح واتساب ويب":"Open WhatsApp Web instead");
  if(draft.manual){$("sendLink").textContent=lang==="ar"?"افتح واتساب والصق الطلب":"Open WhatsApp and paste order";
   $("sendDesc").textContent=lang==="ar"?"الطلب طويل. انسخ نص الطلب أولاً، ثم افتح واتساب والصقه واضغط إرسال.":"This order is too long for automatic prefill. Copy the complete order below, open WhatsApp, paste it and press Send.";}
  else if(draft.receiptSeparate)$("sendDesc").textContent=lang==="ar"?"سيفتح واتساب بنص طلبك. يمكنك نسخ رابط التفاصيل وإرساله أيضاً. اضغط إرسال في واتساب.":"WhatsApp will open with every order item and total. The photo receipt is available separately below. Press Send in WhatsApp.";
 }
 $("copyOrderText").textContent=lang==="ar"?"نسخ نص الطلب":"Copy order text";
 $("receiptLink").hidden=false;$("copyLink").hidden=false;$("sendPicture").hidden=false;
 openModal("sendModal");
}
// One click routes straight to the appropriate WhatsApp client. Keep the
// separate "View complete order" button for receipts and recovery.
function directOrderUrl(draft,id){
 const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")||(/Macintosh/i.test(navigator.userAgent||"")&&navigator.maxTouchPoints>1);
 return mobile?draft.url:alternativeWhatsAppUrl(draft,id);
}
function submitDirect(event){
 event.preventDefault();
 const o=readySnapshot();
 if(!o)return;
 if(!hasWhatsApp()){prepareOrderPreview(o);return;}
 const draft=whatsappDraft(o);
 // Do not open a preview/confirmation modal before the normal handoff.
 // A very long order is the sole exception: never launch a blank chat as
 // though a full order were already filled in.
 if(draft.manual){prepareOrderPreview(o,draft);return;}
 try{window.location.assign(directOrderUrl(draft,o.branch));}
 catch{prepareOrderPreview(o,draft);notify(lang==="ar"?"استخدم زر فتح واتساب":"Use Open WhatsApp or the alternate link in the order preview.");}
}
$("submitOrder").addEventListener("click",submitDirect);
$("dockSubmit").addEventListener("click",submitDirect);
$("previewOrder").addEventListener("click",()=>{const o=readySnapshot();if(o)prepareOrderPreview(o);});
$("copyOrderText").addEventListener("click",async()=>{
 if(!selectedReceipt)return;
 const field=$("orderMessageText");let copied=false;
 try{await navigator.clipboard.writeText(field.value);copied=true;}catch{
  field.focus();field.select();try{copied=document.execCommand("copy");}catch{}
 }
 notify(copied?(lang==="ar"?"تم نسخ الطلب":"Order copied. Paste it into WhatsApp and press Send."):(lang==="ar"?"حدد النص وانسخه يدوياً":"Select and copy the visible order text manually."));
});
$("copyLink").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("receiptLink").href);notify(T("copied"));}catch(e){notify(T("copyFail"));}});
async function serviceRequest(type){
 if(!menuReady){notify(lang==="ar"?"القائمة غير متاحة":"Refresh the live menu first.");return;}
 if(!isLive()){notify(T("demoRequest"));return;}
 const missing=locationError();if(missing){notify(missing);$("locationNumber").focus();return;}
 const place=$("locationNumber").value.trim(),label=type==="waiter"?"WAITER REQUEST":"BILL REQUEST";
 if(window.NamaskarBackend?.configured&&mode==="table"){
  const table=Number(place);
  try{const result=await NamaskarBackend.rpc("namaskar_request_service",{p_branch:branch,p_table:table,p_kind:type});notify(result==="duplicate"?(lang==="ar"?"تم إرسال الطلب بالفعل":"Request already active."):(lang==="ar"?"تم إرسال الطلب إلى الموظفين":"Request sent to branch staff."));return;}
  catch(e){notify(lang==="ar"?"تعذر الاتصال. يرجى المحاولة مجدداً":"Live request failed. Please try again or contact staff.");return;}
 }
 const text=["NAMASKAR — "+label,"Branch: "+branchName(),(mode==="car"?"Car":"Table")+": "+place,"Time: "+new Date().toLocaleString("en-GB",{timeZone:"Asia/Muscat"})].join("\n");
 window.location.href=waUrl(text);
}
$("waiterCall").addEventListener("click",()=>serviceRequest("waiter"));$("billRequest").addEventListener("click",()=>serviceRequest("bill"));
function loadImage(src){if(!src)return Promise.resolve(null);return new Promise(resolve=>{const i=new Image();if(/^https:\/\//i.test(src))i.crossOrigin="anonymous";const timer=setTimeout(()=>resolve(null),6000);i.onload=()=>{clearTimeout(timer);resolve(i);};i.onerror=()=>{clearTimeout(timer);resolve(null);};i.src=src;});}
$("sendPicture").addEventListener("click",async()=>{
 if(!selectedReceipt)return;const o=selectedReceipt,rows=o.rows;
 const canvas=document.createElement("canvas");canvas.width=920;canvas.height=330+rows.length*145+(o.note?140:65);const c=canvas.getContext("2d");if(!c)return;
 c.fillStyle="#f7f2e9";c.fillRect(0,0,canvas.width,canvas.height);
 c.fillStyle="#16372c";c.fillRect(0,0,920,125);c.fillStyle="#fff7e8";c.font="bold 52px Georgia";c.fillText("namaskar.",40,74);
 c.fillStyle="#16372c";c.font="bold 28px Arial";c.fillText((o.mode==="car"?"Car: ":"Table: ")+o.place,40,170);c.font="25px Arial";c.fillText("Customer: "+o.name,40,211);
 c.fillText(new Date(o.time).toLocaleString("en-GB",{timeZone:"Asia/Muscat"}),40,249);
 const imgs=await Promise.all(rows.map(([id])=>loadImage(imageFor(product(id)))));
 rows.forEach(([id,q,p],i)=>{const y=280+i*145;const im=imgs[i];if(im){const k=Math.min(120/im.naturalWidth,110/im.naturalHeight);c.drawImage(im,40+(120-im.naturalWidth*k)/2,y,im.naturalWidth*k,im.naturalHeight*k);}c.fillStyle="#16372c";c.font="bold 28px Arial";c.fillText(product(id).name.slice(0,40),im?180:40,y+40);c.font="25px Arial";c.fillText(q+" × "+money(p/1000)+"    "+money(p*q/1000),im?180:40,y+88);});
 const end=280+rows.length*145;c.fillStyle="#16372c";c.font="bold 38px Arial";c.fillText("Total: "+money(o.amount/1000),40,end+45);
 if(o.note){c.font="23px Arial";const noteLines=o.note.match(/.{1,65}(?:\s|$)|.{1,65}/gu)||[];noteLines.slice(0,3).forEach((line,i)=>c.fillText((i===0?"Note: ":"")+line,40,end+83+i*25));}
 try{canvas.toBlob(blob=>{if(!blob){notify(lang==="ar"?"تعذر حفظ الصورة":"Could not save picture.");return;}const a=E("a");a.href=URL.createObjectURL(blob);a.download="namaskar-order.jpg";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);notify(T("photoNote"));},"image/jpeg",.94);}catch{notify(lang==="ar"?"تعذر حفظ الصورة":"Could not save picture. Use View complete order instead.");}
});
applyLang();syncBranch();
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>r.update()).catch(()=>{});
