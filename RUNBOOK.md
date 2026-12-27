# NSR app – runbook

## How a change goes live
1. A change is made on a branch (not `main`). GitHub builds it and puts it on a **test copy**:
   `https://test-<branch>--nsr-poultry-farms.netlify.app` – try it on a phone.
2. When it looks right, merge the branch into `main` (pull request → **Merge**).
3. GitHub builds `main` and publishes it to the **live site** in about 2 minutes. Phones update themselves.

No zip uploads. Netlify keeps every published version.

## Roll back (about 1 minute)
Netlify → Sites → nsr-poultry-farms → **Deploys** → click an older green deploy → **Publish deploy**.
The live site switches back at once. Then fix the problem on a branch and merge again.

## Secrets (GitHub → repo Settings → Secrets and variables → Actions)
| Name | Where it comes from |
|---|---|
| `NETLIFY_SITE_ID` | Netlify → Site configuration → General → Site ID |
| `NETLIFY_AUTH_TOKEN` | Netlify → User settings → Applications → Personal access tokens |

## Firestore rules
Still pasted by hand from `firestore.rules` into Firebase → Firestore → Rules (moves to automatic in phase 2).

## Layout
- `src/index.html` – the layer-farm app (main source)
- `feedmill-src/`, `patches/`, `build_feedmill.py` – feed mill app
- `static/` – icons, fonts, manifest, service worker
- `build.py` – builds everything into `app/` (what Netlify serves)

## Live silo weights
- `netlify/functions/silo-live.mjs` answers `/api/silo-live` for signed-in staff only and holds the Poultry Manager secret.
- Netlify → Site configuration → Environment variables: `SILO_HOST`, `SILO_CLIENT_ID`, `SILO_CLIENT_SECRET`, `SILO_TENANT` (scope: Functions).
- It calls Poultry Manager at most once a minute. The hourly history still comes from the silo-sync job in nsr-backup.
- Functions are only published by this pipeline, not by dragging a zip onto Netlify.

## Rules publish themselves
- On every push to `main`, after the site deploys, `publish-rules.sh` publishes `firestore.rules` and `storage.rules` through the Firebase Rules API.
- One-time setup: run `setup-deploy.sh` in Google Cloud Shell, then add `GCP_DEPLOY_PROVIDER` and `GCP_DEPLOY_SA` as repository secrets.
- The `nsr-deploy` account can only change rules. It cannot read farm data. Only the `main` branch of this repository can use it.
- Without those two secrets the step is skipped and the site still deploys.

## WhatsApp daily report
- `netlify/functions/wa-report.mjs` (`/api/wa-report`) sends the day's report PDF with an approved template through the WhatsApp Business Cloud API.
- Netlify environment variables: `WA_TOKEN` (permanent system-user token), `WA_PHONE_ID` (phone number ID), optional `WA_TEMPLATE` (default `nsr_daily_report`) and `WA_LANG` (default `en`).
- The template has a DOCUMENT header and 5 body variables: date, production trays, production %, mortality, closing birds.
- Numbers and the on/off switch are set in the app: Settings → WhatsApp daily report (Management). The log is kept in Firestore `wa/<date>`.
- It sends when the last shed of the day is verified and posted, once per date. Management can resend from Settings.

## Feed mill gate and purchase approval
- Feed mill → **Gate & approval**. Save 1 (gate entry): product, vendor, vehicle no., slip net weight, photos of vehicle with number plate, invoice, weighment slip and visual inspection (1–3), then Pass or Reject. Save 2 (unloading): Full / Part load and two after-unloading photos.
- Register: the mill admin (or Management) enters the bill price per kg and sends it to Management.
- Price approval: Management sees the load beside the last purchase of the same product (qty, rate, date, vendor) and approves or sends back. Approval adds a normal purchase entry (`fm_led/ge_<no>`), so stock and value update.
- Numbers: GE + financial year + running number (GE27/1), counter in `fm_cfg/gateSeq`. Entries in `fm_gate`, photos in Storage `gate/<no>/`.
- Who: anyone with Feed mill access can do gate and unloading; price entry needs Feed mill admin or Management; approval needs Management.

## ERP training preview
- `erp-preview/index.html` is copied to `/erp/`. It is the full merged-system trial (phone apps + web portal with all HenKart divisions) on sample data, saved only in that browser. Nothing reaches the farm books.
- Shown in the top bar as **ERP preview** for Management only; it needs a farm login on the phone.
- Real modules replace parts of it one by one as they are built into the app.
- Approved vendors (Gate & approval → Approved vendors): Management keeps, per product, the vendors it may be bought from — Raw materials and Feed medicines from the feed mill item list, Farm medicine & vaccine typed in. Stored in `fm_cfg/vendors` (only Management can write it). The gate can only pick an approved vendor; approval refuses a vendor not on the list. Farm medicine/vaccine purchases are recorded but not added to feed mill stock.

