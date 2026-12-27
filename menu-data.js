/* NAMASKAR — RESTAURANT SETTINGS. Edit every menu item in index.html. */
const CONFIG = {
  brand: "Namaskar",
  brandAr: "نمسكار",
  demoMode: false, // Actual menu and prices from the supplied Namaskar PDF.
  whatsappNumber: "96872100052", // Default only; each branch has its own number.
  firebaseUrl: "", // Optional. Use authenticated, restricted database rules in production.
  siteUrl: "", // Optional full published folder address (end with /).
  currency: "OMR",
  // LOCATION 1 and LOCATION 2: replace names, photos and details below.
  locations: [
    {
      id: "sohar", whatsapp: "96872100052",
      name: "Namaskar Indian Restaurant – Sohar",
      ar: "مطعم نمسكار الهندي – الفرع صحار",
      address: "9P5Q+3FX, Sohar", addressAr: "9P5Q+3FX، صحار",
      hours: "11 AM - 11 PM", hoursAr: "١١ صباحًا – ١١ مساءً",
      phone: "+968 7210 0052",
      photo: "pictures/Namaskar Indian Restaurant sohar.png",
      map: "https://www.google.com/maps/search/?api=1&query=9P5Q%2B3FX%2C%20Sohar"
    },
    {
      id: "muscat-hills", whatsapp: "96896636330",
      name: "Namaskar Indian Restaurant – Muscat Hills",
      ar: "مطعم نمسكار الهندي – الفرع  مسقط هيلز",
      address: "H7FX+W5R, Muscat", addressAr: "H7FX+W5R,مسقط",
      hours: "11 AM - 11 PM", hoursAr: "١١ صباحًا – ١١ مساءً",
      phone: "+968 9663 6330",
      photo: "pictures/Namaskar Indian Restaurant muscat hills.png",
      map: "https://www.google.com/maps/search/?api=1&query=H7FX%2BW5R%2C%20Muscat"
    }
  ]
};

// The rendered HTML is the single source of truth for the menu.
// Do not re-enter dishes or prices here.
let CATEGORIES = [];
let MENU = [];

function readCatalogue(doc) {
  const categories = [{id:"all", en:"All dishes", ar:"جميع الأطباق"}];
  const products = [];
  const usedIds = new Set();
  const usedCategories = new Set();
  const text = (el, selector) => el.querySelector(selector)?.textContent.trim() || "";
  const list = (el, selector) => Array.from(el.querySelectorAll(selector), li => li.textContent.trim()).filter(Boolean);

  for (const section of doc.querySelectorAll("#menuGrid > [data-category]")) {
    const key = section.dataset.category;
    if (!key || key === "all" || usedCategories.has(key)) throw new Error("Duplicate or invalid category: " + key);
    usedCategories.add(key);
    categories.push({id:key, en:text(section,".category-en"), ar:text(section,".category-ar")});
    for (const card of section.querySelectorAll("article[data-id]")) {
      const id = Number(card.dataset.id);
      if (!Number.isSafeInteger(id) || id<1 || usedIds.has(id)) throw new Error("Duplicate or invalid product ID: " + card.dataset.id);
      usedIds.add(id);
      const rawPrice = text(card,".price-value");
      const price = /^\d+(?:\.\d{1,3})?$/.test(rawPrice) ? Number(rawPrice) : null;
      products.push({
        id, branches:(card.dataset.branches||"sohar muscat-hills").split(/\s+/), category:key, name:text(card,".name-en"), ar:text(card,".name-ar"),
        price, image:card.querySelector(".dish-image")?.getAttribute("src")?.trim() || "",
        desc:text(card,".description-en"), descAr:text(card,".description-ar"),
        ingredients:list(card,".ingredients-en li"), ingredientsAr:list(card,".ingredients-ar li")
      });
    }
  }
  if (!products.length) throw new Error("The HTML menu is empty or could not be read.");
  return {categories, products};
}

function useCatalogue(doc) {
  const data = readCatalogue(doc);
  CATEGORIES = data.categories;
  MENU = data.products;
  return data;
}

// Receipt and optional kitchen view read the exact same index.html on GitHub Pages.
async function loadPublishedCatalogue() {
  const url = new URL("index.html", location.href);
  url.searchParams.set("v","9");
  const response = await fetch(url.href, {cache:"no-store"});
  if (!response.ok) throw new Error("Menu could not be loaded.");
  return useCatalogue(new DOMParser().parseFromString(await response.text(),"text/html"));
}

const categoryFor = p => CATEGORIES.find(c => c.id === p.category);
const imageFor = p => p.image || "";
