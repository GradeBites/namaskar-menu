NAMASKAR INDIAN RESTAURANT — EDITABLE HTML MENU
==============================================
Version 8 | 77 dishes | 8 categories | 20 actual product photos

START HERE
----------
1. Extract this ZIP into a folder.
2. Open that folder in VS Code or Dreamweaver.
3. Open index.html. ALL category and product content is now written as HTML.
4. Use Live Server (or the published GitHub Pages site) to test ordering.
5. Upload the entire extracted folder CONTENTS to your existing GitHub Pages
   repository, replacing the previous files. Commit and wait for deployment.
   Use a private browser window to bypass earlier cache versions.

WHAT TO EDIT
------------
index.html      : Every category, product photo, name, price and description.
Style.css       : Colours, sizes, layout and the green logo size.
menu-data.js    : WhatsApp number, location details, settings; reads index.html.
app.js          : Cart, search, language, product popup and WhatsApp functions.
order.html      : Shared receipt page.
receipt.js      : Reads menu from index.html, displays exact ordered products.
pictures/       : All product photo files, Namaskar logo and banner.
sw.js           : Offline cache. Current version: 8.
kitchen.html/js : Optional kitchen screen (requires a securely configured database).

STEP 1 — LOGO
-------------
Find "BRAND LOGO" in index.html:
  <img class="brand-logo" src="pictures/namaskar-logo.png" alt="Namaskar">

The green logo is extracted from your original menu PDF. Replace this PNG if
you have an official transparent logo file. In Style.css search ".brand-logo".
Its desktop width is 168px and its phone width is 112px.

STEP 2 — FIND A CATEGORY
------------------------
Open index.html and search for CATEGORY 01, CATEGORY 02, etc.
  01 BIRYANI      02 MAIN COURSE   03 YOGHURT     04 STARTERS
  05 DRINKS       06 SIDES         07 SOUP        08 DESSERT

Every category starts with:
  <section class="menu-group" data-category="biryani">
and ends with </section>. It has a bilingual heading and a product grid.
The category navigation is built automatically from these HTML sections.

STEP 3 — CHANGE A PRODUCT
-------------------------
Search for its name in index.html. Each dish is one labelled <article> block.

A. Photo
   <img class="dish-image" src="pictures/chicken-biryani.webp" alt="Chicken Biryani" loading="lazy">
   Put the image in the pictures folder. The path is case-sensitive on GitHub.
   If the existing img tag has no src, add src="pictures/your-photo.webp".
   The website automatically shows that photo once the src is present.

B. Names
   <span class="name-en" lang="en">Chicken Biryani</span>
   <span class="name-ar" lang="ar">برياني دجاج</span>

C. Price
   <span class="food-price"><span class="price-value">2.900</span> OMR</span>
   Change ONLY the number inside price-value. Use three decimal places.

D. Details and ingredients
   <div class="dish-details">
     <p class="description-en" lang="en"></p>
     <p class="description-ar" lang="ar"></p>
     <div class="dish-ingredients" hidden>
       <ul class="ingredients-en"></ul>
       <ul class="ingredients-ar"></ul>
     </div>
   </div>

   Type verified descriptions inside the p tags. To add ingredients, put
   <li>Ingredient name</li> inside the appropriate ul tag.
   Do not add unverified ingredients or allergens. The website hides blank
   details. Customers can tap a dish name or picture to see its details.

STEP 4 — ADD A NEW DISH
----------------------
Copy a COMPLETE article block in its category (from <article> to </article>).
Change its data-id to a new unique number (80 or above), names, photo, price,
description and ingredients. Do not reuse or change old product IDs because
shared receipts reference them. No edits to menu-data.js are necessary.
If you add a new category, copy a full section and give data-category a new
unique key, then change the heading and add its dishes. Filters update automatically.

STEP 5 — RESTAURANT CONTACT AND LOCATION
----------------------------------------
Open menu-data.js and edit CONFIG:
  whatsappNumber: "96872803556"
  locations: [ ... ]