## Common gate entry (Layer app → Gate entry; Supervisor and Management)
- Raw material: same two saves as the feed mill gate, written to `fm_gate` (Feed mill → Register / Price approval continue from there).
- Feed medicine, chick crumble (Feed mill) and farm medicine, vaccine, DOC chicks (Layer): vendor from the approved list, product lines with quantity, "Add product", "New product", two photos per product (product · batch code & expiry). Saved to `gin/GI27-n`, photos in Storage `gin/`.
- Layer approved vendors (farm medicine, vaccine, DOC chicks): Layer app → Approved vendors, `settings/lvendors`, Management only.
- Payments (Office: Checker and Management): every approved purchase; Mark paid writes `pay` (PAY27/n) on the entry. Rules let the office add only `pay`.
- Next: department PO / GRN / PV web screens that pull the GI entries (invoice PDF, bill vs received qty, discount, GST, godown/mill, Management approve or hold, debit/credit notes).

## Layer direct sales (v102)
- **Eggs** (`dsale`): Lifting · egg direct sale (app, sup/admin) LS27/n → Egg direct sales (web, office): Sales order SO27/n → Sales invoice SI27/n (rate ₹/100 per type, discount, last rate shown) → Sales voucher: Management Pass = posted SV27/n; Hold = back to invoice with reason, revise, resend (rev count kept).
- **Culls & manure** (`lsale`, direct, posts on save): CS27/n culls — flock code, shed, birds, 1st/2nd weighment, add/less water loss, net kg, avg/bird, ₹/kg. MS27/n manure — vendor, optional broker + commission (₹/kg or fixed), 1st/2nd weighment, tare, ₹/kg. Only Management can correct/delete.
- Posting: Party ledger tab (customer Dr, broker Cr commission); daily P&L row "Cull & manure sales"; batch P&L income lines Cull/Manure + broker commission as expense.

## Masters (v103) — step 1 of the HenKart merge
- Finance & admin → Masters (office/admin). Collection `mst/{type}` with rows `{c,n,…}`; lookups in `mst/lookups.map`.
- Management imports the HenKart masters file once (masters.json, pulled 28 Nov 2026 — kept out of git); after that add/edit here. Account group = first 7 digits of the code; main group = longest prefix match.
- Plan agreed 29 Nov 2026: build live module by module (masters → purchase PO/GRN/PV → trading → accounts), run HenKart in parallel for one month, then switch off.

