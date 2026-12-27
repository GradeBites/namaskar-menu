# Namaskar – activate the live backend

The customer menu already works separately for Sohar and Muscat Hills using the printed menus. Orders go to Sohar **+968 72100052** or Muscat Hills **+968 96636330** based on the selected branch. In offline/static mode, waiter and bill requests open WhatsApp. The private menu editor, owner dashboard and in-restaurant waiter queue need a separate Supabase project.

## 1. Create a new project
1. Sign in at https://supabase.com/dashboard and create a Namaskar project (not the Grade Bites project).
2. Use the project's SQL Editor. Run `backend/schema.sql` once, then `backend/seed.sql` once. Both are supplied here. Seed inserts the verified branch menu rows without replacing existing edits.
3. In Authentication > Users, create the first owner's real email account and password. Confirm the email. Do not share passwords in chat or store them in GitHub.
4. In the SQL Editor, open `backend/owner-bootstrap.sql`, replace REPLACE_WITH_OWNER_EMAIL with the owner's actual confirmed email, and run it. Confirm the SELECT returns the owner.
5. Create any staff Auth users in Authentication > Users. No public signup is needed; disable signups in Authentication settings if appropriate. Staff must be confirmed.
6. Copy the Project URL and public publishable (or legacy anon) key, **never** the service role or secret key. Set those two values in `backend-config.js`:
   ```js
   window.NAMASKAR_BACKEND = {
     url: "https://YOUR_PROJECT_REF.supabase.co",
     publishableKey: "YOUR_PUBLIC_PUBLISHABLE_KEY"
   };
   ```
   Commit this public configuration to the same GitHub repository. The RLS policies, not the public key, control permissions.

## 2. Dashboard links
- Customer: `index.html?branch=sohar` or `index.html?branch=muscat-hills`
- Owner: `owner.html` (both branches, staff grants, menu editing, WhatsApp settings)
- Branch admin: `admin.html` (assigned branch menu items, availability, WhatsApp settings, waiter queue)
- Waiter: `waiter.html` (assigned branch requests only; mark completed; enable sound)
- Counter may keep `waiter.html` open. Request refresh is every 5 seconds; press Enable sound once on that device.

Sign in as owner and grant each confirmed staff email a branch and role under Staff access. Owner accounts cannot be changed from the panel. Menu entries can be hidden using Available rather than deleting existing rows. Changes are loaded when a customer opens or switches branches. Add an item with a unique database-generated ID; use existing pictures/ path or an https image URL (upload actual photos to the repo separately).

## 3. Before going live
- Open customer links on a phone and verify printed branch availability and all updated prices.
- Confirm each supplied phone number is registered on WhatsApp and test manually with one real order (no payment integration). 
- On a table, enter table number 1–100 and tap Call a waiter. Test on the correct branch's signed-in waiter device and mark completed.
- Verify Sohar waiter cannot access Muscat Hills; verify anonymous users cannot read the requests and staff tables or edit menu rows.
- Test admin changing a price and a WhatsApp number, reload the customer page and verify. Do not enter actual customer details in tests.
- Important: waiter requests from a public menu are deduplicated per branch/table/type and have a short cooldown. This is not a fully anti-abuse system. For a busy public deployment, use per-table cryptographically signed QR tokens or CAPTCHA/rate limits and monitor abuse.
- Once connected, a failed live catalogue load prevents ordering instead of silently charging obsolete static prices. Static checkout remains available when the backend is intentionally not configured.
- New orders store a receipt snapshot; older links remain supported. Digital catalogue preserves photos and original IDs; six old products not shown on either supplied printed menu are hidden in static fallback (not deleted). Confirm with restaurant before reactivating them. Digital choices split grouped soft-drink, paneer and water variants into separate orderable items.