The number uses digits only, with Oman country code 968. Add verified location
address, opening hours, branch picture and Google Maps link in locations.
Existing order links use the site's public URL by default.

STEP 6 — TEST YOUR ORDER
-----------------------
Select an item, choose car/table service, enter name and car/table number, and
tap Submit Order via WhatsApp. WhatsApp opens a prefilled message to the
restaurant. The customer must press Send. The one receipt link shows ordered
items, quantities, prices, available photos, descriptions and ingredients.
Hosted receipt pages read index.html directly. Local file previews include
only the selected menu data; local WhatsApp messages do not include a link
that would be inaccessible on the restaurant phone.

IMPORTANT
---------
- Category art/icon images were removed. Only actual product photos are shown.
- The menu keeps the existing PDF prices. The original 3 price differences
  (Chicken Biryani, Special Salad and Vimto Mojito) remain unresolved.
- Descriptions and ingredients are intentionally blank until confirmed; 57
  items have no supplied product photo yet.
- The top banner is the earlier illustrative photo.
- Firebase is not configured; WhatsApp operates independently. If you later
  configure a kitchen database, use authentication and restricted rules.
- This is a static restaurant menu, not a secure payment or order database.
  Confirm the customer's WhatsApp message before preparing any food.
- Receipt links can expose the included customer details to anyone who has the
  full link. Do not share them publicly. Verify prices and orders manually.


FOOTER LOGO UPDATE
------------------
The footer logo is 138px on desktop and 110px on phones, on the left in both languages. Search ".footer-logo" in Style.css to adjust it.
The original menu HTML and all ordering code are preserved except for the corrected footer.

IMPORTANT - YOUR CUSTOM IMAGE FILES
The supplied files reference the following pictures which were not attached or present in the earlier website assets. Keep your existing pictures folder on GitHub, or copy your own matching images into this folder. The file pictures/.jpeg is an incomplete image filename; enter your actual filename for Mutton Tawa when ready.
pictures/.jpeg
pictures/bhelpuri chat.jpeg
pictures/bhuna mutton.jpeg
pictures/biriyani rice.jpeg
pictures/butter chicken.jpeg
pictures/cheese balls.jpeg
pictures/chicken sambusa.jpeg
pictures/chicken tacos.jpeg
pictures/chicken tawa.jpeg
pictures/chicken tikka masala.jpeg
pictures/chicken tikka.jpeg
pictures/cucumber raita.jpeg
pictures/dynamite shrimps.jpeg
pictures/french fries.jpeg
pictures/garlic naan.jpeg
pictures/kolakata shrimps.jpeg
pictures/lenthil soup.jpeg
pictures/mix raita.jpeg
pictures/mix veg kolhampuri.jpeg
pictures/mumbai jinga.jpeg
pictures/mushroom soup.jpeg
pictures/naan.jpeg
pictures/nimbu jinga.jpeg
pictures/paneer tikka masala.jpeg
pictures/paneer tikka.jpeg
pictures/pani puri.jpeg
pictures/paratha lachha.jpeg
pictures/paratha volcano.jpeg
pictures/potato chat.jpeg
pictures/prawns biriyani.jpeg
pictures/prawns masala.jpeg
pictures/roti.jpeg
pictures/saffron prawns.jpeg
pictures/salad chat.jpeg
pictures/tom yum soup.jpeg
pictures/veg biriyani.jpeg


TWO RESTAURANT LOCATIONS
------------------------
Open menu-data.js and search "LOCATION 1 and LOCATION 2". Each branch has
editable English and Arabic names, address, hours, phone, photo and map link.
Add your two real store photos to the pictures folder, named exactly:
  location-1.jpg
  location-2.jpg
Or edit the photo paths to match your own filenames. The website displays a
neutral photo space until a real photo is available.
Fill in the blank branch details and Google Maps links. Only the first
location has the previously supplied number; assign each real branch number
as needed. The existing order WhatsApp number remains unchanged.