## Purchase PO → GRN → PV (v105) — step 2 of the HenKart merge
- Finance & admin → Purchase · PO / GRN / PV (office/admin), tabs Feed mill / Layer. Collection `pur`, id = gate inward (`gin`) id.
- PO: pick list of gate inward entries (state Received) → invoice no/date, product (Masters item list), bill qty, PO rate; last purchase of the same product shown. Gate inward becomes "PO done".
- GRN: invoice PDF/photo (Storage pur/**, 10 MB; with storage off only a photo is accepted), bill vs received qty, invoice rate, discount %, GST %, storage (FM: Godown/Feed mill; LY: Layer store/Godown).
- PV (Management): pass → PV27/n, plus DN27/n or CN27/n for (invoice − received × PO rate). Feed mill lines whose product exists in fm_items post to fm_led (dest G/M) at PO rate less discount. Hold → back to GRN with reason, resubmit.
- Payable = accepted value → Office payments; vendor ledger in Egg direct sales → Party ledger (also covers approved raw-material gate purchases).

## Trading (v107) — step 3 of the HenKart merge
- New layer roles: `lift` (Lifting supervisor) and `drv` (Driver, sales); PIN login like supervisors. Settings → Users → Layer role. Office (chk) and Management get Trading office; Management also sees both phone screens.
- Collection `trd`: tin TI27/n (farm shed → mandal), pur EP27/n (egg vendor → mandal) → Trading office rate confirmation (paper − cutting per size, value net of wastage) → Confirmed. Egg purchases flow to Office payments and the vendor ledger.
- Driver: load LD27/n (mandal, vehicle, trays by size, cash advance, km) → sales SB27/n (customer, size, trays, paper rate ₹/100 − minus + plus paise, empty trays, cash, photo) with customer OTP → load return (egg trays, empty trays, diesel, other, cash handed) → office settles (short/excess).
- settings/trade: mandals (default Mandal, Sivakasi, Kovilpatti, Kerala, WB), customers (mandal, mobile, opening balance and trays), egg vendors. Customer balance, ageing 0–7/8–15/16–30/30+, trays with customer, depot stock per mandal.
- OTP: /api/sms-otp (netlify/functions/sms-otp.mjs), stateless HMAC bound to the sale figures, 10-minute expiry. Netlify env: SMS_PROVIDER (msg91 | fast2sms | textlocal | generic), SMS_API_KEY, SMS_SENDER, SMS_TEMPLATE_ID, SMS_TEXT (exact DLT text with {otp} {name} {eggs} {trays} {cash} {empty}), optional SMS_OTP_SECRET. Until set, drivers save "without OTP" with a reason and Management marks them checked.

## Accounts (v108) — step 4 of the HenKart merge
- Finance & admin → Accounts (office/Management). Vouchers `acv`: Receipt RV, Payment PY, Journal JV, Contra CV (accounts: system heads, parties, HenKart accounts from Masters). Office creates; Management corrects/deletes.
- The books (acEntries) are built live from: egg direct sales, culls & manure (+ broker commission), purchase vouchers (purchase head by category + GST input, creditor), raw-material gate approvals, payments, trading transfers (Layer income / Trading cost), egg purchases, driver sales (debtor, cash), trip settlements (expenses, short/excess), opening cash/bank (settings/acc) and customer opening balances.
- Reports: day book, ledger with opening, trial balance (grouped), P&L by division (Layer, Feed mill, Trading, Office; purchases expensed, no closing stock yet), live cash flow (cash/bank, to collect, to pay). Receipts reduce trading customer dues and ageing.

## NSR ERP is the live front (v108)
- The trial (erp-preview, sample data) is removed. `erp-live/index.html` → app/erp/: header with division switch (All / Office / Feed mill / Layer / Trading), HenKart-style menu, each item opens the live screen in an iframe (`../?embed=1#view:tab[:dept]`; Feed mill and Fleet open their own apps).
- Office and Management on a computer (≥1024 px) are taken to NSR ERP after login; "App view" switches back (localStorage nsr-classic=1, cleared when NSR ERP is opened). Phones keep the app.
- Menu entries are filtered by the logged-in role (lf-mods.nav written by the app).

## HenKart interface (v109)
- NSR ERP (app/erp/) now looks and works like HenKart: company/branch/fiscal-year band, indigo menu bar with cascading Masters / Transactions / Custom Reports for the chosen division (Integration·Office 9008, Feed Mill 2002, Layer 4101, Trading 7101), NSR menu for NSR-only screens, Info + Work Flow on the home screen, welcome bar with Change Division / Logout. Our own code and logo; HenKart's code and assets are not copied.
- Every HenKart screen code opens `#hk:DIV:CODE` (patches/hk.js, data in patches/hkdata.js): forms built from HenKart's field lists (read 28–29 Nov 2026), list ⇄ form, Save / Authorise / Delete / Clear / Print / Exit; Custom Reports with From/To + HenKart filters, View / Print / Excel. Collection `hk`.
- Postings: stock ledger from GRN, issues, returns, transfers, physical stock, production, sales (hkStock); accounts from authorised PV, sales, returns and A/c vouchers (Dr/Cr grid, HenKart CA/BA accounts = cash/bank) (hkGL → acEntries).
- HKLIVE maps HenKart codes that already have a fuller NSR screen (rate confirmation, daily report, direct sales, culls, manure, chicks PO/GRN/PV, feed mill gate/production).
- Test: /tmp/tall.py opens all 416 menu entries.

## HenKart data import (v116)
- HenKart reports run in the HenKart tab from frmtrialbal1.aspx / frmstockstmt1.aspx in a hidden frame; Excel export (Format=EXCELOPENXML) read in the browser. Saved as henkart_data_<date>.json (hkExport:1): sub-ledger trial balance per branch (9008, 4101, 4102, 2002, 7101) and stock statement per branch, as on 29 Nov 2026.
- NSR → Masters → Import HenKart file: writes mst/hkbal_<branch>, mst/hkstk_<branch>, mst/hkinfo. acEntries posts "HenKart balance b/f" per branch (division by branch: 9008 Office, 4101/4102 Layer, 2001/2002 Feed mill, 7101 Trading); HenKart's own TB difference (₹24,80,82,195.80 Dr short, as in HenKart's company TB) goes to head hkdiff "HenKart TB difference (suspense)". hkStock adds HenKart closing stock (qty, rate) per branch as opening.
- HenKart CA/BA accounts map to the cash/bank books; do not also enter opening cash/bank in Accounts → Opening when the HenKart file is loaded.

## v117 — HenKart vouchers (1 Apr – 29 Nov 2026)
- Masters → Import HenKart file accepts `henkart_vouchers_*.json` (`hkExport:2`): every Day Book line per branch, opening balances on 1 Apr (worked out as HenKart's 29 Nov closing TB minus the year's entries), the closing TB and party names.
- Lines go to the `hkgl` collection (one doc per branch per month, ≤3,500 lines each); openings to `mst/hkop_<branch>`; summary to `mst/hkinfo2`.
- Accounts books use opening + vouchers for those branches instead of the closing balances b/f. Masters shows a closing check (accounts matching HenKart's TB); tested 1,113/1,113.
- Source report: HenKart Books → Day Book (frmbooks1.aspx, BR002D). The General Ledger report leaves out cash, bank and GST accounts for 9008, so it is not used.

## v118 — Feed mill formula guard
- Posting a production day now uses the shed formula in force on that date. If the day's formula is an exact copy of an older version (stale uploaded sheet, copied day or open draft) it is swapped for the current version before posting; formulas edited for the day are left alone.
- On load (feed mill admin), days already posted with an outdated version are re-posted with the version that was current when they were posted, and logged in `fm_cfg/fixlog`. Found by the B10 case: B10-004 (with soya oil) used after B10-006 was saved.
- Changing the production date no longer carries an uploaded sheet's formula to dates the sheet doesn't cover.

## v121 — NSR's own office (HenKart copy retired)
- erp/ is now NSR's own portal with four divisions: Head Office (cash flow, approvals, accounts, parties, masters, office), Layer (production, purchase, sales), Feed Mill (purchase with gate entry, production, formulas & analysis, reports) and Trading (sales, trips & driver cash, stock & masters, field apps).
- HenKart-copy menus are hidden ('hk' removed from NAVS, hkdata.js no longer loaded). The imported HenKart data (masters, balances, vouchers) stays and feeds Accounts.
- Feed mill accepts ?embed=1 (no side menu) and #tab or #reg:view to open a page directly.

## v122 — Feed Mill phone app
- On a phone (≤860px), in the installed app, or with ?app=1, the feed mill shows only Gate entry, Formulas and Stock, with a 3-button bottom bar. ?full=1 shows everything.
- feedmill/fm-manifest.json: installs as "NSR Feed Mill" (start ./?app=1). Desktop and the office portal (?embed=1) are unchanged.
- v123: phone app interface — compact sticky header, one-line sub-tabs, stock as cards (totals, search, filters, low-stock first, tap for details), bigger bottom bar; module bar hidden in the app.

## v124 — Web and app kept apart
- localStorage `nsr-view` = app | web (the user's choice); without it, phones / installed app get the app and computers get the web office (erp/).
- App → web: "Open web version" in the user box (Management, office, supervisor, HR). Web → app: "App version" in the portal header. Field roles (lifting, driver, staff duty) always stay in the app.

## v125 — Layer phone app by role
- In the app view (phone/installed, or "App version" chosen) supervisors and the verifying admin/checker get one short bottom bar: 4 main pages + More. APPNAV in src/index.html:
  - Supervisor: Entry, Lifting, Gate entry, Check-in · More: My reports, Body weights, Health, Cull/manure sale.
  - Checker: Verify, Daily report, Summary, Flock report · More: Analysis, Batches, Health, Weights.
  - Admin: Verify, Daily report, Summary, Dashboard · More: Analysis, Flock report, Batches, Health, Weights.
- Module bar (Layer/Feed mill/Office/ERP), breadcrumb and page descriptions are hidden in the app. Everything else is in the web version ("Open web version" under the user's name).

## v126 — Move birds from several sheds
- One movement can take birds from more than one shed into the same shed (e.g. all of G-1 plus part of G-2 into B-1). Each source is its own movement row with the destination batch; `src` keeps the source shed's batch, `grp` ties the rows together.
- If more birds are moved than the shed has on record, it asks, then saves a "Count correction" (+n, from:'ADJ') into the source shed first so the counts stay right.
- v127: Batch reports → Edit batch details now has Hatch date, or 'age (weeks.days) on a date' that works out the hatch date (77.2 on 27 Dec 2026 → hatch 4 Jul 2025). Age everywhere follows the batch hatch date.
