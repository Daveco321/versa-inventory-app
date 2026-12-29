import { useState, useEffect, useCallback, useRef, useMemo, Fragment } from "react";

// ═══════════════════════════════════════════
// CONSTANTS & CONFIG
// ═══════════════════════════════════════════
const API_URL = "https://versa-inventory-api.onrender.com";
const ORDERS_API_URL = "https://open-orders-api.onrender.com";
const S3_LOGO_BASE = "https://nauticaslimfit.s3.us-east-2.amazonaws.com/ALL+INVENTORY+Photos/Brand+Logos/";
const BRAND_TILE_BASE = "https://nauticaslimfit.s3.us-east-2.amazonaws.com/ALL+INVENTORY+Photos/Brand+Logos/Tiles/";
const DEFAULT_LOGO = "https://versamens.com/wp-content/uploads/2025/02/ac65455c-6152-4e4a-91f8-534f08254f81.png";

const CUSTOMER_CODES = {"AF":"AAFES","BK":"BELK","BJ":"BJS","BL":"BLOOMINGDALE","BO":"BOSCOV","BU":"BURLINGTON","CC":"COSTCO CANADA","CU":"COSTCO USA","CM":"COSTCO MEXICO","CT":"COSTCO TAIWAN","FM":"FORMAN MILLS","HA":"HAMRICKS","JC":"JC PENNY","MB":"MACYS BACKSTAGE","MC":"MACYS.COM","MA":"MACYS","MW":"MENS WEARHOUSE","NO":"NORDSTROM","RO":"ROSS","SK":"SAKS","TJ":"TJX","VE":"VETERANS","WN":"WINNERS","KH":"KOHLS","WA":"WALMART (PEERLESS)","NC":"NAUTICA.COM","CY":"CENTURY 21","TK":"TKX","TG":"TARGET","WM":"WALMART","AM":"AMAZON","SE":"SEARS & KMART","PH":"PETER HARRIS","TM":"TJX (with size UPC)","VG":"VERSA GROUP","PS":"PRICE SMART","BF":"Beall's Florida","BI":"Beall's Inc (Outlet)","PB":"Porta Bella","DD":"DD'S Discount","HP":"HALF PRICE","TT":"TIKTOK","VW":"Big Lots/Variety","VP":"Versa Group (Purchase)","PR":"PRATO","MS":"ME SALVE","BR":"BRANDS for LESS","PM":"PROMODA","CI":"CITI TRENDS","CB":"Centric Brands","RM":"ROSS (with size UPC)","JT":"JC PENNY (SHIRT-TIE set)","CE":"CHUCK ENGLISH","ST":"Sierra Trading","RA":"RED APPLE","SC":"Sam's Club","BZ":"BBZ","CP":"COPPEL"};

const BRAND_IMAGE_PREFIX = {NAUTICA:"NA",DKNY:"DK",EB:"EB",REEBOK:"RB",VINCE:"VC",BEN:"BE",USPA:"US",CHAPS:"CH",LUCKY:"LB",JNY:"JN",BEENE:"GB",NICOLE:"NM",SHAQ:"SH",TAYION:"TA",STRAHAN:"MS",VD:"VD",VERSA:"VR",CHEROKEE:"CK",AMERICA:"AC",BLO:"BL",BLACK:"BL",DN:"D9",KL:"KL",RG:"RG",NE:"NE"};

const BRAND_MAPPING = {
  // Uniform 1024x576 white logo tiles, same set as the web platform. VERSA,
  // BLACK and DN keep original assets (no authentic brand logo exists for
  // them). ?v=2 must stay in sync with the web app's tile cache-bust version.
  NAUTICA:{full_name:"Nautica",logo:BRAND_TILE_BASE+"NAUTICA.png?v=2"},
  DKNY:{full_name:"DKNY",logo:BRAND_TILE_BASE+"DKNY.png?v=2"},
  EB:{full_name:"Eddie Bauer",logo:BRAND_TILE_BASE+"EB.png?v=2"},
  REEBOK:{full_name:"Reebok",logo:BRAND_TILE_BASE+"REEBOK.png?v=2"},
  VINCE:{full_name:"Vince Camuto",logo:BRAND_TILE_BASE+"VINCE.png?v=2"},
  BEN:{full_name:"Ben Sherman",logo:BRAND_TILE_BASE+"BEN.png?v=2"},
  USPA:{full_name:"U.S. Polo Assn.",logo:BRAND_TILE_BASE+"USPA.png?v=2"},
  CHAPS:{full_name:"Chaps",logo:BRAND_TILE_BASE+"CHAPS.png?v=2"},
  LUCKY:{full_name:"Lucky Brand",logo:BRAND_TILE_BASE+"LUCKY.png?v=2"},
  JNY:{full_name:"Jones New York",logo:BRAND_TILE_BASE+"JNY.png?v=2"},
  BEENE:{full_name:"Geoffrey Beene",logo:BRAND_TILE_BASE+"BEENE.png?v=2"},
  NICOLE:{full_name:"Nicole Miller",logo:BRAND_TILE_BASE+"NICOLE.png?v=2"},
  SHAQ:{full_name:"Shaquille O'Neal",logo:BRAND_TILE_BASE+"SHAQ.png?v=2"},
  TAYION:{full_name:"Tayion",logo:BRAND_TILE_BASE+"TAYION.png?v=2"},
  STRAHAN:{full_name:"Michael Strahan",logo:BRAND_TILE_BASE+"STRAHAN.png?v=2"},
  VD:{full_name:"Von Dutch",logo:BRAND_TILE_BASE+"VD.png?v=2"},
  VERSA:{full_name:"Versa",logo:"https://nauticaslimfit.s3.us-east-2.amazonaws.com/ALL+INVENTORY+Photos/Brand+Logos/VERSA-logo-1280x720.png"},
  CHEROKEE:{full_name:"Cherokee",logo:BRAND_TILE_BASE+"CHEROKEE.png?v=2"},
  AMERICA:{full_name:"American Crew",logo:BRAND_TILE_BASE+"AMERICA.png?v=2"},
  BLO:{full_name:"Bloomingdales",logo:BRAND_TILE_BASE+"BLO.png?v=2"},
  BLACK:{full_name:"Black Label",logo:"https://nauticaslimfit.s3.us-east-2.amazonaws.com/ALL+INVENTORY+Photos/Brand+Logos/black-label-logo.png"},
  DN:{full_name:"Divine 9",logo:"https://nauticaslimfit.s3.us-east-2.amazonaws.com/ALL+INVENTORY+Photos/Brand+Logos/Divine9-logo-spaced-1280x720.png"},
  KL:{full_name:"Karl Lagerfeld Paris",logo:BRAND_TILE_BASE+"KL.png?v=2"},
  RG:{full_name:"Robert Graham",logo:BRAND_TILE_BASE+"RG.png?v=2"},
  NE:{full_name:"Neiman Marcus",logo:BRAND_TILE_BASE+"NE.png?v=2"},
  DH:{full_name:"Daniel Hechter",logo:BRAND_TILE_BASE+"DH.png?v=2"},
};

const BRAND_ORDER = ["NAUTICA","DKNY","EB","VINCE","KL","CHAPS","USPA","LUCKY","BEN","BEENE","NE","JNY","NICOLE","VD","REEBOK","SHAQ","TAYION","STRAHAN","VERSA","AMERICA","BLO","BLACK","RG","DN"];

const SKU_BRAND_CODE_MAP = {};
Object.entries(BRAND_IMAGE_PREFIX).forEach(([brand, prefix]) => { SKU_BRAND_CODE_MAP[prefix] = brand; });
// Same extras as the desktop (Oct 19 2026): Divine 9 / Versa / Chaps shirt-and-tie codes,
// and NT = Nautica overflow (NT 201 is a different style from NA 201).
SKU_BRAND_CODE_MAP.DN = "DN";
SKU_BRAND_CODE_MAP.VS = "VERSA";
SKU_BRAND_CODE_MAP.CS = "CHAPS";
SKU_BRAND_CODE_MAP.NT = "NAUTICA";

// The style number decides the brand, on every platform (David, Nov 2 2026): the Style
// Ledger typed JNY on the DKNY knits RODKPK001SLS/002SLS (Jones run NB26161) and the
// app showed them as Jones New York with Jones's colours. VP = Versa and LUCK = Lucky;
// otherwise only a modern style number decides (6 letters, a 3-digit or P/B/V serial,
// fit and collar), never BL (Black Label or Bloomingdale's) or CK (only ever the CK of
// LUCK). "" when the number does not settle it. Same rule as the API's
// _style_number_brand and the desktop's styleNumberBrand.
const STYLE_NO_BRAND_RE = /^[A-Z]{6}(\d{3}|[PBV]\d\d)[A-Z]{2,3}$/;
function styleNumberBrand(sku) {
  const s = String(sku || "").trim().toUpperCase().split("-")[0];
  if (s.startsWith("VP")) return "VERSA";
  if (s.startsWith("LUCK")) return "LUCKY";
  const code = s.substring(2, 4);
  if (!STYLE_NO_BRAND_RE.test(s) || code === "BL" || code === "CK") return "";
  return SKU_BRAND_CODE_MAP[code] || "";
}
// A known brand that disagrees with the style number gives way to it; keys the app does
// not know are left as they are (the API's _brand_by_style_number).
function brandByStyleNumber(sku, brand) {
  const named = styleNumberBrand(sku);
  const b = String(brand || "").trim().toUpperCase();
  return named && named !== b && BRAND_MAPPING[b] ? named : brand;
}

// Colour-map prefix for a SKU: the SKU's own brand code when it is an alternate code of
// the same brand (NT), else the brand's default prefix. Port of desktop skuImagePrefix.
function skuImagePrefix(sku, brandAbbr) {
  const s = (sku || "").toUpperCase();
  for (const code of [s.substring(2, 4), s.substring(0, 2)]) {
    if (code.length === 2 && brandAbbr && SKU_BRAND_CODE_MAP[code] === brandAbbr) return code;
  }
  return BRAND_IMAGE_PREFIX[brandAbbr] || (brandAbbr || "").substring(0, 2);
}

// Style Rules P##X serial = dress pants for every brand (desktop hasPantsSerial).
function hasPantsSerial(base) {
  return base.length >= 10 && base[6] === "P" && /\d/.test(base[7]) && /\d/.test(base[8]) && /[A-Z]/.test(base[9]);
}

// Ordered XX_NNN colour-map fallback keys, category namespace first (GB_P01 pants,
// GB_B05 blazers / GB_V01 vests, GB_SW_036 sportswear), then the bare key. Port of the
// desktop styleColorFallbackKeys (Oct 19 2026: 102 phone styles showed another style's
// colour, e.g. NT styles read NA's and GB blazers read the GB dress shirts').
function styleColorFallbackKeys(baseSku, brandAbbr) {
  const b = (baseSku || "").toUpperCase();
  const prefix = skuImagePrefix(b, brandAbbr);
  const keys = [];
  const serial = b.length >= 9 ? b.substring(6, 9) : "";
  const numbers = b.match(/\d+/g);
  const padded = numbers && numbers.length ? numbers.reduce((a, c) => a.length > c.length ? a : c).padStart(3, "0") : null;
  if (/^P\d\d$/.test(serial) || hasPantsSerial(b)) keys.push(`${prefix}_${serial}`);
  else if (isBlazer(b) || isVest(b)) keys.push(`${prefix}_${serial}`);
  else if (padded && isSportswear(b, brandAbbr)) keys.push(`${prefix}_SW_${padded}`);
  if (padded) keys.push(`${prefix}_${padded}`);
  return keys;
}

// Photo URL version = first 8 characters of the overrides version + the current
// half hour. It stays the same across app opens inside that window, so the
// browser reuses the photos it already has, and it moves when the overrides
// change or every 30 minutes, so replaced photos show up (Sep 24 2026 speed fix).
// The server reads the 8-character tag to catch up on override edits it missed.
const _photoBucket = () => Math.floor(Date.now() / 1800000);
let _imgTag = (() => {
  try { return localStorage.getItem("versa_img_tag") || "0"; } catch (e) { return "0"; }
})();
let _imageCacheVersion = `${_imgTag}-${_photoBucket()}`;
function _refreshImageVersion() {   // true when photo URLs changed
  const next = `${_imgTag}-${_photoBucket()}`;
  if (next === _imageCacheVersion) return false;
  _imageCacheVersion = next;
  return true;
}
let _overridesVersion = "";   // S3 version of the overrides the app holds
let _lastInvJson = null;      // last inventory applied, to skip identical refreshes
// The last copy of each feed the 5-minute refresh reloads (production, orders, APO,
// allocations, deduction assignments): a refresh only re-renders, and re-runs smart routing,
// when the data really changed.
const _feedJson = {};
function _unchangedFeed(key, data) {
  let s;
  try { s = JSON.stringify(data === undefined ? null : data); } catch (e) { return false; }
  if (_feedJson[key] === s) return true;
  _feedJson[key] = s;
  return false;
}
// The server sends a JPEG this wide instead of the full-size original: "grid" for the
// full-width product cards, "small" for the 40-180px tiles elsewhere.
const THUMB_W = { grid: 960, small: 480 };

// ═══════════════════════════════════════════
// SAVED TRANSFERS (view-only, from web app's localStorage)
// ═══════════════════════════════════════════
// Reads the same `versa_saved_transfers` key that the web app writes to.
// Purely informational — the mobile app never creates, edits, or deletes
// transfers. It just surfaces "heads-up, a transfer is pending on this SKU"
// on the style tile. Same 96h auto-expire window as the web app so stale
// transfers don't linger.
const TRANSFER_STORAGE_KEY = "versa_saved_transfers";
const TRANSFER_EXPIRY_MS   = 96 * 60 * 60 * 1000; // 96 hours

function loadSavedTransfers() {
  try {
    const raw = localStorage.getItem(TRANSFER_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    const cutoff = Date.now() - TRANSFER_EXPIRY_MS;
    // Drop anything older than 96h from view. We don't rewrite localStorage
    // here — the web app owns the data; we just filter what we render.
    return arr.filter(t => {
      const ts = new Date(t.savedAt).getTime();
      return !isNaN(ts) && ts > cutoff;
    });
  } catch (_) { return []; }
}

// Build a quick-lookup index: { SKU_UPPER -> [{qty, warehouseCode, savedAt, refNumber}, ...] }
// Cheaper than scanning the full list per-card in a long scrolling grid.
function buildTransferIndex(savedTransfers) {
  const idx = {};
  (savedTransfers || []).forEach(t => {
    (t.lineItems || []).forEach(li => {
      const sku = (li.sku || "").toUpperCase();
      const qty = parseInt(li.qty) || 0;
      if (!sku || qty <= 0) return;
      if (!idx[sku]) idx[sku] = [];
      idx[sku].push({
        qty,
        warehouseCode: (t.shipTo && t.shipTo.warehouseCode) || "—",
        savedAt: t.savedAt,
        refNumber: t.refNumber
      });
    });
  });
  // Newest first within each SKU
  Object.keys(idx).forEach(k => idx[k].sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt)));
  return idx;
}

function getTransfersForSku(sku, transferIndex) {
  if (!sku || !transferIndex) return [];
  return transferIndex[sku.toUpperCase()] || [];
}

const FABRIC_RULES = {AW:"4 Way Stretch",CA:"Catatonic 95% Polyester / 5% Spandex",TD:"CVC Dobby 60% Polyester / 40% Cotton",CH:"Chambray TC Stretch",CS:"Cooling Stretch",CV:"Cotton / Poly CVC",DS:"4 Way Stretch Dobby 95% Polyester / 5% Spandex",OX:"Pinpoint Oxford 65%/35% Poly/Cotton",PP:"100% Polyester 150D",SA:"150D Sateen 100% Polyester",LN:"100% Slab Linen",ST:"97% Cotton 3% Spandex",SW:"97% Cotton 3% Stretch Twill",SU:"Stretch Supershirt (95% Polyester, 5% Spandex)",TR:"Traveler Stretch",TW:"4 Way Stretch Twill",TS:"TC Stretch (77% Polyester / 20% Cotton / 3% Spandex)",WS:"4 Way Stretch (95%,5%) Sateen",PC:"TC Poplin 65%/35% Poly/Cotton",PT:"97% Poly 3% Stretch 150D",VS:"Viscose (31%) Stretch",VP:"50% Viscose 50% Polyester",LP:"Linen Polyester/Spandex",MR:"50% Microfiber 50% Rayon",CT:"100% Cotton",CP:"98% Cotton / 2% Spandex",BP:"50% Bamboo / 50% Polyester",TC:"TC Stretch (52P, 45C, 3S %)",SC:"60% Cotton, 38% Poly, 2% Spandex",BM:"30% Rayon Bamboo / 30% Microfiber / 36% Poly / 4% Spandex Twill",VM:"62% Poly 35% Viscose Bamboo 3% Spandex",SP:"52% Poly 45% Cotton 3% Spandex CVC Yarn Dye",TP:"Solid Twill 21% Rayon / 75.5% Poly / 3.5% Spandex",LC:"Linen 51% Cotton / 49% Poly",CX:"97% Cotton / 3% Polyester",WF:"96% Poly 4% Spandex Waffle",FT:"97% Poly / 3% Spandex Flax Texture",CE:"88% Polyester / 7% Cellulose / 5% Spandex Tech",PK:"100% Polyester Knit",PD:"60% Cotton / 40% Polyester Dobby",PY:"50% Cotton / 47% Polyester / 3% Spandex CVC Oxford",UP:"95% Poly / 5% Spandex Perforated",NY:"78% Nylon / 22% Spandex - 165GSM",CL:"35% Lyocell / 35% Cotton / 27% Nylon / 3% Spandex",PM:"50% Polyester / 50% Microfiber",PX:"87% Polyester / 13% Spandex",CN:"71% Cotton / 27% Nylon / 2% Spandex",MP:"74% Modal / 26% Polyester",LE:"100% Linen",PE:"96% Polyester / 4% Spandex End on End",OC:"100% Cotton Oxford",CD:"65% Polyester / 35% Cotton - Dobby",CY:"100% Cotton Yarn Dye",CW:"100% Cotton Twill",CJ:"100% Cotton Jacquard",LT:"45% Cotton / 55% Linen",DP:"95% Polyester / 5% Spandex Knit Performance",PR:"87% Polyamide / 13% Elastic - 149GSM - Rhone",PS:"94% Polyester / 6% Spandex Knit",CG:"100% Cotton Poplin 105gsm",PA:"88% Polyester / 12% Spandex Seamless Lux Knit",PN:"88% Polyester / 12% Spandex Non-Seamless",CF:"100% Cotton 50s 2 Ply",CB:"98% Cotton / 2% Spandex (Bloomingdale)",KN:"Knits",WT:"Woven Tops",SD:"Sweaters",SF:"Flannel (Over-Shirt)",SB:"Trucker (Over-Shirt)",CO:"Corduroy (Over-Shirt)",SL:"Twill Over-Shirt",YD:"65% Polyester / 35% Cotton Yarn Dye",KS:"Knit Sport Coat",LA:"8% Lyocell / 88% Polyester / 4% Spandex 120GSM",NP:"78% Nylon / 22% Spandex 180GSM Premium Nylon",PB:"100% Polyester Imitation Cotton 130GSM",PF:"92% Polyester / 8% Spandex 150GSM - Dobby",PG:"73% Polyester / 5% Spandex / 22% Recycled Fiber 130GSM",PH:"100% Polyester Polo - Mesh Sweater Knit",PO:"100% Polyester Polo - Pique",PJ:"100% Polyester Polo Jersey",PL:"100% Polyester Polo Sweater Knit",PU:"92% Polyester / 8% Spandex 150GSM Lux Twisted Dobby",PV:"94% Polyester / 6% Spandex 210GSM",PW:"100% Polyester Polo Waffle",PZ:"94% Polyester / 6% Spandex 210GSM",SE:"88% Polyester / 12% Spandex 180GSM",TB:"Polyester Rayon Blend",WB:"Wool Polyester Rayon Blend",TH:"T-Shirt",HE:"Henley",BC:"Carpenters (Bottoms)",BR:"Ripstops (Bottoms)",BH:"Heavy Weight (Bottoms)",BA:"Pinstripe (Bottoms)",CK:"100% Cotton 100s 2 Ply (Kirkland)",CM:"100% Cotton - Dobby for KLP",CQ:"97% Cotton / 3% Spandex - Sateen 135GSM",CR:"100% Cotton - Sateen 112GSM",CU:"100% Cotton - Knit",PQ:"65% Polyester / 35% Cotton - TC Twill",CZ:"81% Cotton / 19% Polyester - 245GSM",CC:"76% Cotton / 22% Nylon / 2% Spandex",SK:"CVC Seersucker 130GSM 52% Cotton / 48% Polyester",SM:"96% Polyester / 4% Spandex (Sport Jacket)",SG:"CVC Twill 70% Cotton / 30% Polyester (Shacket)",SN:"Denim Twill 75% Cotton / 15% Rayon / 10% Polyester (Shacket)",SV:"Canvas 245GSM 97% Cotton / 3% Spandex (Shacket)",SJ:"Jacquard Woven 210GSM 100% Cotton (Shacket)",SH:"80% Cotton / 20% Polyester 325GSM (Shacket)",SS:"TC 77% Polyester / 20% Cotton / 3% Spandex (Shacket)",NS:"Tech Seersucker 53% Polyester / 40% Nylon / 7% Spandex",ET:"Tech Seersucker 96% Polyester / 4% Elastane",KP:"100% Polyester - Pique Knit",LB:"60% Linen / 40% Cotton",RB:"Rugby",RP:"80% Polyester / 20% Rayon",RS:"88% Polyester / 10% Rayon / 2% Spandex - 230GSM"};

// ── Shirt fit codes (mirrors desktop SHIRT_FIT_CODES) ──
const SHIRT_FIT_CODES = {
  "SL":"Slim Fit Long Sleeve",
  "RF":"Regular Fit Long Sleeve",
  "BT":"Big & Tall Long Sleeve",
  "WB":"Big & Tall (Von Dutch)",
  "BB":"Big Long Sleeve",
  "TT":"Tall Long Sleeve",
  "TF":"Tailored Fit Long Sleeve",
  "MF":"Modern Fit Long Sleeve",
  "SS":"Slim Fit Short Sleeve",
  "SR":"Regular Fit Short Sleeve",
  "SB":"Short Sleeve Big",
  "ST":"Short Sleeve Tall",
  "TB":"Short Sleeve Big & Tall",
  "BR":"Single Breasted Blazer",
  "DB":"Double Breasted Blazer"
};

// ── Pants fit codes (mirrors desktop PANTS_FIT_CODES) ──
// IMPORTANT: codes like SR/SE/SH/CR/CE/CH overlap with shirt codes but mean
// completely different things on pants. The merged FIT_CODES below lets shirt
// meanings win for collisions (matching desktop legacy behavior); display-time
// resolvers like getFitFromSKU pick the pants meaning when isPants(sku).
const PANTS_FIT_CODES = {
  "SE":"Slim Fit / Extended Button",
  "SH":"Slim Fit / Hook & Eye Closure",
  "SR":"Slim Fit / Reg Button",
  "CE":"Classic Fit / Extended Button",
  "CH":"Classic Fit / Hook & Eye Closure",
  "CR":"Classic Fit / Reg Button",
  "SF":"Straight Fit / Reg Button",
  "SC":"Straight Fit / Hook & Eye Closure",
  "RR":"Relaxed Fit / Reg Button",
  // Sep 18 2026 sheet: Big & Tall pants and Bermuda shorts
  "TE":"Big & Tall Fit / Extended Button",
  "TH":"Big & Tall Fit / Hook & Eye Closure",
  "TR":"Big & Tall Fit / Reg Button",
  "BE":"Bermuda Shorts Slim Fit / Extended Button",
  "BH":"Bermuda Shorts Slim Fit / Hook & Eye Closure",
  "BA":"Bermuda Shorts Slim Fit / Reg Button",
  "BD":"Bermuda Shorts Straight Fit / Extended Button",
  "BC":"Bermuda Shorts Straight Fit / Hook & Eye Closure",
  "BF":"Bermuda Shorts Straight Fit / Reg Button",
  "BJ":"Bermuda Shorts Big & Tall Fit / Extended Button",
  "BK":"Bermuda Shorts Big & Tall Fit / Hook & Eye Closure",
  "BM":"Bermuda Shorts Big & Tall Fit / Reg Button"
};

// Mobile-only legacy aliases preserved for backward compatibility with old
// SKUs that may use these as raw codes. Not present in desktop because desktop
// resolves these contextually, but mobile's older code paths reference them.
const _LEGACY_FIT_CODES = { "CF":"Classic Fit", "AF":"Athletic Fit" };

// Union — shirt meanings win for colliding keys (matches desktop legacy).
// Used for code-recognition / validation; display-time use the dedicated
// SHIRT_FIT_CODES or PANTS_FIT_CODES tables via getFitFromSKU.
const FIT_CODES = Object.assign({}, _LEGACY_FIT_CODES, PANTS_FIT_CODES, SHIRT_FIT_CODES);

const BANNER_RULES_SEED = [
  { id:'seed-ss', text:'SHORT SLEEVE', bgColor:'rgba(14,165,233,0.9)', textColor:'#fff', position:'bottom-left', visibility:'both', category:'short_sleeve', fits:[], customers:[], brands:[], skus:[] },
  // Button-down collar (Style Rules letters B/D/H/L/W/X on dress shirts) — boss via David, Sep 8 2026.
  { id:'seed-bd', text:'BUTTON DOWN', bgColor:'rgba(15,118,110,0.92)', textColor:'#fff', position:'bottom-right', visibility:'both', category:'button_down', fits:[], customers:[], brands:[], skus:[] },
  { id:'seed-bt', text:'BIG & TALL', bgColor:'rgba(124,58,237,0.9)', textColor:'#fff', position:'bottom-left', visibility:'both', category:'big_tall', fits:[], customers:[], brands:[], skus:[] },
  { id:'seed-pants', text:'PANTS', bgColor:'rgba(107,114,128,0.9)', textColor:'#fff', position:'bottom-right', visibility:'both', category:'pants', fits:[], customers:[], brands:[], skus:[] },  { id:'seed-sport', text:'SPORTSWEAR', bgColor:'rgba(234,88,12,0.9)', textColor:'#fff', position:'bottom-right', visibility:'both', category:'sportswear', fits:[], customers:[], brands:[], skus:[] },
  { id:'seed-acc-chaps', text:'TIE & HANKY', bgColor:'rgba(168,85,247,0.9)', textColor:'#fff', position:'bottom-right', visibility:'both', category:'accessories', fits:[], customers:[], brands:['CHAPS'], skus:[] },
  { id:'seed-acc-shaq', text:'TIE', bgColor:'rgba(168,85,247,0.9)', textColor:'#fff', position:'bottom-right', visibility:'both', category:'accessories', fits:[], customers:[], brands:['SHAQ'], skus:[] },
];
// Built-in rules that must render even when the S3 list predates them (the S3
// list wins over the seeds as soon as it holds one rule). Merged by id after
// every load — mirrors the desktop's _ensureBuiltinBanners.
const BANNER_BUILTIN_IDS = ['seed-bd'];
function ensureBuiltinBanners(rules) {
  const out = Array.isArray(rules) ? [...rules] : [];
  BANNER_BUILTIN_IDS.forEach(id => {
    if (!out.some(r => r && r.id === id)) {
      const seed = BANNER_RULES_SEED.find(r => r.id === id);
      if (seed) out.push({ ...seed });
    }
  });
  return out;
}

// ═══════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════

// Style override lookup — matches desktop logic including prefix wildcard keys (keys ending with '-')
function getStyleOverride(sku, overrides) {
  if (!sku || !overrides) return null;
  const skuUpper = sku.toUpperCase().split("-")[0]; // base style
  // 1. Exact match
  if (overrides[skuUpper]) return overrides[skuUpper];
  // 2. Full SKU with size match
  const fullUpper = sku.toUpperCase();
  if (overrides[fullUpper]) return overrides[fullUpper];
  // 3. Prefix match — keys ending with '-' match any SKU starting with that prefix
  for (const key of Object.keys(overrides)) {
    if (key.endsWith('-')) {
      const prefix = key.slice(0, -1);
      if (skuUpper.startsWith(prefix) || fullUpper.startsWith(prefix)) return overrides[key];
    }
  }
  return null;
}

// Folder name mapping for brands whose S3 folder doesn't match brand_abbr
// size: "small" (default), "grid", or "full" / true for the original
function getImageUrl(item, styleOverrides, size = "small") {
  const w = (size === true || size === "full") ? 0 : (THUMB_W[size] || THUMB_W.small);
  // Check for base64 image override first (matches desktop priority)
  if (styleOverrides) {
    const ov = getStyleOverride(item.sku, styleOverrides);
    if (ov && ov.image) {
      // Lite overrides: the embedded photo by content hash (the URL changes with the photo)
      if (ov.image.startsWith("/image/ovr/")) {
        const sep = ov.image.includes("?") ? "&" : "?";
        return `${API_URL}${ov.image}${w ? `${sep}w=${w}` : ""}`;
      }
      // Add cache-buster to S3/HTTP URLs so updated images aren't served stale from browser cache
      if (ov.image.startsWith('http')) {
        const sep = ov.image.includes('?') ? '&' : '?';
        return `${ov.image}${sep}v=${_imageCacheVersion}`;
      }
      return ov.image; // base64 data URLs pass through unchanged
    }
  }
  const fullSku = (item.sku || "").toUpperCase();
  const baseStyle = fullSku.split("-")[0];
  const brand = item.brand_abbr || item.brand || "";
  // A variant or size SKU (BUCHPT309SLS-V, 1PDKTS125SLS-LT) can have its own photo in
  // STYLE OVERRIDES under the full SKU; the server serves that one first (Sep 10 2026).
  const skuParam = fullSku !== baseStyle ? `&sku=${encodeURIComponent(fullSku)}` : "";
  const sizeParam = w ? `&w=${w}` : "";
  return `${API_URL}/image/${baseStyle}?brand=${brand}${skuParam}${sizeParam}&v=${_imageCacheVersion}`;
}

function getFabricFromSKU(sku, styleOverrides) {
  if (!sku || sku.length < 6) return { code: "—", description: "Unknown" };
  // Check style override for fabrication (matches desktop)
  if (styleOverrides) {
    const ov = getStyleOverride(sku, styleOverrides);
    if (ov && ov.fabrication) {
      return { code: ov.fabricCode || sku.substring(4, 6).toUpperCase(), description: ov.fabrication };
    }
  }
  // SKU structure: [0-1] customer + [2-3] brand + [4-5] fabric + [6-9] style# + [9-10] fit + [11] collar
  const brand = sku.substring(2, 4).toUpperCase();
  const code = sku.substring(4, 6).toUpperCase();
  let desc = FABRIC_RULES[code] || code;
  // Special brand overrides
  if (brand === "CH" && code === "YD") desc = "50% Microfiber / 50% Polyester Yarn Dye";
  if (brand === "CH" && code === "PT") desc = "97% Polyester / 3% Spandex (150D STRETCH)";
  if (brand === "BE" && code === "YD") desc = "77% Poly / 20% Cotton / 3% Spandex";
  // USPA: CD fabric is different from generic Cotton Dobby
  if (brand === "US" && code === "CD") desc = "65% Polyester / 35% Cotton";
  // PP on pants → different description than PP on shirts
  const base = sku.split("-")[0].toUpperCase();
  if (code === "PP" && base.length >= 9 && base[6] === "P" && /\d/.test(base[7])) desc = "100% Polyester Woven Pant";
  return { code, description: desc };
}

// Mirrors desktop fitCodeToLabel(code, sku).
// When isPants(sku), looks up PANTS_FIT_CODES first — so codes like SR/SE/SH
// resolve to "Slim Fit / Reg Button" / "Slim Fit / Extended Button" /
// "Slim Fit / Hook & Eye Closure" instead of the shirt-biased meanings
// ("Regular Fit Short Sleeve" / "Slim Fit Extended Button" / etc.).
function getFitFromSKU(sku, styleOverrides) {
  if (!sku || sku.length < 3) return "Unknown";
  // Style-override fit label wins over everything (matches desktop)
  if (styleOverrides) {
    const ov = getStyleOverride(sku, styleOverrides);
    if (ov && ov.fit) return ov.fit;
  }
  const code = extractFitCode(sku);
  // Pants context first — uses PANTS_FIT_CODES so collision codes resolve correctly
  if (typeof isPants === 'function' && isPants(sku) && PANTS_FIT_CODES[code]) {
    return PANTS_FIT_CODES[code];
  }
  // Shirt / legacy / default
  return FIT_CODES[code] || code || "Unknown";
}

const SIZE_PACKS = {
  "Slim Fit": { master_qty:36, inner_qty:9, sizes:[["14-14.5 / 32-33",4],["15-15.5 / 32-33",8],["15-15.5 / 34-35",4],["16-16.5 / 32-33",4],["16-16.5 / 34-35",8],["17-17.5 / 34-35",8]] },
  "Regular Fit": { master_qty:36, inner_qty:9, sizes:[["15-15.5 / 32-33",8],["15-15.5 / 34-35",8],["16-16.5 / 32-33",4],["16-16.5 / 34-35",4],["17-17.5 / 34-35",4],["17-17.5 / 36-37",4],["18-18.5 / 36-37",4]] },
  "Von Dutch": { master_qty:36, inner_qty:9, sizes:[["S (14-14.5)",6],["M (15-15.5)",8],["L (16-16.5)",8],["XL (17-17.5)",8],["XXL (18-18.5)",6]] }
};

// Specific-size SKUs (AMNASU576SLP-1515.53233 etc): the case is a solid pack
// of exactly that size. Modern bases only (legacy excluded); bare -V is a
// style variant, not a size. Mirrors the desktop parseSizedSkuLabel.
function parseSizedSkuLabel(sku) {
  const s = String(sku || "").toUpperCase().trim();
  const di = s.indexOf("-");
  if (di < 0) return null;
  const base = s.slice(0, di);
  if (!/^[A-Z]{6}\d{3}[A-Z]{2,3}$/.test(base)) return null;
  let suf = s.slice(di + 1);
  if (suf.endsWith("-FBA")) suf = suf.slice(0, -4);
  if (suf.endsWith("-V")) suf = suf.slice(0, -2);
  if (!suf || suf === "V" || suf === "FBA") return null;
  const neckOk = n => { const x = parseFloat(n); return x >= 13 && x <= 23; };
  const slOk = n => { const x = parseFloat(n); return x >= 28 && x <= 40; };
  let m;
  if ((m = suf.match(/^(\d{2})(\d{2}(?:\.\d)?)(\d{2})(\d{2})$/))) {
    return (neckOk(m[1]) && neckOk(m[2]) && slOk(m[3]) && slOk(m[4])) ? `${m[1]}-${m[2]} / ${m[3]}-${m[4]}` : null;
  }
  if ((m = suf.match(/^(\d{2}(?:\.\d)?)-(\d{2}(?:\.\d)?)(\d{2})\/(\d{2})$/))) {
    return (neckOk(m[1]) && neckOk(m[2]) && slOk(m[3]) && slOk(m[4])) ? `${m[1]}-${m[2]} / ${m[3]}-${m[4]}` : null;
  }
  if ((m = suf.match(/^(\d{2}(?:\.\d)?)-(\d{2})(?:\/(\d{2}))?$/))) {
    return (neckOk(m[1]) && slOk(m[2]) && (!m[3] || slOk(m[3]))) ? `${m[1]} / ${m[2]}${m[3] ? "-" + m[3] : ""}` : null;
  }
  if (/^(XS|S|M|L|XL|XXL|XXXL|[2-4]XL|ST|MT|LT|XLT|[2-3]XLT)$/.test(suf)) return suf;
  return null;
}

// order = a production order: its own pack when that order is packed another way than the style.
function getSizePack(sku, brandAbbr, prepackDefaults, styleOverrides, order) {
  const info = _getSizePackBase(sku, brandAbbr, prepackDefaults, styleOverrides, order);
  const sized = parseSizedSkuLabel(sku);
  if (!sized) return info;
  // an override keyed EXACTLY to this sized SKU still wins (deliberate choice)
  const skuU = String(sku || "").toUpperCase();
  const exact = styleOverrides && styleOverrides[skuU];
  if (exact && exact.sizePack && Array.isArray(exact.sizePack.sizes) && exact.sizePack.sizes.length > 0) return info;
  const mq = parseInt(info.master_qty, 10) || 36;
  return { master_qty: mq, inner_qty: info.inner_qty, sizes: [[sized, mq]], _sized: sized };
}

// ── Size packs read from the filed packing lists and production orders (Dec 28 2026) ──
// The server sends them with /prepack-defaults: {on, packs: [[master, inner, sizes], ...],
// styles: {STYLE: index}}. Priority: Override Tool, then this, then the rules, like the desktop
// (getAutoPack) and the server's exports. Where a pack came from shows on the desktop admin window only.
let _autoPacks = null;
function setAutoPacks(data) { _autoPacks = data && data.on ? { packs: data.packs || [], styles: data.styles || {}, po: data.po || {} } : null; }
function _autoPackBase(sku) {
  const m = String(sku || "").toUpperCase().split(" ")[0].match(/(?:^|[^A-Z0-9])([A-Z]{6}\d{3}[A-Z]{3}|[A-Z]{7}\d{2}[A-Z]{3})(?![A-Z0-9])/);
  return m ? m[1] : "";
}
// "14-14.5 (S)", "S (14-14.5)" and "S" are the same size
function _packSizeKey(name) {
  const t = String(name || "").toUpperCase().trim().replace(/^SMALL\b/, "S").replace(/^MEDIUM\b/, "M")
    .replace(/^(\d?)(X*)[- ]?LARGE\b/, (_, n, x) => n ? n + "XL" : x.length > 1 ? x.length + "XL" : x + "L");
  let m;
  if ((m = t.match(/^(\d{2}(?:\.5)?)(?:-\d{2}(?:\.5)?)?\s*\/\s*(\d{2})/))) return "N" + m[1] + "/" + m[2];
  if ((m = t.match(/^(\d{2})\s*X\s*(\d{2})$/))) return "W" + m[1] + "X" + m[2];
  if ((m = t.match(/^(\d{2})\s*(?:X\s*)?(S|R|L)(?:HORT|EG|EGULAR|ONG)?$/))) return "C" + m[1] + m[2];
  const a = (m = t.match(/\(([A-Z0-9]{1,4})\)/)) || (m = t.match(/^([A-Z0-9]{1,4})(?:\s*\(|$)/)) ? m[1] : t;
  return "A" + ({ XXL: "2XL", XXXL: "3XL" }[a] || a);
}
function _orderPackIndex(sku, order) {   // undefined when the order is packed like the style
  const own = _autoPacks && order ? _autoPacks.po[_autoPackBase(sku)] : null;
  return own ? own[String(order).replace(/\s/g, "").toUpperCase()] : undefined;
}
function getAutoPack(sku, rule, order) {
  const base = _autoPacks ? _autoPackBase(sku) : "";
  const row = base && _autoPacks.packs[_orderPackIndex(sku, order) ?? _autoPacks.styles[base]];
  if (!row) return null;
  const names = {};
  ((rule && rule.sizes) || []).forEach(x => { names[_packSizeKey(x[0])] = x[0]; });
  return { master_qty: row[0], inner_qty: row[1] || "", sizes: row[2].map(x => [names[_packSizeKey(x[0])] || x[0], x[1]]) };
}

function _getSizePackBase(sku, brandAbbr, prepackDefaults, styleOverrides, order) {
  // Check style override sizePack first (matches desktop). An override with an
  // EMPTY size list is skipped, like desktop _getSizePackInfoBase and every server
  // export: it is incomplete data and would hide the rule (Von Dutch jewelry).
  if (styleOverrides) {
    const ov = getStyleOverride(sku, styleOverrides);
    if (ov && ov.sizePack && Array.isArray(ov.sizePack.sizes) && ov.sizePack.sizes.length > 0) return ov.sizePack;
  }
  // Then what the style really ships in, else the prepack rule (scoring system matches desktop)
  const matched = prepackDefaults && prepackDefaults.length > 0 ? matchPrepackDefault(sku, brandAbbr, prepackDefaults) : null;
  const auto = getAutoPack(sku, matched, order);
  if (auto) return auto;
  if (matched) return matched;
  // Fallback to hardcoded
  if (brandAbbr === "VD") return SIZE_PACKS["Von Dutch"];
  const fit = getFitFromSKU(sku, styleOverrides);
  return SIZE_PACKS[fit] || SIZE_PACKS["Regular Fit"];
}

function matchPrepackDefault(sku, brandAbbr, prepackDefaults) {
  if (!prepackDefaults || prepackDefaults.length === 0) return null;
  const skuUpper = sku.toUpperCase().trim();
  const base = skuUpper.split('-')[0];
  const brandUp = (brandAbbr || '').toUpperCase().trim();
  // Customer = the style's first two letters, the same as the desktop admin view
  // (_currentPrepackCustomer) and the server exports (_export_customer), so
  // customer-specific size rules show here too.
  const custUp = skuUpper.substring(0, 2);
  const fit = extractFitCode(sku);
  const fab = base.length >= 6 ? base.substring(4, 6).toUpperCase() : '';

  // SKU-specific assignment first
  const skuMatch = prepackDefaults.find(d =>
    (d.skus || []).some(s => {
      const su = s.toUpperCase().trim();
      return su && (su === skuUpper || su === base || skuUpper.startsWith(su));
    })
  );
  if (skuMatch) return skuMatch;

  // Score-based dimension matching with Specific/Umbrella tiers.
  // TIER A (Specific) = rule has BOTH category AND fabrics set — always beats Umbrella.
  // TIER B (Umbrella) = everything else. Tiebreaker: weighted dimension count.
  //   brand = 2, customer = 2 (harder constraints — "who the item is FOR")
  //   category = 1, fit = 1, fabric = 1 (softer constraints — "what the item IS")
  let bestRule = null, bestFabSpec = -1, bestScore = -1;
  for (const d of prepackDefaults) {
    // Rules that explicitly list SKUs should ONLY match via the SKU-specific path above —
    // never act as a catch-all through dimension scoring. Otherwise a rule with a SKU list
    // and category='any' silently matches every item via score=0 and beats targeted rules.
    // Mirrors desktop matchPrepackDefault and backend _add_size_charts.
    const dSkus = (d.skus || []).filter(s => s && s.trim());
    if (dSkus.length > 0) continue;

    const rCat = d.category || 'any';
    // Inclusive category match — a BC Carpenter matches 'pants', 'sportswear', AND 'young_men' rules
    if (rCat !== 'any' && !matchesCategory(sku, brandAbbr, rCat, true)) continue;
    const rFits = _ruleFits(d);
    if (rFits.length > 0 && !rFits.includes(fit)) continue;
    const rCusts = _ruleCustomers(d);
    if (rCusts.length > 0 && (!custUp || !rCusts.map(c => c.toUpperCase()).includes(custUp))) continue;
    const rBrands = _ruleBrands(d);
    if (rBrands.length > 0 && (!brandUp || !rBrands.map(b => b.toUpperCase()).includes(brandUp))) continue;
    const rFabs = _ruleFabrics(d);
    if (rFabs.length > 0 && (!fab || !rFabs.map(f => f.toUpperCase()).includes(fab))) continue;

    const isSpecific = (rCat !== 'any' && rFabs.length > 0) ? 1 : 0;
    let score = 0;
    if (rCat !== 'any')       score += 1;
    if (rFits.length > 0)     score += 1;
    if (rCusts.length > 0)    score += 2;
    if (rBrands.length > 0)   score += 2;
    if (rFabs.length > 0)     score += 1;

    if (isSpecific > bestFabSpec ||
        (isSpecific === bestFabSpec && score > bestScore)) {
      bestFabSpec = isSpecific;
      bestScore = score;
      bestRule = d;
    }
  }
  return bestRule;
}

function sortBrands(entries) {
  return entries.sort((a, b) => {
    const ia = BRAND_ORDER.indexOf(a[0]);
    const ib = BRAND_ORDER.indexOf(b[0]);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return (a[1].full_name || a[0]).localeCompare(b[1].full_name || b[0]);
  });
}

// The combined All Brands page, like the All Brands tile on the online catalog and the
// desktop (David, Nov 11 2026). It is never a key in `brands`: the page is put together from
// the brands in view, so the brand list, its totals and the exports never count a style twice.
const ALL_BRANDS = "__ALL__";
const ALL_BRANDS_PAGE = 120;   // styles drawn at a time on the All Brands page (Show more adds the next)
// the All Brands page's name for its brand pick: every brand, one or two names, or a count
function allBrandsTitle(picks, brands) {
  if (!picks || !picks.length) return "All Brands";
  const name = a => (brands[a] || BRAND_MAPPING[a] || {}).full_name || a;
  return picks.length <= 2 ? picks.map(name).join(" + ") : `${picks.length} Brands`;
}

// ═══════════════════════════════════════════
// SMART ROUTING ENGINE (mobile)
// ═══════════════════════════════════════════
// Mirrors desktop's `_routeBaseStyle` + `_buildSmartRoutingCache`. Replaces
// legacy warehouse-first FIFO with start-date-aware routing. See desktop's
// rebuildAppData() doc-comment for the full design rationale.
//
// SKU matching is EXACT (no base-style fallback): an order/APO must match a
// row's full SKU 1:1 to consume against it. Per-row reconciliation: each row's
// matched demand must equal its |committed|+|allocated| within tolerance — if
// any row fails, the whole base-style group falls back to legacy FIFO.
//
// Per-row warehouse share is derived from CONSUMER TAGS — each demand item is
// tagged with its target SKU when it consumes a slot, so the per-row split is
// exact rather than heuristic.

// ═══════════════════════════════════════════
// FOB (overseas-pickup) CUSTOMERS
// ═══════════════════════════════════════════
// Customers in this list collect their goods directly from the factory
// overseas. For their orders, smart routing uses production ETD (ex-factory
// date) instead of US warehouse arrival when checking feasibility against a
// PO start date — they're not waiting for the goods to land stateside.
// They also never draw from the US warehouse, and if a production batch is
// short, they roll FORWARD to the next production by ETD (never backward).
//
// Matched by CUSTOMER CODE from the open orders feed (o.customer), not by
// friendly name. Codes distinguish 'TJXUK' from 'TJXAU' from 'TJMA' cleanly.
// CURATED — edit this array to add/remove FOB accounts.
const FOB_CUSTOMER_CODES = [
  // CENT1 (Century 21) is NOT an FOB account (David, Oct 1 2026)
  "GLOB",    // BBZ (Global)
  "BFL",     // Brands for Less
  "TJXAU",   // TJX Australia
  "TJXUK",   // TJX UK / TK Maxx
  "HALF",    // Half Price
  "MULT",    // Multi Brands (Promoda)
  "MULT1",   // Multi Brands (alternate code)
];
const _FOB_CUSTOMER_SET = new Set(FOB_CUSTOMER_CODES.map(c => c.toUpperCase().trim()));
function _isFobCustomer(customerCode) {
  if (!customerCode) return false;
  return _FOB_CUSTOMER_SET.has((customerCode || "").toString().toUpperCase().trim());
}

// ── ONE-TIME NJ EXCEPTION (David, Sep 30 2026) ───────────────────────────
// TMVDSL032SSE ONLY. Its goods were rushed to NJ for Burlington's PO, so this style's
// open orders take its NJ units first (the NJ-landing lot now, the NJ warehouse stock
// once it lands) instead of NJ being the last resort, and the PO lines up with the NJ
// units exactly. On customer sheets those NJ units and the order they cover drop out
// together, so the other delivery shows as free. David: "a one time update for the
// smart routing and should never be used again". Do not add styles or reuse this. It
// switches itself off after Dec 31 2026. Mirrors the desktop _oneTimeNjFirst.
function _oneTimeNjFirst(sku) {
  return String(sku || "").toUpperCase() === "TMVDSL032SSE"
    && Date.now() <= new Date(2026, 11, 31, 23, 59, 59).getTime();
}
// Customer sheets: the one-time style's NJ units across its base and size rows (once the
// goods land the feed puts them on 'TMVDSL032SSE-S'... rows, not on the row with the order).
function _oneTimeNjStyleNj(rows) {
  if (!_oneTimeNjFirst("TMVDSL032SSE")) return 0;
  return (rows || []).reduce((t, r) => {
    const s = String((r && r.sku) || "").toUpperCase();
    return t + ((s === "TMVDSL032SSE" || s.startsWith("TMVDSL032SSE-") || s.startsWith("TMVDSL032SSE "))
      ? Math.max(0, +r.nj || 0) : 0);
  }, 0);
}
// Customer sheets: how much of this row's order deduction the NJ units just removed from it
// covered (0 for every other style).
function _oneTimeNjCover(row, removedUnits) {
  if (!row || !_oneTimeNjFirst(row.sku)) return 0;
  return Math.max(0, Math.min(+removedUnits || 0, Math.abs(+row.committed || 0)));
}
function _oneTimeNjUncommit(row, cover) {
  const c = +row.committed || 0;
  row.committed = c < 0 ? c + cover : Math.max(0, c - cover);
  if (row._overseas_deducted) row._overseas_deducted = Math.max(0, row._overseas_deducted - cover);
}

// exact = route one style number only (the app's routing map and the routing popup, like the
// desktop _routeSku): its own rows, its own ledger lines, the desktop's 10% gate, no pooling with
// sibling rows. njExtra = the one-time NJ style's NJ units on its size rows.
function _routeBaseStyleMobile(baseStyle, inventory, prodData, openOrdersData, apoData, allocationData, suppressionOverrides, exact = false, njExtra = 0) {
  const matchingRows = inventory.filter(r => exact
    ? (r.sku || "").toUpperCase() === baseStyle
    : (r.sku || "").toUpperCase().split("-")[0] === baseStyle);
  if (matchingRows.length === 0) return null;

  const warehouseTotal = matchingRows.reduce(
    (s, r) => s + (r.jtw||0)+(r.tr||0)+(r.dcw||0)+(r.qa||0)+(r.nj||0)+(r.abfi||0), 0
  );
  const totalDeduction = matchingRows.reduce(
    (s, r) => s + Math.abs(r.committed||0) + Math.abs(r.allocated||0), 0
  );
  if (totalDeduction === 0) return null;

  const today = new Date(); today.setHours(0,0,0,0);
  // SUPPLY POOL MUST MATCH THE SUPPRESSION TOOL. A production batch that
  // arrival-suppression treats as a phantom duplicate of warehouse stock (goods
  // already landed, ledger not yet cleared) is NOT real overseas supply — the
  // views subtract it via _getSuppressedIncoming(), so routing must exclude it
  // too. Otherwise a demand claim parks on the suppressed batch
  // (warehouseConsumed stays 0) and the warehouse/ATS view shows the order as
  // un-deducted while the total view deducts it. The same suppression test
  // drops suppressed batches so the only remaining supply is what the rest of
  // the app agrees exists (warehouse + non-suppressed productions). The pool is
  // every size of the style (getProductionForSku reads one row's own lines).
  const productions = (exact ? getProductionForSku(baseStyle, prodData) : getProductionForBaseStyle(baseStyle, prodData))
    .filter(p => !_isProductionSuppressed(warehouseTotal, p, matchingRows[0].sku, suppressionOverrides))
    .sort((a, b) => (a.arrival || a.etd || new Date("2099-01-01")) - (b.arrival || b.etd || new Date("2099-01-01")));

  // NJ = LAST RESORT (mirrors desktop _routeSku, David Sep 4 2026): NJ warehouse
  // stock is its own slot (nj: true) and productions landing in NJ/AE/AW are
  // flagged; both are visited after every other slot, and a dated order only
  // takes NJ in the feasibility pass when the style has no other supply.
  const NJ_LANDING_WH = ["NJ", "AE", "AW", "ABFI"];
  const njTotal = matchingRows.reduce((s, r) => s + Math.max(0, r.nj || 0), 0);
  const abfiTotal = matchingRows.reduce((s, r) => s + Math.max(0, r.abfi || 0), 0);   // second restricted warehouse (Sep 9 2026)
  const otherWarehouse = warehouseTotal - njTotal - abfiTotal;
  const slots = [];
  if (otherWarehouse > 0) {
    slots.push({ type: "warehouse", po: null, originalUnits: otherWarehouse, units: otherWarehouse, arrival: today, etd: null, fob_flag: false, fob_note: "", nj: false, consumers: [] });
  }
  // one-time NJ style: its landed NJ stock sits on its size rows (desktop _oneTimeNjSizedNj)
  const njSlotUnits = njTotal + Math.max(0, njExtra || 0);
  if (njSlotUnits > 0) {
    slots.push({ type: "warehouse", po: null, originalUnits: njSlotUnits, units: njSlotUnits, arrival: today, etd: null, fob_flag: false, fob_note: "", nj: true, landing: "NJ", consumers: [] });
  }
  if (abfiTotal > 0) {
    slots.push({ type: "warehouse", po: null, originalUnits: abfiTotal, units: abfiTotal, arrival: today, etd: null, fob_flag: false, fob_note: "", nj: true, landing: "ABFI", consumers: [] });
  }
  productions.forEach(p => {
    if ((p.units || 0) > 0) {
      slots.push({
        type: "production",
        po: p.production,
        poName: p.poName,
        originalUnits: p.units,
        units: p.units,
        arrival: p.arrival,
        etd: p.etd,
        fob_flag: !!p.fob_flag,
        fob_note: p.fob_note || "",
        landing: String(p.warehouse || "").toUpperCase(),
        nj: NJ_LANDING_WH.includes(String(p.warehouse || "").toUpperCase()),
        consumers: []
      });
    }
  });
  const hasNonNj = slots.some(s => !s.nj && s.units > 0);
  const slotsNjLast = [...slots.filter(s => !s.nj), ...slots.filter(s => s.nj)];

  // Exact-SKU demand items
  const allSkus = new Set(matchingRows.map(r => (r.sku || "").toUpperCase()));
  const orders = (openOrdersData || [])
    .filter(o => o && o.style && allSkus.has(o.style.toUpperCase()))
    .map(o => ({
      ...o,
      _qty: (parseInt(o.openQty)||0) + (parseInt(o.pickQty)||0),
      _startDate: o.startDate ? new Date(o.startDate) : null,
      _targetSku: o.style.toUpperCase(),
      // FOB lookup uses o.customer (open orders customer code, e.g. HALF/TJXUK)
      _isFob: _isFobCustomer(o.customer)
    }))
    .filter(o => o._qty > 0);

  const apos = (apoData || [])
    .map((e, idx) => ({ ...e, _sheetOrder: idx }))
    .filter(e => e && e.style && allSkus.has(e.style.toUpperCase()))
    .map(e => ({ customer: (e.customer||"—").toString(), qty: parseInt(e.qty)||0, sheetOrder: e._sheetOrder, targetSku: e.style.toUpperCase() }))
    .filter(a => a.qty > 0)
    .sort((a, b) => a.sheetOrder - b.sheetOrder);

  const vws = (allocationData || [])
    .filter(a => a && a.sku && allSkus.has(a.sku.toUpperCase()))
    .map(a => ({ customer: a.customer || "VW", qty: parseInt(a.qty)||0, sku: a.sku, targetSku: a.sku.toUpperCase(), source: "vw" }))
    .filter(v => v.qty > 0);

  // Per-row reconciliation
  const demandBySku = {};
  orders.forEach(o => { demandBySku[o._targetSku] = (demandBySku[o._targetSku]||0) + o._qty; });
  apos.forEach(a => { demandBySku[a.targetSku]   = (demandBySku[a.targetSku]||0) + a.qty; });
  vws.forEach(v => { demandBySku[v.targetSku]    = (demandBySku[v.targetSku]||0) + v.qty; });

  for (const row of matchingRows) {
    const skuU = (row.sku||"").toUpperCase();
    const rowDemand = demandBySku[skuU] || 0;
    const rowDeduction = Math.abs(row.committed||0) + Math.abs(row.allocated||0);
    if (rowDeduction === 0 && rowDemand === 0) continue;
    const tol = Math.max(100, rowDeduction * (exact ? 0.10 : 0.05));   // exact: the desktop _routeSku gate
    if (Math.abs(rowDemand - rowDeduction) > tol) return null;
  }

  // Route orders: tightest start date first.
  // For each order, allocate based on its pickup mode:
  //   FOB customer:
  //     Pass 0 — drain FOB-flagged slots first (no firm ETD, exist for FOB)
  //     Pass 1 — latest-feasible by ETD on dated production slots (skip warehouse)
  //     Pass 2 — forward roll: next production by ETD ascending
  //   Warehouse-mode customer (default):
  //     Pass 1 — latest-feasible by arrival on dated slots (skip FOB slots —
  //              no firm date to verify ship window). Warehouse always feasible.
  //     Pass 2 — FIFO fallback (then FOB slots as last resort)
  orders.sort((a, b) => (a._startDate || new Date("2099-12-31")) - (b._startDate || new Date("2099-12-31")));
  orders.forEach(o => {
    let needed = o._qty;
    const isFob = o._isFob;
    const effDeadline = o._startDate ? new Date(Math.max(today.getTime(), o._startDate.getTime())) : null;

    // ── One-time NJ exception (_oneTimeNjFirst): this style's orders take its NJ units
    // first (NJ stock, then NJ-landing lots by arrival); the rest routes normally below.
    if (_oneTimeNjFirst(baseStyle)) {
      const njFirst = slots.filter(s => s.nj).sort((a, b) =>
        ((a.type === "warehouse" ? 0 : 1) - (b.type === "warehouse" ? 0 : 1))
        || ((a.arrival || new Date("2099-12-31")) - (b.arrival || new Date("2099-12-31"))));
      for (const s of njFirst) {
        if (needed <= 0) break;
        if (s.units <= 0) continue;
        if (s.type === "warehouse" && isFob) continue;   // FOB never takes US stock
        const take = Math.min(s.units, needed);
        s.units -= take;
        // still late when the lot lands after the order's start date
        const late = s.type === "production" && !!(o._startDate && s.arrival && s.arrival > o._startDate);
        s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob, _oneTimeNj: true, _forced: late });
        needed -= take;
      }
    }

    // ── PASS 0 (FOB customers only): drain FOB-flagged slots first ──
    if (isFob) {
      for (const s of slots) {
        if (needed <= 0) break;
        if (!s.fob_flag || s.type !== "production" || s.units <= 0) continue;
        const take = Math.min(s.units, needed);
        s.units -= take;
        s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob: true });
        needed -= take;
      }
    }

    // ── PASS 1: latest-feasible on dated slots ──
    // For FOB: compare against ETD, skip warehouse.
    // For warehouse-mode: compare against arrival, allow warehouse.
    // Both: skip FOB-flagged slots here (FOB customers already used them in Pass 0,
    // warehouse customers shouldn't take dateless slots in the latest-feasible pass).
    const feasible = slots
      .filter(s => {
        if (s.units <= 0) return false;
        if (s.nj && hasNonNj) return false;   // NJ only when it is the style's ONLY supply
        if (s.fob_flag) return false;
        if (s.type === "warehouse") return !isFob;
        const slotDate = isFob ? (s.etd || s.arrival) : s.arrival;
        if (!effDeadline) return true;
        return !slotDate || slotDate <= effDeadline;
      })
      .sort((a, b) => (b.arrival || new Date("1900-01-01")) - (a.arrival || new Date("1900-01-01")));
    for (const s of feasible) {
      if (needed <= 0) break;
      const take = Math.min(s.units, needed);
      s.units -= take;
      s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob });
      needed -= take;
    }

    // ── PASS 2: forced fallback (shortfall) ──
    if (needed > 0) {
      if (isFob) {
        // Forward roll: next production by ETD ASC (never warehouse, never FOB
        // slot — those were already tried in Pass 0)
        const fobForward = slots
          .filter(s => s.type === "production" && !s.fob_flag && s.units > 0)
          .sort((a, b) => {
            if (!!a.nj !== !!b.nj) return a.nj ? 1 : -1;   // NJ-landing batches roll last
            return (a.etd || a.arrival || new Date("2099-12-31")) - (b.etd || b.arrival || new Date("2099-12-31"));
          });
        for (const s of fobForward) {
          if (needed <= 0) break;
          const take = Math.min(s.units, needed);
          s.units -= take;
          s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob: true, _forced: true });
          needed -= take;
        }
        // ABSOLUTE LAST RESORT (FOB) — warehouse fallback. If no production
        // slots exist for an FOB style, the claim would otherwise be silently
        // dropped while the ATS sheet still shows a deduction. Pull from
        // warehouse with a flag so the routing modal can surface the anomaly.
        if (needed > 0) {
          for (const s of slots) {
            if (needed <= 0) break;
            if (s.type !== "warehouse" || s.units <= 0) continue;
            const take = Math.min(s.units, needed);
            s.units -= take;
            s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob: true, _forced: true, _fobWarehouseFallback: true });
            needed -= take;
          }
        }
      } else {
        // Warehouse-mode forced fallback: any remaining slot, FOB-flagged absolute last
        const fallback = slots
          .filter(s => s.units > 0)
          .sort((a, b) => {
            // NJ absolute last, then non-FOB first, then by arrival ASC
            if (!!a.nj !== !!b.nj) return a.nj ? 1 : -1;
            if (a.fob_flag !== b.fob_flag) return a.fob_flag ? 1 : -1;
            return (a.arrival || new Date("2099-12-31")) - (b.arrival || new Date("2099-12-31"));
          });
        for (const s of fallback) {
          if (needed <= 0) break;
          const take = Math.min(s.units, needed);
          s.units -= take;
          s.consumers.push({ kind: "order", customer: o.customer || o.customerFull || "—", orderNo: o.orderNo || o.ctrlNo || "", units: take, startDate: o._startDate, targetSku: o._targetSku, isFob: false, _forced: true });
          needed -= take;
        }
      }
    }
  });

  // Route APO: sheet order, earliest first. Skip FOB slots in this pass —
  // they're reserved for FOB customer orders. Fall through to FOB slots only
  // if nothing else fits.
  apos.forEach(apo => {
    let needed = apo.qty;
    // Non-FOB slots first
    for (const s of slotsNjLast) {
      if (needed <= 0) break;
      if (s.units <= 0 || s.fob_flag) continue;
      const take = Math.min(s.units, needed);
      s.units -= take;
      s.consumers.push({ kind: "apo", customer: apo.customer, units: take, targetSku: apo.targetSku });
      needed -= take;
    }
    // FOB slots last
    if (needed > 0) {
      for (const s of slotsNjLast) {
        if (needed <= 0) break;
        if (s.units <= 0 || !s.fob_flag) continue;
        const take = Math.min(s.units, needed);
        s.units -= take;
        s.consumers.push({ kind: "apo", customer: apo.customer, units: take, targetSku: apo.targetSku, _forced: true });
        needed -= take;
      }
    }
  });

  // Route VW: same pattern as APO
  vws.forEach(vw => {
    let needed = vw.qty;
    for (const s of slotsNjLast) {
      if (needed <= 0) break;
      if (s.units <= 0 || s.fob_flag) continue;
      const take = Math.min(s.units, needed);
      s.units -= take;
      s.consumers.push({ kind: "vw", customer: vw.customer, units: take, targetSku: vw.targetSku });
      needed -= take;
    }
    if (needed > 0) {
      for (const s of slotsNjLast) {
        if (needed <= 0) break;
        if (s.units <= 0 || !s.fob_flag) continue;
        const take = Math.min(s.units, needed);
        s.units -= take;
        s.consumers.push({ kind: "vw", customer: vw.customer, units: take, targetSku: vw.targetSku, _forced: true });
        needed -= take;
      }
    }
  });

  // Two warehouse slots may exist (non-NJ stock + NJ last-resort stock): aggregate both.
  const warehouseSlots = slots.filter(s => s.type === "warehouse");
  const warehouseSlot = warehouseSlots.length ? warehouseSlots[0] : null;
  const warehouseConsumed = warehouseSlots.reduce((sum, s) => sum + Math.max(0, (s.originalUnits || 0) - s.units), 0);
  const overseasConsumed = Math.max(0, totalDeduction - warehouseConsumed);

  // Per-SKU warehouse from consumer tags (exact)
  const perSkuWarehouse = {};
  matchingRows.forEach(r => { perSkuWarehouse[r.sku] = 0; });
  if (warehouseSlot) {
    const skuToRow = new Map();
    matchingRows.forEach(r => skuToRow.set((r.sku||"").toUpperCase(), r));
    warehouseSlots.flatMap(s => s.consumers || []).forEach(c => {
      const row = skuToRow.get((c.targetSku||"").toUpperCase());
      if (row) perSkuWarehouse[row.sku] += c.units;
    });
    // Cascade overflow if any row claimed more than its physical warehouse
    let overflow = 0;
    matchingRows.forEach(r => {
      const rowWh = (r.jtw||0)+(r.tr||0)+(r.dcw||0)+(r.qa||0)+(r.nj||0)+(r.abfi||0);
      if (!exact && perSkuWarehouse[r.sku] > rowWh) {
        overflow += perSkuWarehouse[r.sku] - rowWh;
        perSkuWarehouse[r.sku] = rowWh;
      }
    });
    if (overflow > 0) {
      for (const r of matchingRows) {
        if (overflow <= 0) break;
        const rowWh = (r.jtw||0)+(r.tr||0)+(r.dcw||0)+(r.qa||0)+(r.nj||0)+(r.abfi||0);
        const spare = rowWh - perSkuWarehouse[r.sku];
        if (spare > 0) {
          const absorb = Math.min(spare, overflow);
          perSkuWarehouse[r.sku] += absorb;
          overflow -= absorb;
        }
      }
    }
  }

  // Per-SKU overseas from the production slots' consumer tags, like the desktop _routeSku: only
  // what production actually gave the SKU. Demand the supply can't cover stays unfulfilled
  // instead of pushing overseas ATS below zero (David, Nov 19 2026). The pool is every size of
  // the style, so a size that took a sibling's lot passes the excess to sizes with incoming to
  // spare, as the warehouse split above does.
  const perSkuOverseas = {};
  matchingRows.forEach(r => { perSkuOverseas[r.sku] = 0; });
  {
    const skuToRow = new Map();
    matchingRows.forEach(r => skuToRow.set((r.sku||"").toUpperCase(), r));
    slots.filter(s => s.type === "production").flatMap(s => s.consumers || []).forEach(c => {
      const row = skuToRow.get((c.targetSku||"").toUpperCase());
      if (row) perSkuOverseas[row.sku] += c.units;
    });
    let overflow = 0;
    let firstOver = null;
    matchingRows.forEach(r => {
      const inc = Math.max(0, r.incoming || 0);
      if (!exact && perSkuOverseas[r.sku] > inc) {
        overflow += perSkuOverseas[r.sku] - inc;
        if (!firstOver) firstOver = r;
        perSkuOverseas[r.sku] = inc;
      }
    });
    for (const r of matchingRows) {
      if (overflow <= 0) break;
      const spare = Math.max(0, r.incoming || 0) - perSkuOverseas[r.sku];
      if (spare > 0) {
        const absorb = Math.min(spare, overflow);
        perSkuOverseas[r.sku] += absorb;
        overflow -= absorb;
      }
    }
    // nowhere left to put it (the feed's incoming is short of the ledger): it stays on the size
    // that claimed it, so the style's total still matches the routing
    if (overflow > 0 && firstOver) perSkuOverseas[firstOver.sku] += overflow;
  }

  return { warehouseConsumed, overseasConsumed, perSkuWarehouse, perSkuOverseas, slots };
}

// Copies of one SKU in the feed merge before routing, like the desktop _buildSmartRoutingCache
// (David's BUGBSA002SLS bug, Aug 13 2026): physical warehouses and incoming add up, committed and
// allocated keep the largest figure (each copy repeats the style's numbers; adding them would
// double the order and trip the reconciliation gate).
function _mergeRoutingRows(inventory) {
  const bySku = new Map();
  const out = [];
  (inventory || []).forEach(item => {
    if (!item || !item.sku) return;
    const k = item.sku.toUpperCase();
    const m = bySku.get(k);
    if (!m) { const c = { ...item }; bySku.set(k, c); out.push(c); return; }
    ["jtw", "tr", "dcw", "qa", "nj", "abfi", "incoming"].forEach(f => { m[f] = (m[f] || 0) + (item[f] || 0); });
    if (Math.abs(item.committed || 0) > Math.abs(m.committed || 0)) m.committed = item.committed;
    if (Math.abs(item.allocated || 0) > Math.abs(m.allocated || 0)) m.allocated = item.allocated;
  });
  return out;
}

// Route one exact style number the way the desktop _routeSku does (rows = the merged feed rows).
// Used by the routing popup; the routing map below does the same with its lists indexed once.
function _routeSkuMobile(sku, rows, prodData, openOrdersData, apoData, allocationData, suppressionOverrides) {
  const key = String(sku || "").toUpperCase();
  let njExtra = 0;
  if (_oneTimeNjFirst(key)) {
    (rows || []).forEach(r => {
      const s = String((r && r.sku) || "").toUpperCase();
      if (s.startsWith(key + "-") || s.startsWith(key + " ")) njExtra += Math.max(0, +r.nj || 0);
    });
  }
  return _routeBaseStyleMobile(key, (rows || []).filter(r => (r.sku || "").toUpperCase() === key),
    prodData, openOrdersData, apoData, allocationData, suppressionOverrides, true, njExtra);
}

// The app's routing map: every style number routed on its own, exactly like the desktop's
// _buildSmartRoutingCache (David, Nov 19 2026: the phone used to pool a style with its -V and size
// rows, so a -V row's stock could fill the main style's order and the two apps' overseas ATS differed).
function _buildSmartRoutingMobile(inventory, prodData, openOrdersData, apoData, allocationData, suppressionOverrides) {
  // Without orders the engine can't make any decisions — return empty map so
  // callers know to fall back to FIFO. Same defense-in-depth as desktop.
  if (!openOrdersData || openOrdersData.length === 0) return {};
  const rows = _mergeRoutingRows(inventory);
  // each style's orders, APO and allocations, indexed once (a route reads only its own)
  const index = (list, keyOf) => {
    const m = new Map();
    (list || []).forEach(x => {
      const k = keyOf(x);
      if (!k) return;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(x);
    });
    return m;
  };
  const ordersBy = index(openOrdersData, o => (o && o.style ? String(o.style).toUpperCase() : ""));
  const apoBy = index(apoData, e => (e && e.style ? String(e.style).toUpperCase() : ""));
  const allocBy = index(allocationData, a => (a && a.sku ? String(a.sku).toUpperCase() : ""));
  const perSku = {};
  rows.forEach(row => {
    const key = (row.sku || "").toUpperCase();
    if (!key) return;
    let njExtra = 0;
    if (_oneTimeNjFirst(key)) {
      rows.forEach(r => {
        const s = (r.sku || "").toUpperCase();
        if (s.startsWith(key + "-") || s.startsWith(key + " ")) njExtra += Math.max(0, +r.nj || 0);
      });
    }
    const result = _routeBaseStyleMobile(key, [row], prodData, ordersBy.get(key) || [], apoBy.get(key) || [],
      allocBy.get(key) || [], suppressionOverrides, true, njExtra);
    if (!result) return;
    perSku[row.sku] = {
      warehouseConsumed: result.perSkuWarehouse[row.sku] || 0,
      overseasConsumed: result.perSkuOverseas[row.sku] || 0
    };
  });
  return perSku;
}

// Apply virtual warehouse allocations to item.committed (matches desktop applyManualAllocationsToInventory).
// Desktop convention: Excel `committed` is negative (e.g. -1000). Virtual allocation qty is positive.
// Subtracting positive from negative makes committed more negative → bigger deduction after Math.abs.
// Previously this modified `allocated` instead, which double-counted when Excel `allocated` was also non-zero.
// Shared by rebuildBrands, the routing map, Analytics and the routing popup.
function applyVwAllocations(inventory, allocationData) {
  const source = [...(inventory || [])];
  if (!allocationData || allocationData.length === 0) return source;
  const allocTotals = {};
  allocationData.forEach(a => {
    const sku = (a.sku || "").toUpperCase();
    if (sku) allocTotals[sku] = (allocTotals[sku] || 0) + (parseInt(a.qty) || 0);
  });
  return source.map(item => {
    const allocQty = allocTotals[(item.sku || "").toUpperCase()] || 0;
    if (allocQty > 0) {
      return { ...item, committed: (item.committed || 0) - allocQty };
    }
    return item;
  });
}

function rebuildBrands(inventory, filterMode = "all", prodData = [], suppressionOverrides = new Set(), deductionAssignments = {}, styleOverrides = {}, warehouseFilter = "all", allocationData = [], openOrdersData = [], apoData = [], smartPerSkuIn = null) {
  const brands = {};
  let source = applyVwAllocations(inventory, allocationData);

  // Build smart routing map. Lookups during the deduction loops below replace
  // legacy "warehouse-first FIFO" with start-date-aware routing per SKU.
  // Empty map → engine falls back to legacy FIFO for every SKU. The app builds it once per
  // data change and passes it in (smartPerSkuIn), so every mode reads the same routing.
  const smartPerSku = smartPerSkuIn || _buildSmartRoutingMobile(source, prodData, openOrdersData, apoData, allocationData, suppressionOverrides);

  if (filterMode === "incoming") {
    source = source.filter(i => (i.incoming || 0) > 0).map(item => {
      const incoming = item.incoming || 0;
      const wh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
      // Arrival suppression
      const suppressedQty = _getSuppressedIncoming(item.sku, prodData, wh, suppressionOverrides);
      const adjustedIncoming = Math.max(0, incoming - suppressedQty);
      if (adjustedIncoming <= 0) return null;
      const ded = Math.abs(item.committed||0)+Math.abs(item.allocated||0);
      let osDed = 0;
      if (ded > 0) {
        const assign = deductionAssignments[item.sku] || null;
        const smart = smartPerSku[item.sku];
        if (assign === 'overseas') {
          osDed = ded;
        } else if (assign === 'warehouse') {
          osDed = 0;
        } else if (smart) {
          // Smart routing: dated orders that didn't NEED warehouse stopped eating it,
          // so overseas absorbs more accurately based on which production each item routes to.
          osDed = smart.overseasConsumed;
        } else {
          // FIFO fallback (no smart routing for this SKU — reconciliation may have failed)
          const whAbsorbed = Math.min(ded, wh);
          osDed = Math.max(0, ded - whAbsorbed);
        }
      }
      return { ...item, incoming: adjustedIncoming, _suppressed_incoming: suppressedQty, total_ats: adjustedIncoming - osDed, total_warehouse: 0, jtw:0,tr:0,dcw:0,qa:0,nj:0,abfi:0, _overseas_deducted: osDed, _display_mode:"overseas" };
    }).filter(Boolean);
  } else if (filterMode === "ats") {
    source = source.map(item => {
      const fullWh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
      // Warehouse sub-filter: show only selected warehouse's qty
      const wh = warehouseFilter === "all" ? fullWh
        : warehouseFilter === "jtw" ? (item.jtw||0)
        : warehouseFilter === "tr" ? (item.tr||0)
        : warehouseFilter === "dcw" ? (item.dcw||0)
        : warehouseFilter === "qa" ? (item.qa||0)
        : warehouseFilter === "nj" ? (item.nj||0)
        : warehouseFilter === "abfi" ? (item.abfi||0) : fullWh;
      if (wh <= 0) return null;
      const ded = Math.abs(item.committed||0)+Math.abs(item.allocated||0);
      const incoming = item.incoming || 0;
      let apply = ded;
      const assign = deductionAssignments[item.sku] || null;
      const smart = smartPerSku[item.sku];
      if (assign === 'overseas') {
        apply = 0;
      } else if (assign === 'warehouse') {
        apply = ded;
      } else if (smart && incoming > 0) {
        // Smart routing: warehouse only takes the demand that genuinely needs it
        apply = smart.warehouseConsumed;
      } else if (incoming > 0) {
        // FIFO fallback: warehouse absorbs what it can, remainder spills
        apply = Math.min(ded, fullWh);
      } else {
        // No incoming — full hit to warehouse (can go negative)
        apply = ded;
      }
      // When sub-filtered, scale the deduction proportionally to this warehouse's share
      let whApply = apply;
      if (warehouseFilter !== "all" && fullWh > 0) {
        whApply = Math.round(apply * (wh / fullWh));
      }
      const sell = wh - whApply;
      // Override individual warehouse fields based on sub-filter
      const displayItem = warehouseFilter === "all" ? item : {
        ...item,
        jtw: warehouseFilter === "jtw" ? (item.jtw||0) : 0,
        tr: warehouseFilter === "tr" ? (item.tr||0) : 0,
        dcw: warehouseFilter === "dcw" ? (item.dcw||0) : 0,
        qa: warehouseFilter === "qa" ? (item.qa||0) : 0,
        nj: warehouseFilter === "nj" ? (item.nj||0) : 0,
        abfi: warehouseFilter === "abfi" ? (item.abfi||0) : 0,
      };
      return { ...displayItem, total_ats: sell, total_warehouse: wh, incoming: 0, _display_mode:"ats" };
    }).filter(Boolean);
  } else {
    // "all" mode: recalculate total_ats client-side (matches main catalog formula)
    // warehouse + incoming - committed - allocated (allows negative for over-allocated)
    source = source.map(item => {
      const wh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
      const incoming = item.incoming || 0;
      const committed = Math.abs(item.committed||0);
      const allocated = Math.abs(item.allocated||0);
      const suppressedQty = _getSuppressedIncoming(item.sku, prodData, wh, suppressionOverrides);
      const adjustedIncoming = Math.max(0, incoming - suppressedQty);
      const total_ats = wh + adjustedIncoming - committed - allocated;
      return { ...item, incoming: adjustedIncoming, _suppressed_incoming: suppressedQty, total_ats, total_warehouse: wh };
    });
  }

  source.forEach(item => {
    if (!item.sku) return;
    let brand = item.brand || "UNKNOWN";
    // Resolve ATS tab-name aliases (e.g. "NM" tab → "NICOLE" platform key)
    const BRAND_ALIASES = { NM: "NICOLE" };
    if (BRAND_ALIASES[brand]) brand = BRAND_ALIASES[brand];
    // The style number decides (VP = Versa, LUCK = Lucky, a modern number's brand code);
    // else the feed's brand, or any 2-letter code when the feed's brand is unknown.
    const named = styleNumberBrand(item.sku);
    if (named) brand = named;
    else if (item.sku.length >= 4) {
      const code = item.sku.substring(2,4).toUpperCase();
      if (SKU_BRAND_CODE_MAP[code] && !BRAND_MAPPING[brand]) brand = SKU_BRAND_CODE_MAP[code];
    }
    item.brand = brand;
    item.brand_abbr = brand;
    item.brand_full = (BRAND_MAPPING[brand]||{}).full_name || brand;
    // Apply brand override from style overrides (takes priority over everything — matches desktop)
    const ov = getStyleOverride(item.sku, styleOverrides);
    if (ov && ov.brand && ov.brand !== brand) {
      brand = ov.brand;
      item.brand = brand;
      item.brand_abbr = brand;
      item.brand_full = (BRAND_MAPPING[brand]||{}).full_name || brand;
    }
    if (!brands[brand]) brands[brand] = { full_name: item.brand_full, logo: (BRAND_MAPPING[brand]||{}).logo || DEFAULT_LOGO, items: [], sku_count: 0, total_ats: 0, total_warehouse: 0 };
    brands[brand].items.push(item);
    brands[brand].sku_count++;
    brands[brand].total_ats += (item.total_ats || 0);
    brands[brand].total_warehouse += (item.total_warehouse || 0);
  });
  return brands;
}

// ─── Product Category Helpers (mirrors main catalog) ─────────
const SPORTSWEAR_COLLARS = new Set(["Z","U","M","N","O","R"]);
const SPORTSWEAR_FABRICS = new Set(["PH","PJ","PL","PO","PW","TH","HE","RB"]);   // RB = Rugby (Sep 3 2026 sheet)
// "(Bottoms)" fabric codes from Style Rules — these are sportswear bottoms (count as pants too)
const SPORTSWEAR_BOTTOM_CODES = new Set(["BC","BR","BH","BA"]);
const SHORT_SLEEVE_FIT_CODES = new Set(["SS","SR","SB","ST","TB"]);   // TB = Short Sleeve Big & Tall (Sep 3 2026 sheet)
// Long-sleeve fit codes (used by isLongSleeveShirt for inclusive sleeve matching).
// Mirrors desktop LONG_SLEEVE_FIT_CODES — anything not in this set or SHORT_SLEEVE_FIT_CODES
// isn't a sleeved-shirt fit code at all. BR/DB (blazers) included so blazer SKUs can match
// a 'long_sleeve' prepack rule.
const LONG_SLEEVE_FIT_CODES = new Set(["SL","RF","TF","MF","BT","BB","TT","WB","BR","DB"]);
const BT_FIT_CODES = new Set(["BT","BB","TT","SB","ST","TB","WB",
  "TE","TH","TR","BJ","BK","BM"]);   // TB = SS Big & Tall (Sep 3 2026); TE/TH/TR = B&T pants, BJ/BK/BM = B&T Bermuda shorts (Sep 18 2026 sheet); WB mirrors desktop
// Brands whose dress pants use the P##X serial convention (position 7 = 'P',
// positions 8-9 digits, position 10 a letter — e.g. ROUSDPP01SRS, PMGBDPP01SRS).
// US Polo pioneered it; Geoffrey Beene followed. Mirrors desktop PANTS_SERIAL_BRANDS
// and backend _PY_PANTS_SERIAL_BRANDS.
const PANTS_SERIAL_BRANDS = new Set(["US","GB"]);
// Young Men fabric codes — positions 4-5 of base SKU (mirrors main catalog)
const YOUNG_MEN_FABRIC_CODES = new Set(["KN","WT","SD","SF","SB","SL","SN","SV","SJ","SH","SG","SS","BC","BR","BH","BA","CO","TH","PO","PW","PJ","PH","PL","HE","RB"]);   // Sep 3 2026 sheet: shackets SN/SV/SJ/SH/SG/SS + Rugby

function isBigAndTall(sku) {
  if (!sku) return false;
  const base = sku.split("-")[0].toUpperCase();
  // Von Dutch special B&T prefixes: WBJ, BTC, BTS, WBK (after customer+brand code)
  if (base.length >= 7 && base.substring(2, 4) === "VD") {
    const vdSuffix = base.substring(4);
    if (vdSuffix.startsWith("WBJ") || vdSuffix.startsWith("BTC") || vdSuffix.startsWith("BTS") || vdSuffix.startsWith("WBK")) return true;
  }
  // the desktop's positional read too (fit slot 9-10), so a key with no collar letter after
  // its fit (JCSHAW008BT, ROBLCH004WB) is Big & Tall on both (Oct 28 2026)
  if (base.length >= 11 && BT_FIT_CODES.has(base.substring(9, 11))) return true;
  return BT_FIT_CODES.has(extractFitCode(sku));
}

function isYoungMen(sku) {
  if (!sku) return false;
  const base = sku.split("-")[0].toUpperCase();
  if (base.length < 6) return false;
  return YOUNG_MEN_FABRIC_CODES.has(base.substring(4, 6));
}

// Inclusive: an item can be BOTH sportswear and young_men (polo fabrics, bottoms, etc.)
function isSportswear(sku, brandAbbr) {
  if (!sku) return false;
  if (getItemCategory(sku, brandAbbr) === "sportswear") return true;
  return isYoungMen(sku);
}

// Blazers — identified SOLELY by the B01–B99 serial at positions 6–8 (per Style
// Rules: "BLAZERS B01-B99"), e.g. HPNAKSB01DBV. Fabric/fit codes are deliberately
// NOT used: private-label SKUs with non-standard structures would be mis-flagged.
// Mirrors desktop isBlazer(). Blazers keep their long_sleeve prepack matching
// (BR/DB are in LONG_SLEEVE_FIT_CODES).
function isBlazer(sku) {
  if (!sku) return false;
  const base = sku.split("-")[0].toUpperCase();
  // Vests (V01–V99) are part of this category — "Blazers/Vests" (David, Sep 4 2026).
  return /^[BV]\d\d$/.test(base.substring(6, 9));
}

// Vests — Style Rules serial range V01-V99 at positions 6-8 (e.g. BUGBRPV01SLS),
// the tailored sibling of B## blazers. Mirrors desktop isVest() (Sep 4 2026).
function isVest(sku) {
  if (!sku) return false;
  const base = sku.split("-")[0].toUpperCase();
  return /^V\d\d$/.test(base.substring(6, 9));
}

// Inclusive: BC/BR/BH/BA (sportswear bottoms) are pants too, not just P##X items
function isPants(sku, brandAbbr) {
  if (!sku) return false;
  if (getItemCategory(sku, brandAbbr) === "pants") return true;
  const base = sku.split("-")[0].toUpperCase();
  if (base.length >= 6 && SPORTSWEAR_BOTTOM_CODES.has(base.substring(4, 6))) return true;
  return false;
}

// Inclusive category match: a single SKU can appear in MULTIPLE filters
// (e.g. a BC Carpenter matches 'pants', 'sportswear', AND 'young_men';
// a VD shacket with fit SS matches 'young_men', 'sportswear', AND 'short_sleeve').
// For non-overlapping categories (big_tall, accessories) falls through to the
// primary-category check via getDetailedCategory.
// A category filter is "all", one category, or a list ticked on the brand page
// (David, Sep 28 2026). A list matches when ANY of its categories matches.
// Totals of the list on screen: the brand tiles follow EVERY filter (category, color,
// fabric, fit, search, delivery dates), as the desktop's tiles do (David, Sep 28 2026).
// A Flow Mode row is one production order: its incoming is that order's share, and a
// style's warehouse stock is counted once however many rows it has.
function listTotals(items) {
  let wh = 0, inc = 0, ats = 0;
  const seen = new Set();
  (items || []).forEach(i => {
    inc += i._flow && i._flow_production ? (i._flow_units || 0) : (i.incoming || 0);
    // A Flow row's own ATS stops at 0, so an oversold style would lose its negative; count
    // the style's ATS once instead, so the tiles read the same with Flow Mode on or off.
    if (!(i._flow && i._style_ats !== undefined)) ats += i.total_ats || 0;
    if (!seen.has(i.sku)) {
      seen.add(i.sku);
      wh += i.total_warehouse || 0;
      if (i._flow && i._style_ats !== undefined) ats += i._style_ats;
    }
  });
  return { wh, inc, ats };
}

// ── Filter-category fixes (David, Oct 28 2026) ──────────────────────────────
// Mirrors the desktop filterCategories() and the API's _py_filter_categories.
//   • Shaq ties carry their T in the THIRD place (JCTSH…). A T in the customer code
//     (JTSHST…, JCPenney's Big & Tall shirt & tie sets) is not a tie.
//   • Von Dutch jewelry (rings, pendants) is Accessories, and every other Von Dutch
//     style shows under Sportswear and Young Men only: graphic wovens sold in S-XL,
//     shackets, pinstripe pants and Bermudas.
//   • A key whose fit code cannot be read (old keys such as WACHA18, BJNASSP27,
//     1661337, LUCK-22-170-SL, or a size written after a space) files under Long or
//     Short Sleeve only where the data names the sleeve: the keys below or a fit code
//     at the end of the key (the desktop also reads an override that names the sleeve;
//     the phone's filters have no overrides at hand). Old keys are never read by position.
// Only the FILTERS and the primary category read this. Prepack and banner RULES keep
// their reads, and so do photos, colours and fit labels.
const VD_JEWELRY_RE = /^(SS|ST|B)VD(NP|R)\d/;   // SSVDNP001C, SSVDR001, STVDR003, BVDNP007R
const STYLE_SHAPE_RE = /^[A-Z0-9]{2}[A-Z]{4}[A-Z0-9]{3}[A-Z]{2,4}$/;   // the style-number layout
const LEGACY_SLEEVE_KEYS = [
  ["WACHA18", "long"], ["WACHA19", "long"],   // ledger POs "WA-CHAPS-4WAY STRETCH-RF/TF"
  ["CU-NAUSP27", "long"],                      // ledger PO "CUS-NAU-LS-AW-ECOM39"
  ["BJNALSP27", "long"],                       // LS in the key (David, Oct 28 2026)
  ["BJNASSP27", "short"],                      // SS in the key, ledger PO "BJS-NAU-AW-SR-P"
  ["1661336", "short"], ["1661337", "short"], ["1661338", "short"],   // Costco Nautica short sleeve M/L/XL
];
const LEGACY_SHORT_RE = /(?:SS|SR)(?:BD|[SPABDCEYFGJKHLWX]{0,2})$/;   // a collar letter or two may follow
const LEGACY_LONG_RE = /(?:SL|RF|TF|MF|CF|BT|BB|TT)(?:BD|[SPABDCEYFGJKHLWX]{0,2})$/;
const FILTER_CATEGORY_KEYS = new Set(["long_sleeve", "short_sleeve", "big_tall", "pants", "sportswear",
                                      "blazers", "young_men", "accessories"]);
// The style part of a feed key: a size written after a space is not part of it.
function _styleKey(sku) {
  const s = String(sku || "").trim().toUpperCase();
  return s ? s.split(/\s+/)[0] : "";
}
function isVdJewelry(sku) {
  return VD_JEWELRY_RE.test(_styleKey(sku).split("-")[0]);
}
// Every Von Dutch style that is not jewelry (brand key VD, or VD in the style number).
function isVdApparel(sku, brandAbbr) {
  const s = _styleKey(sku);
  if (!s || isVdJewelry(s)) return false;
  return String(brandAbbr || "").toUpperCase() === "VD" || s.substring(2, 4) === "VD";
}
function _isLegacyKey(sku) {
  return !STYLE_SHAPE_RE.test(_styleKey(sku).split("-")[0]);
}
// same fit table as the desktop and the API (the phone's FIT_CODES also carries legacy CF/AF codes)
function _fitUnreadable(sku) {
  const fit = extractFitCode(_styleKey(sku));
  return !(SHIRT_FIT_CODES[fit] || PANTS_FIT_CODES[fit]);
}
// "long", "short" or null for a key whose fit code cannot be read.
function _legacySleeve(sku) {
  const s = String(sku || "").trim().toUpperCase();
  for (const [key, sleeve] of LEGACY_SLEEVE_KEYS) {
    if (s.startsWith(key)) return sleeve;
  }
  let key = _styleKey(s);
  if (key.endsWith("-V")) key = key.slice(0, -2);   // partial-carton variant
  const last = key.split("-").pop() || "";
  if (LEGACY_SHORT_RE.test(last)) return "short";
  if (LEGACY_LONG_RE.test(last)) return "long";
  return null;
}
// The category FILTERS a style shows under (inclusive: a BC Carpenter is pants, sportswear
// and young men). A style none of the fixes touch shows under exactly the filters it did before.
function filterCategories(sku, brandAbbr) {
  const out = new Set();
  const s = _styleKey(sku);
  if (!s) return out;
  const primary = getDetailedCategory(sku, brandAbbr);
  if (primary === "accessories") { out.add("accessories"); return out; }
  if (isVdApparel(s, brandAbbr)) { out.add("sportswear"); out.add("young_men"); return out; }
  if (_isLegacyKey(s) || ((primary === "long_sleeve" || primary === "short_sleeve") && _fitUnreadable(s))) {
    // never read by position: the sleeve the data names, if any
    const sleeve = _legacySleeve(sku);
    if (sleeve) out.add(sleeve + "_sleeve");
    return out;
  }
  const sportswear = isSportswear(s, brandAbbr);
  if (sportswear) out.add("sportswear");
  if (isPants(s, brandAbbr)) out.add("pants");
  if (isBlazer(s)) out.add("blazers");
  if (isYoungMen(s)) out.add("young_men");
  if (!sportswear) {
    if (isShortSleeve(s)) out.add("short_sleeve");
    else if (isLongSleeveShirt(s) && !isBlazer(s)) out.add("long_sleeve");
  }
  if (primary === "big_tall") out.add("big_tall");
  return out;
}

function categoryIsActive(filter) {
  return Array.isArray(filter) ? filter.length > 0 : !!filter && filter !== "all";
}
function matchesAnyCategory(sku, brandAbbr, filter) {
  if (Array.isArray(filter)) return filter.length === 0 || filter.some(c => matchesCategory(sku, brandAbbr, c));
  return matchesCategory(sku, brandAbbr, filter);
}
const CATEGORY_LABELS = { long_sleeve:"👔 Long Sleeve", short_sleeve:"👕 Short Sleeve", big_tall:"🧢 Big & Tall", pants:"👖 Pants", sportswear:"🏋️ Sportswear", blazers:"🤵 Blazers/Vests", young_men:"🧒 Young Men", accessories:"🎀 Accessories" };
function categoryFilterLabel(filter) {
  const cats = Array.isArray(filter) ? filter : [filter];
  return cats.map(c => CATEGORY_LABELS[c] || c).join(" + ");
}

// forRule = matching a prepack or banner RULE: keeps the old inclusive sleeve read (a blazer
// or a sportswear style still meets a 'long_sleeve' / 'short_sleeve' rule), as the desktop does.
function matchesCategory(sku, brandAbbr, category, forRule) {
  if (!category || category === "all" || category === "any") return true;
  // FILTERS read filterCategories (Oct 28 2026); prepack and banner RULES keep the reads below
  if (!forRule && FILTER_CATEGORY_KEYS.has(category)) return filterCategories(sku, brandAbbr).has(category);
  if (category === "sportswear")   return isSportswear(sku, brandAbbr) || isVdApparel(sku, brandAbbr);
  if (category === "pants")        return isPants(sku, brandAbbr);
  if (category === "blazers")      return isBlazer(sku);
  if (category === "vests")        return isVest(sku);
  if (category === "young_men")    return isYoungMen(sku);
  // Long Sleeve / Short Sleeve FILTERS list dress shirts only (David, Sep 28 2026): polos,
  // tees and every Young Men/Sportswear fabric show under Sportswear. A blazer/vest is not a
  // long-sleeve shirt on any filter either (Sep 23 2026). Rules keep the inclusive read.
  if (category === "short_sleeve") return isShortSleeve(sku) && (forRule || !isSportswear(sku, brandAbbr));
  if (category === "long_sleeve")  return isLongSleeveShirt(sku) && (forRule || (!isBlazer(sku) && !isSportswear(sku, brandAbbr)));
  if (category === "button_down")  return isButtonDown(sku, brandAbbr);
  return getDetailedCategory(sku, brandAbbr) === category;
}

// ── Button Down (boss via David, Sep 8 2026; mirrors desktop isButtonDown) ──
// Style Rules collar letters that mean a BUTTON-DOWN collar on a dress shirt:
// B Solid Button Down · D Print Button Down · H/L 2-Pocket Button Down ·
// W/X 1-Pocket Button Down. Shirts only (pants/sportswear/blazers reuse the
// letters), and only when the fit slot holds a real fit code — odd bases like
// WACHAW283RF or Von Dutch ...PSS have no collar slot at all.
const BUTTON_DOWN_COLLARS = new Set(["B", "D", "H", "L", "W", "X"]);
function isButtonDown(sku, brandAbbr) {
  if (!sku) return false;
  const base = String(sku).split("-")[0].toUpperCase();
  if (base.length < 11) return false;
  if (!BUTTON_DOWN_COLLARS.has(base.slice(-1))) return false;
  // same fit table as the desktop (shirt + pants codes only; the phone's FIT_CODES
  // also carries legacy CF/AF codes the desktop and API do not recognise)
  const _fit = extractFitCode(sku);
  if (!(SHIRT_FIT_CODES[_fit] || PANTS_FIT_CODES[_fit])) return false;
  if (isPants(sku, brandAbbr) || isSportswear(sku, brandAbbr) || isBlazer(sku)) return false;
  return getItemCategory(sku, brandAbbr) === "shirts";
}

// Does this SKU use SHIRT image conventions (brand-folder URL, shirts Dropbox pattern)?
// False for pants, sportswear, accessories, AND YM items (BC/BR/BH/BA/KN/etc.).
// Prevents YM/Sportswear bottoms from being routed to shirt brand-folder images.
function isShirtForImaging(sku, brandAbbr) {
  return getItemCategory(sku, brandAbbr) === "shirts" && !isYoungMen(sku);
}

function isShortSleeve(sku, styleOverrides) {
  if (!sku) return false;
  // Bottoms can never be short sleeve — includes P##X dress pants AND sportswear bottoms.
  // Fit code "SR" means "Slim Fit/Reg Button" on a sportswear bottom, not "Short Sleeve Regular".
  if (isPants(sku)) return false;
  // Check override fit label first (matches desktop)
  if (styleOverrides) {
    const ov = getStyleOverride(sku, styleOverrides);
    if (ov && ov.fit) return /short\s*sleeve/i.test(ov.fit);
  }
  return SHORT_SLEEVE_FIT_CODES.has(extractFitCode(sku));
}

// Inclusive long-sleeve check — true for any non-bottom garment whose fit code is in
// LONG_SLEEVE_FIT_CODES. Mirrors desktop isLongSleeveShirt(). Lets a VD shacket / YM-fabric
// long-sleeve shirt match a 'long_sleeve' prepack rule even though getDetailedCategory()
// would classify it as 'young_men' — sleeve membership is structural, not exclusive.
function isLongSleeveShirt(sku, styleOverrides) {
  if (!sku) return false;
  if (isPants(sku)) return false;
  // Override label wins
  if (styleOverrides) {
    const ov = getStyleOverride(sku, styleOverrides);
    if (ov && ov.fit) {
      if (/short\s*sleeve/i.test(ov.fit)) return false;
      if (/long\s*sleeve/i.test(ov.fit))  return true;
    }
  }
  // Short sleeve always wins over long sleeve when both could apply
  if (isShortSleeve(sku, styleOverrides)) return false;
  return LONG_SLEEVE_FIT_CODES.has(extractFitCode(sku));
}

// filterRules (the primary category, Oct 28 2026): a Shaq tie is a T in the THIRD place.
// Without it the old read stays, for photos and the button-down ribbon.
function getItemCategory(sku, brandAbbr, filterRules) {
  if (!sku) return "shirts";
  const base = sku.split("-")[0].toUpperCase();
  // Brand code lives at positions 2-3 of the base SKU.
  const skuBrand = base.length >= 4 ? base.substring(2, 4) : "";
  // Pants: P##X serial pattern, PANTS_SERIAL_BRANDS only (US Polo, Geoffrey Beene —
  // e.g. "CUUSPPP01SLS", "PMGBDPP01SRS"). Per business rule: other brands don't use
  // the P## convention; their pants are identified by fabric code ("(Bottoms)" codes
  // from Style Rules — BC/BR/BH/BA), handled by isPants() via SPORTSWEAR_BOTTOM_CODES.
  // (Sep 4 2026) brand-agnostic: any P##X serial is pants — mirrors desktop hasPantsSerial.
  if (base.length >= 10 && base[6] === "P"
      && /\d/.test(base[7]) && /\d/.test(base[8]) && /[A-Z]/.test(base[9])) return "pants";
  if (base.length >= 11 && SPORTSWEAR_COLLARS.has(base.slice(-1))) return "sportswear";
  // Sportswear by fabric code: polo/tee/henley fabrics are sportswear regardless of collar code
  if (base.length >= 6 && SPORTSWEAR_FABRICS.has(base.substring(4, 6))) return "sportswear";
  const brand = (brandAbbr || "").toUpperCase();
  if (brand === "CHAPS" && base.startsWith("CTH")) return "accessories";
  // filterRules: in the THIRD place (JCTSH…); JTSHST… are JCPenney shirt & tie sets (David, Oct 28 2026)
  if (brand === "SHAQ" && base.length >= 3 && (filterRules ? base[2] === "T" : /T/.test(base.slice(0, 3)))) return "accessories";
  return "shirts";
}

function getDetailedCategory(sku, brandAbbr, styleOverrides) {
  // Oct 28 2026 fixes first (see filterCategories): Von Dutch, jewelry, Shaq ties, old keys
  const _s = _styleKey(sku);
  if (isVdJewelry(_s)) return "accessories";
  if (isVdApparel(_s, brandAbbr)) return "sportswear";
  if (_isLegacyKey(_s)) {
    if (getItemCategory(_s, brandAbbr, true) === "accessories") return "accessories";   // Chaps / Shaq ties
    return _legacySleeve(sku) === "short" ? "short_sleeve" : "long_sleeve";
  }
  sku = _s;
  const base = getItemCategory(sku, brandAbbr, true);
  if (base === "pants") return "pants";
  if (base === "sportswear") return "sportswear";
  if (base === "accessories") return "accessories";
  // Blazers (B## serial) — tailored category, takes precedence over the
  // long/short sleeve split and YM/B&T tags. Mirrors desktop ordering.
  if (isBlazer(sku)) return "blazers";   // includes vests (V## serial)
  if (isYoungMen(sku)) return "young_men";
  if (isBigAndTall(sku)) return "big_tall";
  // a fit code that cannot be read: the sleeve the data names
  if (_fitUnreadable(sku)) return _legacySleeve(sku) === "short" ? "short_sleeve" : "long_sleeve";
  return isShortSleeve(sku, styleOverrides) ? "short_sleeve" : "long_sleeve";
}

// ─── Color Classification (mirrors main catalog) ──────────────
// "All Shades of Blue" (boss via David, Sep 8 2026) — every blue SHADE word, mirrors
// the desktop _BLUE_FAMILY exactly. Chambray stays out (a fabric, not a colour), and so
// does Tanzine: the DKNY 104 knit "Tanzine Solid" is tan (David, Oct 28 2026).
const _BLUE_FAMILY = /\bnavy\b|\bblue\b|\bindigo\b|\bserenity\b|\bperiwinkle\b|\bturq[ou]+ise\b|\baqua\b|\bteal\b|\bcobalt\b|\bblueberry\b|\bseaspray\b|\bdeep sea\b|\bdenim\b|\bcerulean\b|\bsapphire\b|\bazure\b|\bcyan\b/;
// Denim doubles as a wash word ("Denim Grey Solid" is a grey shirt): it only
// counts as blue when no other colour word leads the phrase (mirrors desktop).
const _NON_BLUE_WORDS = /\b(?:grey|gray|black|white|red|pink|green|brown|tan|khaki|olive|burgundy|wine|purple|plum|orange|yellow|gold|silver|charcoal|ivory|cream|beige|camel|rust|coral|lilac|lavender|mint|sage)\b/;
function _isBlueLead(s) {
  if (!_BLUE_FAMILY.test(s)) return false;
  if (/\bdenim\b/.test(s) && !/\bnavy\b|\bblue\b|\bindigo\b/.test(s) && _NON_BLUE_WORDS.test(s)) return false;
  return true;
}
// Colour names that are SOLIDS although the name has no "Solid" in it, and their bucket
// (David, Sep 29 2026: "Tony Blue" is a blue solid). Mirrors the desktop's NAMED_SOLID_COLORS.
const NAMED_SOLID_COLORS = { "tony blue": "navy" };

function classifyColor(colorDisplay, brandAbbr) {
  if (!colorDisplay) return "fancies";
  const c = colorDisplay.trim().toLowerCase();
  // TWO-PART COLORS (mirrors desktop, Jul 31 2026): "White Solid / Navy Grnd Geo
  // Print" is a WHITE shirt with printed trim — classify on the FIRST half only.
  // Separator must be a slash with whitespace on BOTH sides: "W/" means "with"
  // ("White Grnd W/ Blue Gingham") and must never split.
  const _cParts = c.split(/\s+\/\s+/);
  if (_cParts.length > 1 && _cParts[0].trim()) return classifyColor(_cParts[0].trim(), brandAbbr);
  const _named = NAMED_SOLID_COLORS[c.replace(/\s+/g, " ")];
  if (_named) return _named;
  // Disqualifiers: presence of any of these forces fancies regardless of solid/sld
  const _hasPrint = /\bprint\b|\bprnt\b|\bgrnd\b|\bstripe\b|\bstripes\b|\bgeo\b|\bcheck\b/.test(c);
  // DOBBY rule (all brands): dobby is a woven texture, not a print — ANY name
  // containing "dobby" is a solid (David, Aug 24 2026), even when the name
  // carries a stripe/check/print word ("White Jacquard Stripe Dobby"). Bucket
  // by color word when one is present; otherwise fall to other_solids.
  if (/\bdobby\b/.test(c)) {
    if (/\bwhite\b|\bivory\b|\bcream\b/.test(c)) return "white";
    if (/\bblack\b/.test(c)) return "black";
    if (_isBlueLead(c)) return "navy";
    return "other_solids";
  }
  // Navy/Blue = the BLUE FAMILY (mirrors desktop, Jul 31 2026): a solid lands
  // here when the colour words leading the FIRST "solid" say navy, blue or
  // indigo — "Asley Blue Solid" and "Sky Blue Sld" included. Reading only that
  // leading phrase keeps "White Solid W/ Blue Contrast Trim" white (the blue is
  // trim). Chambray/teal/turquoise are deliberately NOT blue words.
  const _solidLead = c.match(/^(.*?)\s*\bs(?:olid|ld)\b/);
  if (!_hasPrint && _solidLead && _isBlueLead(_solidLead[1])) return "navy";
  // White / Black: judge the phrase LEADING the first "solid"/"sld", exactly
  // like the Navy rule — trailing text after "Solid" ("W/ Chest Embroidery",
  // "W/ Blue Contrast Trim") is detail on the garment, not its color. Mirrors
  // desktop fix Sep 3 2026 (subsumes the old USPA-only leading-word rule).
  if (!_hasPrint && _solidLead) {
    const lead = _solidLead[1];
    if (/\bwhite\b|\bivory\b|\bcream\b/.test(lead)) return "white";
    if (/\bblack\b/.test(lead)) return "black";
    return "other_solids";
  }
  // Other Solids: contains "solid" or "sld" anywhere, no disqualifiers
  if (!_hasPrint && /\bs(?:olid|ld)\b/.test(c)) return "other_solids";
  return "fancies";
}

// ─── Pattern Facets (Stripes / Geo / Checks) ──────────────────
// UNLIKE classifyColor() (one exclusive solid/fancies bucket), this returns an
// ARRAY of zero-or-more tags. Patterns overlap each other and overlap the
// solid/fancies bucket by design — a style keeps its classifyColor() bucket AND
// carries any pattern tags that match. Same whole-word matching as classifyColor.
function classifyColorPatterns(colorDisplay) {
  const tags = [];
  if (!colorDisplay) return tags;
  const c = colorDisplay.trim().toLowerCase();
  // STRIPES — anything containing "stripe" (stripe, stripes, striped, pinstripe).
  if (/stripe/.test(c)) tags.push("stripes");
  // GEO — geometric shapes / small all-over motifs common on dress shirts.
  if (/\bgeo\b|\bgeometric\b|\btriangles?\b|\bdots?\b|\bdotted\b|\bpolka\b|\bpin\s*dots?\b|\bpindots?\b|\bcircles?\b|\bdiamonds?\b|\bsquares?\b|\bhexagons?\b|\boctagons?\b|\bovals?\b|\bchevrons?\b|\bmedallions?\b|\bfoulard\b|\bpaisley\b|\bneat\b|\bstars?\b/.test(c)) tags.push("geo");
  // CHECKS — check family + plaids / windowpanes.
  if (/\bchecks?\b|\bchecked\b|\bcheckered\b|\bplaids?\b|\bwindowpanes?\b|\bgingham\b|\btattersall\b|\btartan\b|\bhoundstooth\b|\bmadras\b/.test(c)) tags.push("checks");
  return tags;
}

// ─── Color Summary Panel ──────────────────────────────────────
function ColorSummaryPanel({ items, colorMap, brandAbbr, filterMode, activeColorFilter, onColorFilter, styleOverrides, warehouseFilter }) {
  const [metric, setMetric] = useState("ats"); // "ats" | "wh" | "incoming" | "total"

  // Compute per-category quantities for ALL metrics at once
  const cats = ["white","black","navy","other_solids","fancies"];
  // Pattern facets are overlapping tags layered on top of the exclusive buckets:
  // a style can be in several at once and keeps its solid/fancies membership too.
  // Tracked in the same data/skuSets maps but kept out of `total` and the bar.
  const patCats = ["stripes","geo","checks"];
  const data = {}; [...cats, ...patCats].forEach(c => { data[c] = {wh:0,inc:0,ats:0,total:0}; });
  const skuSets = {}; [...cats, ...patCats].forEach(c => { skuSets[c] = new Set(); });
  items.forEach(item => {
    const wh = item.total_warehouse || 0;
    const inc = item.incoming || 0;
    const ats = item.total_ats || 0;
    if (wh + inc <= 0 && ats <= 0) return;
    // each style's own brand (the same thing inside one brand; on the All Brands page
    // the styles come from every brand)
    const ib = item.brand_abbr || item.brand || brandAbbr;
    const ci = getStyleColorInfo(item.sku, ib, colorMap, styleOverrides);
    const disp = ci ? ci.display : "";
    const cat = classifyColor(disp, ib);
    const skuU = item.sku.toUpperCase();
    if (data[cat]) {
      data[cat].wh += wh; data[cat].inc += inc; data[cat].ats += ats; data[cat].total += wh + inc;
      skuSets[cat].add(skuU);
    }
    classifyColorPatterns(disp).forEach(tag => {
      if (!data[tag]) return;
      data[tag].wh += wh; data[tag].inc += inc; data[tag].ats += ats; data[tag].total += wh + inc;
      skuSets[tag].add(skuU);
    });
  });

  const getVal = (cat) => metric === "ats" ? data[cat].ats : metric === "wh" ? data[cat].wh : metric === "incoming" ? data[cat].inc : data[cat].total;
  const cWhite = getVal("white"), cBlack = getVal("black"), cNavy = getVal("navy"), cOther = getVal("other_solids"), cFancy = getVal("fancies");
  const cStripes = getVal("stripes"), cGeo = getVal("geo"), cChecks = getVal("checks");
  const total = cWhite + cBlack + cNavy + cOther + cFancy;
  const pct = v => total ? Math.round(v / total * 100) : 0;
  const bW = pct(cWhite), bB = pct(cBlack), bN = pct(cNavy), bO = pct(cOther), bF = pct(cFancy);

  const LABEL_MAP = { white:"White Solid", black:"Black Solid", navy:"All Shades of Blue", other_solids:"Other Solids", fancies:"Fancies", stripes:"Stripes", geo:"Geo", checks:"Checks" };
  const whLabel = warehouseFilter && warehouseFilter !== "all" ? `\u{1F3ED} ${warehouseFilter.toUpperCase()}` : "\u{1F3ED} WH Stock";
  const METRIC_LABELS = { ats:"\u{1F4E6} ATS", wh:whLabel, incoming:"\u{1F6A2} Incoming", total:"\u{1F4CA} Total" };
  const METRIC_COLORS = { ats:["#16a34a","#f0fdf4","#bbf7d0"], wh:["#6d28d9","#f5f3ff","#ddd6fe"], incoming:["#d97706","#fffbeb","#fde68a"], total:["#0369a1","#e0f2fe","#bae6fd"] };

  // Multi-select (mirrors desktop's Color Family multi, Sep 3 2026): tapping a
  // category ADDS it to the filter, tapping again removes it — so "Navy" and
  // "Other Solids" can be active at the same time. The filter object keeps the
  // legacy `cat` field (first active) plus a `cats` array; `skus` is the union.
  const _activeCats = activeColorFilter ? (activeColorFilter.cats || [activeColorFilter.cat]) : [];
  const _catActive = (cat) => _activeCats.includes(cat);
  const handleClick = (cat) => {
    if (!skuSets[cat] || skuSets[cat].size === 0) return;
    const cats = _catActive(cat) ? _activeCats.filter(c => c !== cat) : [..._activeCats, cat];
    if (cats.length === 0) { onColorFilter(null); return; }
    const skus = new Set();
    cats.forEach(c => { (skuSets[c] || new Set()).forEach(s => skus.add(s)); });
    const label = cats.length === 1 ? LABEL_MAP[cats[0]] : cats.map(c => LABEL_MAP[c]).join(" + ");
    onColorFilter({ cat: cats[0], cats, label, skus });
  };

  const rowStyle = (cat, span2) => ({
    display:"flex", justifyContent:"space-between", alignItems:"center",
    padding:"7px 10px", borderRadius:6, cursor:"pointer", transition:"background 0.15s",
    border: `1px solid ${_catActive(cat) ? "#93c5fd" : "#e2e8f0"}`,
    background: _catActive(cat) ? "#dbeafe" : "#f8fafc",
    ...(span2 ? { gridColumn:"span 2" } : {})
  });

  const barSegStyle = (bg, w, cat) => ({
    width:`${w}%`, background:bg, cursor:"pointer",
    outline: _catActive(cat) ? "2px solid #6366f1" : "none"
  });

  const mc = METRIC_COLORS[metric];
  const toggleStyle = (m) => ({
    padding:"4px 10px", borderRadius:8, fontSize:11, fontWeight:700, cursor:"pointer", transition:"all .15s",
    background: metric === m ? mc[1] : "transparent", color: metric === m ? mc[0] : "#94a3b8",
    border: `1px solid ${metric === m ? mc[2] : "transparent"}`
  });

  return (
    <div style={{ background:"white",borderRadius:12,padding:"20px",marginBottom:16,border:"1px solid #e2e8f0",boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,flexWrap:"wrap",gap:8 }}>
        <div style={{ display:"flex",alignItems:"center",gap:10,flexWrap:"wrap" }}>
          <span style={{ fontWeight:700,fontSize:15,color:"#0f172a" }}>{"\u{1F4CA}"} Color Summary</span>
          {activeColorFilter && (
            <span style={{ background:"#dbeafe",color:"#1d4ed8",border:"1px solid #93c5fd",borderRadius:12,padding:"2px 10px",fontSize:11,fontWeight:700,display:"flex",alignItems:"center",gap:4 }}>
              Filtering: {activeColorFilter.label}
              <span onClick={() => onColorFilter(null)} style={{ cursor:"pointer",color:"#6b7280",marginLeft:2 }}>{"\u2715"}</span>
            </span>
          )}
        </div>
        <span style={{ fontSize:12,color:mc[0],background:mc[1],padding:"3px 10px",borderRadius:99,fontWeight:700,border:`1px solid ${mc[2]}` }}>
          {total.toLocaleString()} {METRIC_LABELS[metric]}
        </span>
      </div>

      {/* Metric toggle */}
      <div style={{ display:"flex",gap:4,marginBottom:12,background:"#f8fafc",borderRadius:10,padding:3,border:"1px solid #e2e8f0" }}>
        {(["ats","wh","incoming","total"]).map(m => (
          <button key={m} onClick={() => setMetric(m)} style={toggleStyle(m)}>{METRIC_LABELS[m]}</button>
        ))}
      </div>

      {/* Stacked bar */}
      <div style={{ display:"flex",height:8,borderRadius:4,overflow:"hidden",marginBottom:14,background:"#f1f5f9" }}>
        {bW > 0 && <div style={barSegStyle("#e2e8f0", bW, "white")} onClick={() => handleClick("white")} title={`White Solid ${bW}%`} />}
        {bB > 0 && <div style={barSegStyle("#1e293b", bB, "black")} onClick={() => handleClick("black")} title={`Black Solid ${bB}%`} />}
        {bN > 0 && <div style={barSegStyle("#1e3a5f", bN, "navy")} onClick={() => handleClick("navy")} title={`All Shades of Blue ${bN}%`} />}
        {bO > 0 && <div style={barSegStyle("linear-gradient(90deg,#3b82f6,#8b5cf6)", bO, "other_solids")} onClick={() => handleClick("other_solids")} title={`Other Solids ${bO}%`} />}
        {bF > 0 && <div style={barSegStyle("linear-gradient(90deg,#f59e0b,#ec4899)", bF, "fancies")} onClick={() => handleClick("fancies")} title={`Fancies ${bF}%`} />}
      </div>

      {/* Clickable grid */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,fontSize:13 }}>
        {[["white","\u2B1C White Solid",cWhite],["black","\u2B1B Black Solid",cBlack],["navy","\u{1F7E6} All Shades of Blue",cNavy],["other_solids","\u{1F3A8} Other Solids",cOther]].map(([cat, label, val]) => (
          <div key={cat} onClick={() => handleClick(cat)} style={rowStyle(cat)}>
            <span style={{ color:"#64748b" }}>{label}</span>
            <span style={{ fontWeight:700,color:"#1e293b" }}>{val.toLocaleString()}</span>
          </div>
        ))}
        <div onClick={() => handleClick("fancies")} style={rowStyle("fancies", true)}>
          <span style={{ color:"#64748b" }}>{"\u2728"} Fancies</span>
          <span style={{ fontWeight:700,color:"#1e293b" }}>{cFancy.toLocaleString()}</span>
        </div>
        <div style={{ display:"flex",justifyContent:"space-between",padding:"7px 10px",background:mc[1],borderRadius:6,border:`1px solid ${mc[2]}`,gridColumn:"span 2" }}>
          <span style={{ color:mc[0],fontWeight:600 }}>{METRIC_LABELS[metric]}</span>
          <span style={{ fontWeight:800,color:mc[0] }}>{total.toLocaleString()}</span>
        </div>
        {/* Pattern facets — overlapping tags, NOT part of the bar / total above */}
        <div style={{ gridColumn:"span 2",marginTop:6,paddingTop:8,borderTop:"1px dashed #e2e8f0",display:"flex",alignItems:"baseline",gap:8 }}>
          <span style={{ fontSize:11,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:"0.04em" }}>Patterns</span>
          <span style={{ fontSize:10,color:"#cbd5e1" }}>overlapping {"\u00B7"} can exceed total</span>
        </div>
        {[["stripes","\u3030\uFE0F Stripes",cStripes],["geo","\u{1F537} Geo",cGeo]].map(([cat, label, val]) => (
          <div key={cat} onClick={() => handleClick(cat)} style={rowStyle(cat)}>
            <span style={{ color:"#64748b" }}>{label}</span>
            <span style={{ fontWeight:700,color:"#1e293b" }}>{val.toLocaleString()}</span>
          </div>
        ))}
        <div onClick={() => handleClick("checks")} style={rowStyle("checks", true)}>
          <span style={{ color:"#64748b" }}>{"\u{1F3C1}"} Checks</span>
          <span style={{ fontWeight:700,color:"#1e293b" }}>{cChecks.toLocaleString()}</span>
        </div>
      </div>
      <p style={{ fontSize:11,color:"#94a3b8",margin:"8px 0 0",textAlign:"center" }}>Click any row to filter {"\u00B7"} Click again to clear</p>
    </div>
  );
}

// ─── Fabric Summary Panel ─────────────────────────────────────
function FabricSummaryPanel({ items, filterMode, activeFabricFilter, onFabricFilter, styleOverrides, warehouseFilter }) {
  const [metric, setMetric] = useState("ats");

  const fabricMap = {};
  items.forEach(item => {
    const wh = item.total_warehouse || 0;
    const inc = item.incoming || 0;
    const ats = item.total_ats || 0;
    const f = getFabricFromSKU(item.sku, styleOverrides);
    const key = f.code.toUpperCase();
    if (!fabricMap[key]) fabricMap[key] = { code: f.code, description: f.description, wh:0, inc:0, ats:0, total:0, skus: new Set(), allSkus: new Set() };
    fabricMap[key].wh += wh; fabricMap[key].inc += inc; fabricMap[key].ats += ats; fabricMap[key].total += wh + inc;
    fabricMap[key].skus.add(item.sku.split("-")[0].toUpperCase());
    fabricMap[key].allSkus.add(item.sku.toUpperCase());
  });

  const getUnits = (r) => metric === "ats" ? r.ats : metric === "wh" ? r.wh : metric === "incoming" ? r.inc : r.total;
  const rows = Object.values(fabricMap).sort((a, b) => getUnits(b) - getUnits(a));
  const totalUnits = rows.reduce((s, r) => s + getUnits(r), 0);

  const whLabel = warehouseFilter && warehouseFilter !== "all" ? `\u{1F3ED} ${warehouseFilter.toUpperCase()}` : "\u{1F3ED} WH Stock";
  const METRIC_LABELS = { ats:"\u{1F4E6} ATS", wh:whLabel, incoming:"\u{1F6A2} Incoming", total:"\u{1F4CA} Total" };
  const METRIC_COLORS = { ats:["#16a34a","#f0fdf4","#bbf7d0"], wh:["#6d28d9","#f5f3ff","#ddd6fe"], incoming:["#d97706","#fffbeb","#fde68a"], total:["#0369a1","#e0f2fe","#bae6fd"] };
  const mc = METRIC_COLORS[metric];

  // Multi-select (mirrors desktop's fabric multi-select, Sep 3 2026): tap to
  // add a fabric, tap again to remove — several fabrics can filter at once.
  const _activeCodes = activeFabricFilter ? (activeFabricFilter.codes || [activeFabricFilter.code]) : [];
  const handleClick = (code) => {
    const row = fabricMap[code];
    if (!row) return;
    const codes = _activeCodes.includes(code) ? _activeCodes.filter(c => c !== code) : [..._activeCodes, code];
    if (codes.length === 0) { onFabricFilter(null); return; }
    const skus = new Set();
    codes.forEach(c => { const r = fabricMap[c]; if (r) r.allSkus.forEach(s => skus.add(s)); });
    onFabricFilter({ code: codes[0], codes, label: codes.join(" + "), skus });
  };

  const toggleStyle = (m) => ({
    padding:"4px 10px", borderRadius:8, fontSize:11, fontWeight:700, cursor:"pointer", transition:"all .15s",
    background: metric === m ? mc[1] : "transparent", color: metric === m ? mc[0] : "#94a3b8",
    border: `1px solid ${metric === m ? mc[2] : "transparent"}`
  });

  return (
    <div style={{ background:"white",borderRadius:12,padding:"20px",marginBottom:16,border:"1px solid #e2e8f0",boxShadow:"0 2px 8px rgba(0,0,0,.06)" }}>
      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12,flexWrap:"wrap",gap:8 }}>
        <div style={{ display:"flex",alignItems:"center",gap:10,flexWrap:"wrap" }}>
          <span style={{ fontWeight:700,fontSize:15,color:"#0f172a" }}>{"\u{1F9F5}"} Fabric Summary</span>
          {activeFabricFilter && (
            <span style={{ background:"#dcfce7",color:"#15803d",border:"1px solid #86efac",borderRadius:12,padding:"2px 10px",fontSize:11,fontWeight:700,display:"flex",alignItems:"center",gap:4 }}>
              Filtering: {activeFabricFilter.label}
              <span onClick={() => onFabricFilter(null)} style={{ cursor:"pointer",color:"#6b7280",marginLeft:2 }}>{"\u2715"}</span>
            </span>
          )}
        </div>
        <span style={{ fontSize:12,color:mc[0],background:mc[1],padding:"3px 10px",borderRadius:99,fontWeight:700,border:`1px solid ${mc[2]}` }}>
          {totalUnits.toLocaleString()} {METRIC_LABELS[metric]}
        </span>
      </div>

      {/* Metric toggle */}
      <div style={{ display:"flex",gap:4,marginBottom:12,background:"#f8fafc",borderRadius:10,padding:3,border:"1px solid #e2e8f0" }}>
        {(["ats","wh","incoming","total"]).map(m => (
          <button key={m} onClick={() => setMetric(m)} style={toggleStyle(m)}>{METRIC_LABELS[m]}</button>
        ))}
      </div>

      <div style={{ overflowX:"auto" }}>
        <table style={{ width:"100%",borderCollapse:"collapse",fontSize:13,borderRadius:8,overflow:"hidden" }}>
          <thead>
            <tr style={{ background:"#1e293b",color:"white" }}>
              {["Code","Fabrication","Styles","Units","%"].map((h, i) => (
                <th key={h} style={{ padding:"9px 14px",textAlign: i >= 2 ? "right" : "left",fontSize:11,fontWeight:700,letterSpacing:".05em",textTransform:"uppercase",
                  ...(i===1?{textAlign:"left"}:{}), ...(i===2?{textAlign:"center"}:{}) }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const units = getUnits(r);
              const isActive = activeFabricFilter ? (activeFabricFilter.codes || [activeFabricFilter.code]).includes(r.code.toUpperCase()) : false;
              const pct = totalUnits ? Math.round(units / totalUnits * 100) : 0;
              return (
                <tr key={r.code} onClick={() => handleClick(r.code.toUpperCase())}
                  style={{ borderBottom:"1px solid #f1f5f9",cursor:"pointer",background: isActive ? "#f0fdf4" : "white",transition:"background .15s" }}
                  onMouseOver={e => e.currentTarget.style.background = "#f8fafc"}
                  onMouseOut={e => e.currentTarget.style.background = isActive ? "#f0fdf4" : "white"}>
                  <td style={{ padding:"8px 14px",whiteSpace:"nowrap" }}>
                    <span style={{ display:"inline-block",background: isActive ? "#dcfce7" : "#f1f5f9",color: isActive ? "#15803d" : "#374151",border:`1px solid ${isActive ? "#86efac" : "#e2e8f0"}`,borderRadius:5,padding:"2px 8px",fontFamily:"monospace",fontSize:12,fontWeight:800 }}>{r.code}</span>
                  </td>
                  <td style={{ padding:"8px 14px",color:"#374151" }}>{r.description}</td>
                  <td style={{ padding:"8px 14px",textAlign:"center",color:"#64748b" }}>{r.skus.size}</td>
                  <td style={{ padding:"8px 14px",textAlign:"right",fontWeight:700,color:"#0f172a" }}>{units.toLocaleString()}</td>
                  <td style={{ padding:"8px 14px",textAlign:"right",color:"#94a3b8" }}>{pct}%</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ background:mc[1],borderTop:"2px solid "+mc[2] }}>
              <td colSpan={3} style={{ padding:"9px 14px",fontSize:13,fontWeight:700,color:mc[0] }}>{METRIC_LABELS[metric]}</td>
              <td style={{ padding:"9px 14px",textAlign:"right",fontSize:13,fontWeight:800,color:mc[0] }}>{totalUnits.toLocaleString()}</td>
              <td style={{ padding:"9px 14px",textAlign:"right",fontSize:13,fontWeight:800,color:mc[0] }}>100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p style={{ fontSize:11,color:"#94a3b8",margin:"10px 0 0",textAlign:"center" }}>Click any row to filter {"\u00B7"} Click again to clear</p>
    </div>
  );
}



function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  const bg = type === "error" ? "#ef4444" : type === "warning" ? "#f59e0b" : "#10b981";
  return (
    <div style={{ position:"fixed",bottom:20,right:20,padding:"14px 22px",background:bg,color:"#fff",borderRadius:12,boxShadow:"0 4px 16px rgba(0,0,0,.25)",zIndex:9999,fontSize:14,fontWeight:600,animation:"slideInRight .3s ease" }}>
      {message}
    </div>
  );
}

function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div style={{ textAlign:"center", padding:"60px 20px" }}>
      <div className="spinner" />
      <p style={{ marginTop:16, fontSize:18, fontWeight:600, color:"#4b5563" }}>{text}</p>
    </div>
  );
}

// ═══════════════════════════════════════════
// IMAGE CACHE — remembers working URLs so
// fallback chain only runs once per base style
// ═══════════════════════════════════════════
function getBaseStyle(sku) {
  return (sku || "").split("-")[0].toUpperCase();
}

function resolveImageUrl(item, styleOverrides, size = "small") {
  return getImageUrl(item, styleOverrides, size);
}

// Preload the first tiles of a brand into the browser cache. (The app used to
// preload a full-size photo for EVERY style on open, thousands of them, and
// restart it every 5 minutes; tiles now load as they scroll into view.)
function preloadImages(items, styleOverrides) {
  const seen = new Set();
  items.slice(0, 30).forEach(item => {
    const base = getBaseStyle(item.sku);
    if (seen.has(base)) return;
    seen.add(base);
    const img = new Image();
    img.src = resolveImageUrl(item, styleOverrides, "grid");
  });
}

function ImageWithFallback({ src, alt, style, className, onClick }) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setError(false);
    setLoaded(false);
  }, [src]);

  if (error) return (
    <div style={{ ...style, background:"linear-gradient(135deg,#f1f5f9,#e2e8f0)", display:"flex",alignItems:"center",justifyContent:"center",color:"#94a3b8",fontSize:13,fontWeight:600 }} className={className}>
      No Image
    </div>
  );
  return (
    <img
      src={src}
      alt={alt}
      style={{ ...style, opacity: loaded ? 1 : 0, transition:"opacity .15s ease" }}
      className={className}
      onLoad={() => setLoaded(true)}
      onError={() => setError(true)}
      onClick={onClick}
      loading="lazy"
      decoding="async"
    />
  );
}

// ─── Brand Card ──────────────────────────
const _cardNumSize = v => String(v).length > 7 ? 15 : 18;
// icon / subtitle: the All Brands tile, which has no logo and says how many brands it combines
function BrandCard({ abbr, data, onClick, filterMode, brandCategories, styleOverrides, warehouseFilter, icon, subtitle }) {
  // When categories are ticked, recompute totals from only matching items
  let displayData = data;
  if (categoryIsActive(brandCategories) && data.items) {
    const filtered = data.items.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, brandCategories));
    displayData = {
      ...data,
      sku_count: filtered.length,
      total_ats: filtered.reduce((s, i) => s + (i.total_ats || 0), 0),
      total_warehouse: filtered.reduce((s, i) => s + (i.total_warehouse || 0), 0),
    };
  }
  return (
    <div onClick={onClick} className="brand-card">
      <div style={{ height:120, display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,#f8fafc,#f1f5f9)",borderRadius:"12px 12px 0 0",padding:12,overflow:"hidden" }}>
        {icon ? (
          <div style={{ width:72,height:72,borderRadius:"50%",background:"linear-gradient(135deg,#7c3aed,#4f46e5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,boxShadow:"0 4px 12px rgba(124,58,237,.3)" }}>{icon}</div>
        ) : (
          <img src={data.logo || DEFAULT_LOGO} alt={data.full_name} style={{ maxHeight:80,maxWidth:"100%",objectFit:"contain" }} onError={e => { e.target.src = DEFAULT_LOGO; }} />
        )}
      </div>
      <div style={{ padding:"14px 16px" }}>
        <h3 style={{ fontSize:16,fontWeight:700,color: icon ? "#4f46e5" : "#1f2937",marginBottom:2 }}>{data.full_name}</h3>
        <p style={{ fontSize:12,color:"#6b7280",marginBottom:8 }}>{subtitle || abbr}</p>
        {/* a number in the millions takes a smaller size, so all three boxes fit on a phone
            (the All Brands tile's totals and the DKNY card ran past the edge); on the
            narrowest phones the last box moves to a second line instead of being cut off */}
        <div style={{ display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap" }}>
          <div style={{ background:"#f0fdf4",padding:"6px 6px",borderRadius:8,flex:1,textAlign:"center" }}>
            <p style={{ fontSize:10,color:"#16a34a",fontWeight:600 }}>SKUs</p>
            <p style={{ fontSize:_cardNumSize(displayData.sku_count),fontWeight:800,color:"#166534",whiteSpace:"nowrap" }}>{displayData.sku_count}</p>
          </div>
          <div style={{ background:"#faf5ff",padding:"6px 6px",borderRadius:8,flex:1,textAlign:"center" }}>
            <p style={{ fontSize:10,color:"#7c3aed",fontWeight:600 }}>{warehouseFilter && warehouseFilter !== "all" ? warehouseFilter.toUpperCase() : "WH Stock"}</p>
            <p style={{ fontSize:_cardNumSize((displayData.total_warehouse||0).toLocaleString()),fontWeight:800,color:"#5b21b6",whiteSpace:"nowrap" }}>{(displayData.total_warehouse||0).toLocaleString()}</p>
          </div>
          <div style={{ background:"#eef2ff",padding:"6px 6px",borderRadius:8,flex:1,textAlign:"center" }}>
            <p style={{ fontSize:10,color:"#4f46e5",fontWeight:600 }}>ATS</p>
            <p style={{ fontSize:_cardNumSize((displayData.total_ats||0).toLocaleString()),fontWeight:800,color:"#3730a3",whiteSpace:"nowrap" }}>{(displayData.total_ats||0).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Overseas date filter panel ──────────
function DateWindowPanel({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const active = dateWindowActive(value);
  const set = (k, v) => onChange({ ...value, [k]: v });
  const backwards = (value.arrFrom && value.arrTo && value.arrFrom > value.arrTo)
    || (value.etdFrom && value.etdTo && value.etdFrom > value.etdTo);
  const presetOn = n => value.arrFrom === _isoInDays(0) && value.arrTo === _isoInDays(n) && !value.etdFrom && !value.etdTo;
  const dateField = (k, label) => (
    <label style={{ flex:1, minWidth:0, display:"flex", flexDirection:"column", gap:4 }}>
      <span style={{ fontSize:10, fontWeight:700, color:"#94a3b8", textTransform:"uppercase", letterSpacing:.4 }}>{label}</span>
      <span style={{ display:"flex", alignItems:"center", gap:4 }}>
        <input type="date" value={value[k]} onChange={e => set(k, e.target.value)}
          style={{ flex:1, minWidth:0, padding:"9px 8px", borderRadius:10, border:`2px solid ${value[k] ? "#f59e0b" : "#334155"}`, background:"rgba(255,255,255,.05)", color:"#e2e8f0", fontSize:14, colorScheme:"dark" }} />
        {/* always takes its space, so the two boxes in a row stay the same width */}
        <button type="button" onClick={() => set(k, "")} aria-label={`Clear ${label}`} tabIndex={value[k] ? 0 : -1}
          style={{ visibility: value[k] ? "visible" : "hidden", background:"none", border:"none", color:"#94a3b8", fontSize:16, cursor:"pointer", padding:"4px 2px" }}>✕</button>
      </span>
    </label>
  );
  return (
    <div style={{ background:"rgba(245,158,11,.08)", border:`1px solid ${active ? "rgba(245,158,11,.55)" : "rgba(245,158,11,.25)"}`, borderRadius:14, marginBottom:16 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 12px" }}>
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
          style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:10, background:"none", border:"none", cursor:"pointer", textAlign:"left", padding:0 }}>
          <span style={{ fontSize:20 }}>📅</span>
          <span style={{ flex:1, minWidth:0 }}>
            <span style={{ display:"block", fontSize:13, fontWeight:800, color:"#fbbf24" }}>Delivery dates</span>
            <span style={{ display:"block", fontSize:12, color: active ? "#fde68a" : "#94a3b8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              {active ? dateWindowSummary(value) : "Filter by arrival or ex-factory date"}
            </span>
          </span>
          <span style={{ color:"#94a3b8", fontSize:11 }}>{open ? "▲" : "▼"}</span>
        </button>
        {active && (
          <button type="button" onClick={() => onChange(EMPTY_DATE_WINDOW)}
            style={{ background:"rgba(245,158,11,.18)", border:"1px solid rgba(245,158,11,.45)", color:"#fde68a", fontSize:11, fontWeight:700, padding:"5px 10px", borderRadius:99, cursor:"pointer", whiteSpace:"nowrap" }}>
            Clear
          </button>
        )}
      </div>
      {open && (
        <div style={{ padding:"2px 12px 14px", display:"flex", flexDirection:"column", gap:14 }}>
          <div>
            <div style={{ fontSize:12, fontWeight:700, color:"#e2e8f0", marginBottom:6 }}>🛬 Arrival</div>
            <div style={{ display:"flex", gap:10 }}>{dateField("arrFrom", "On or after")}{dateField("arrTo", "On or before")}</div>
            <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
              {[30, 60, 90, 120].map(n => (
                <button key={n} type="button" className={`filter-pill${presetOn(n) ? " active" : ""}`}
                  onClick={() => onChange({ ...EMPTY_DATE_WINDOW, arrFrom: _isoInDays(0), arrTo: _isoInDays(n) })}>
                  Next {n} days
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize:12, fontWeight:700, color:"#e2e8f0", marginBottom:6 }}>🏭 Ex-Factory</div>
            <div style={{ display:"flex", gap:10 }}>{dateField("etdFrom", "On or after")}{dateField("etdTo", "On or before")}</div>
          </div>
          {backwards && (
            <p style={{ fontSize:12, color:"#fca5a5", margin:0, fontWeight:600 }}>The "on or after" date is later than the "on or before" date, so nothing can match.</p>
          )}
          <p style={{ fontSize:11, color:"#94a3b8", margin:0, lineHeight:1.5 }}>
            Each production order is checked on its own dates. Orders with no date on file stay in the list.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Overseas factory picker (the desktop's Factories filter) ──────────
// value = the ticked codes ([] = every factory). counts = styles per factory in the view
// before the pick; a ticked factory stays listed at 0 so it can be unticked.
function FactoryPanel({ value, onChange, counts, loading }) {
  const [open, setOpen] = useState(false);
  const active = value.length > 0;
  const n = { ...(counts || {}) };
  value.forEach(f => { if (!(f in n)) n[f] = 0; });
  // biggest first like the Calendar's factory list, "No factory code" last
  const codes = Object.keys(n).filter(f => f !== FACTORY_NONE).sort((a, b) => n[b] - n[a] || a.localeCompare(b));
  if (FACTORY_NONE in n) codes.push(FACTORY_NONE);
  const toggle = f => onChange(value.includes(f) ? value.filter(x => x !== f) : [...value, f]);
  const box = on => (
    <span aria-hidden="true" style={{ width:18, height:18, borderRadius:5, flexShrink:0, display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:900, lineHeight:1, border:on ? "2px solid #a78bfa" : "2px solid #64748b", background:on ? "#7c3aed" : "transparent", color:"#fff" }}>{on ? "✓" : ""}</span>
  );
  const row = on => ({ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 8px", minHeight:42, background: on ? "rgba(167,139,250,.12)" : "transparent", border:"none", borderRadius:10, color:"#e2e8f0", fontSize:13, fontWeight:600, cursor:"pointer", textAlign:"left" });
  return (
    <div style={{ background:"rgba(167,139,250,.08)", border:`1px solid ${active ? "rgba(167,139,250,.6)" : "rgba(167,139,250,.25)"}`, borderRadius:14, marginBottom:16 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 12px" }}>
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
          style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:10, background:"none", border:"none", cursor:"pointer", textAlign:"left", padding:0 }}>
          <span style={{ fontSize:20 }}>🏭</span>
          <span style={{ flex:1, minWidth:0 }}>
            <span style={{ display:"block", fontSize:13, fontWeight:800, color:"#c4b5fd" }}>Factories</span>
            <span style={{ display:"block", fontSize:12, color: active ? "#ddd6fe" : "#94a3b8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              {active ? factoriesSummary(value) : "Filter by factory"}
            </span>
          </span>
          <span style={{ color:"#94a3b8", fontSize:11 }}>{open ? "▲" : "▼"}</span>
        </button>
        {active && (
          <button type="button" onClick={() => onChange([])}
            style={{ background:"rgba(167,139,250,.18)", border:"1px solid rgba(167,139,250,.45)", color:"#ddd6fe", fontSize:11, fontWeight:700, padding:"5px 10px", borderRadius:99, cursor:"pointer", whiteSpace:"nowrap" }}>
            Clear
          </button>
        )}
      </div>
      {open && (
        <div role="group" aria-label="Factories" style={{ padding:"0 6px 12px" }}>
          <button type="button" role="checkbox" aria-checked={!active} onClick={() => onChange([])} style={{ ...row(!active), fontWeight:700 }}>
            {box(!active)}<span>All factories</span>
          </button>
          <div style={{ height:1, background:"rgba(255,255,255,.08)", margin:"4px 8px" }} />
          {loading ? (
            <p style={{ fontSize:12, color:"#94a3b8", margin:"8px" }}>Production is still loading. Open this again in a moment.</p>
          ) : codes.map(f => {
            const on = value.includes(f);
            return (
              <button key={f} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(f)} style={{ ...row(on), color: f === FACTORY_NONE ? "#cbd5e1" : "#e2e8f0" }}>
                {box(on)}
                <span style={{ flex:1, minWidth:0 }}>{factoryLabel(f)}</span>
                <span style={{ fontSize:11, fontWeight:600, color:"#94a3b8", whiteSpace:"nowrap" }}>{n[f].toLocaleString()} SKU{n[f] === 1 ? "" : "s"}</span>
              </button>
            );
          })}
          <p style={{ fontSize:11, color:"#94a3b8", margin:"8px 8px 0", lineHeight:1.5 }}>
            Only the ticked factories' production shows. A style made at two factories counts under both and shows only the ticked factory's units.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── All Brands page: which brands show (the catalog's "Show Brands") ──────────
// value = the ticked brands ([] = every brand). list = [{ abbr, name, n }] in brand order,
// n = styles in the page's category; a ticked brand stays listed at 0 so it can be unticked.
function BrandPickPanel({ value, onChange, list }) {
  const [open, setOpen] = useState(false);
  const active = value.length > 0;
  const toggle = a => onChange(value.includes(a) ? value.filter(x => x !== a) : [...value, a]);
  const nameOf = a => (list.find(r => r.abbr === a) || {}).name || a;
  const box = on => (
    <span aria-hidden="true" style={{ width:18, height:18, borderRadius:5, flexShrink:0, display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:900, lineHeight:1, border:on ? "2px solid #818cf8" : "2px solid #64748b", background:on ? "#6366f1" : "transparent", color:"#fff" }}>{on ? "✓" : ""}</span>
  );
  const row = on => ({ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 8px", minHeight:42, background: on ? "rgba(129,140,248,.12)" : "transparent", border:"none", borderRadius:10, color:"#e2e8f0", fontSize:13, fontWeight:600, cursor:"pointer", textAlign:"left" });
  return (
    <div style={{ background:"rgba(129,140,248,.08)", border:`1px solid ${active ? "rgba(129,140,248,.6)" : "rgba(129,140,248,.25)"}`, borderRadius:14, marginBottom:16 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 12px" }}>
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
          style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:10, background:"none", border:"none", cursor:"pointer", textAlign:"left", padding:0 }}>
          <span style={{ fontSize:20 }}>🏷️</span>
          <span style={{ flex:1, minWidth:0 }}>
            <span style={{ display:"block", fontSize:13, fontWeight:800, color:"#c7d2fe" }}>Brands</span>
            <span style={{ display:"block", fontSize:12, color: active ? "#e0e7ff" : "#94a3b8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              {active ? value.map(nameOf).join(", ") : "Every brand. Tap to pick some."}
            </span>
          </span>
          <span style={{ color:"#94a3b8", fontSize:11 }}>{open ? "▲" : "▼"}</span>
        </button>
        {active && (
          <button type="button" onClick={() => onChange([])}
            style={{ background:"rgba(129,140,248,.18)", border:"1px solid rgba(129,140,248,.45)", color:"#e0e7ff", fontSize:11, fontWeight:700, padding:"5px 10px", borderRadius:99, cursor:"pointer", whiteSpace:"nowrap" }}>
            Clear
          </button>
        )}
      </div>
      {open && (
        <div role="group" aria-label="Brands" style={{ padding:"0 6px 12px" }}>
          <button type="button" role="checkbox" aria-checked={!active} onClick={() => onChange([])} style={{ ...row(!active), fontWeight:700 }}>
            {box(!active)}<span>All brands</span>
          </button>
          <div style={{ height:1, background:"rgba(255,255,255,.08)", margin:"4px 8px" }} />
          {list.map(({ abbr, name, n }) => {
            const on = value.includes(abbr);
            return (
              <button key={abbr} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(abbr)} style={row(on)}>
                {box(on)}
                <span style={{ flex:1, minWidth:0 }}>{name}</span>
                <span style={{ fontSize:11, fontWeight:600, color:"#94a3b8", whiteSpace:"nowrap" }}>{n.toLocaleString()} {n === 1 ? "style" : "styles"}</span>
              </button>
            );
          })}
          <p style={{ fontSize:11, color:"#94a3b8", margin:"8px 8px 0", lineHeight:1.5 }}>
            Only the ticked brands show. The totals, the color and fabric summaries and the export follow the pick.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Product Card ────────────────────────
function ProductCard({ item, onClick, onRoutingClick, filterMode, prodData, colorMap, bannerRules, suppressionOverrides, styleOverrides, warehouseFilter, deductionAssignments, transferIndex }) {
  const fabric = getFabricFromSKU(item.sku, styleOverrides);
  const fit = getFitFromSKU(item.sku, styleOverrides);
  const ats = item.total_ats || 0;
  const isOverseas = filterMode === "incoming";
  const isFlow = item._flow;
  const atsLabel = isFlow ? "Flow ATS" : isOverseas ? "Overseas ATS" : filterMode === "ats" ? (warehouseFilter && warehouseFilter !== "all" ? `${warehouseFilter.toUpperCase()} ATS` : "WH ATS") : "ATS";
  const atsColor = ats > 0 ? (isOverseas || isFlow ? "#d97706" : "#16a34a") : "#dc2626";
  const colorInfo = getStyleColorInfo(item.sku, item.brand_abbr || item.brand, colorMap, styleOverrides);
  const custCode = (item.sku || "").substring(0, 2).toUpperCase();
  let custName = CUSTOMER_CODES[custCode] || custCode;
  // Chaps accessories: display CT (Costco Taiwan) as Burlington
  if (custCode === "CT" && (item.brand_abbr || item.brand || "").toUpperCase() === "CHAPS" && getItemCategory(item.sku, item.brand_abbr || item.brand) === "accessories") custName = "BURLINGTON";
  const [prodOpen, setProdOpen] = useState(false);

  // Pending transfers for this SKU (view-only heads-up — not a deduction)
  const transferHits = getTransfersForSku(item.sku, transferIndex);
  const transferTotalQty = transferHits.reduce((s, h) => s + h.qty, 0);

  // Production data — suppression-aware (skip for flow items which already have PO info)
  const rawWh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
  const allProds = !isFlow ? getEarliestDates(item.sku, prodData, rawWh, suppressionOverrides).productions : [];
  // with a date window the card lists only the in-window lots (same lot objects as the ledger)
  const winSet = item._dateFilteredProds ? new Set(item._dateFilteredProds) : null;
  const prods = winSet ? allProds.filter(p => winSet.has(p)) : allProds;
  const hasProd = prods.length > 0;
  const totalProdUnits = prods.reduce((s, p) => s + (p.units || 0), 0);
  const nearestArrival = prods.length > 0 ? prods[0].arrival : null;

  return (
    <div onClick={onClick} className="product-card" style={{ background:"#fff",borderRadius:14,overflow:"hidden",border: isFlow ? "2px solid #fbbf24" : isOverseas ? "2px solid #fcd34d" : "2px solid #e5e7eb" }}>
      <div style={{ position:"relative",overflow:"hidden" }}>
        <ImageWithFallback src={resolveImageUrl(item, styleOverrides, "grid")} alt={item.sku} style={{ width:"100%",height:220,objectFit:"cover",background:"#f3f4f6" }} />
        {isFlow && <span style={{ position:"absolute",top:8,right:8,background:"rgba(180,83,9,.9)",color:"#fff",padding:"3px 8px",borderRadius:8,fontSize:10,fontWeight:700 }}>📊 Flow</span>}
        {isOverseas && !isFlow && <span style={{ position:"absolute",top:8,right:8,background:"rgba(217,119,6,.9)",color:"#fff",padding:"3px 8px",borderRadius:8,fontSize:10,fontWeight:700 }}>🚢 Overseas</span>}
        {/* Dynamic banners from Banner Rules */}
        <BannerBadges sku={item.sku} brandAbbr={item.brand_abbr || item.brand} bannerRules={bannerRules} />
      </div>
      <div style={{ padding:"12px 14px" }}>
        <h3 style={{ fontSize:15,fontWeight:700,color:"#1f2937",marginBottom:2 }}>{item.sku}</h3>
        <p style={{ fontSize:12,color:"#6b7280",marginBottom:2,display:"flex",alignItems:"center",gap:6 }}>
          {item.brand_full}
          <span style={{ fontSize:10,fontWeight:700,background:"#f0fdf4",color:"#15803d",padding:"1px 6px",borderRadius:4,border:"1px solid #bbf7d0" }}>{custName}</span>
        </p>
        {colorInfo && (
          <p style={{ fontSize:11,marginBottom:4 }}>
            {colorInfo.hasPrint ? (
              <><span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.ground}</span> <span style={{ color:"#6b7280" }}>/ {colorInfo.print}</span></>
            ) : (
              <span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.display}</span>
            )}
          </p>
        )}
        <p style={{ fontSize:11,color:"#9ca3af",marginBottom:8 }}>{fit} · {fabric.description.length > 30 ? fabric.description.substring(0,28)+"..." : fabric.description}</p>

        {/* Flow mode info badge — replaces production badge for flow items */}
        {isFlow && item._flow_production && (
          <div style={{ background:"#fffbeb",border:"1px solid #fcd34d",borderRadius:8,padding:"6px 10px",marginBottom:8,fontSize:11,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
            <span style={{ color:"#92400e",fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"45%" }} title={item._flow_production}>{item._flow_production}</span>
            <span style={{ color:"#78716c",fontSize:10 }}>
              Produced: <strong style={{ color:"#92400e" }}>{(item._flow_units||0).toLocaleString()}</strong>
              {item._flow_deducted > 0 && <span style={{ color:"#dc2626" }}> (-{item._flow_deducted.toLocaleString()})</span>}
            </span>
          </div>
        )}
        {isFlow && !item._flow_production && (
          <div style={{ background:"#fef2f2",border:"1px solid #fecaca",borderRadius:8,padding:"6px 10px",marginBottom:8,fontSize:11,color:"#991b1b",fontWeight:600 }}>
            No Production Data
          </div>
        )}

        {/* Production badge — normal mode only (not flow) */}
        {!isFlow && hasProd && (() => {
          // Compute FIFO waterfall deduction per PO (mirrors detail modal logic)
          const totalDed = Math.abs(item.committed||0)+Math.abs(item.allocated||0);
          const wh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
          const incoming = item.incoming||0;
          let overseasDed = 0;
          if (totalDed > 0) {
            const assign = (deductionAssignments || {})[item.sku] || null;
            if (assign === 'overseas') overseasDed = totalDed;
            else if (assign === 'warehouse') overseasDed = 0;
            else { const whAbsorbed = Math.min(totalDed, wh); overseasDed = Math.max(0, totalDed - whAbsorbed); }
          }
          let remaining = overseasDed;
          // the waterfall runs over every lot, so a lot outside the date window still takes its
          // share of the deduction; only the in-window lots are listed
          const prodRows = [...allProds].sort((a,b)=>(a.arrival||new Date("2099"))-(b.arrival||new Date("2099"))).map(p => {
            const ded = Math.min(remaining, p.units||0);
            const flowAts = (p.units||0) - ded;
            remaining -= ded;
            return { ...p, _lot: p, deducted: ded, flowAts };
          }).filter(r => !winSet || winSet.has(r._lot));
          const hasAnyDed = totalDed > 0;
          return (
          <div style={{ marginBottom:8 }} onClick={e => { e.stopPropagation(); setProdOpen(o => !o); }}>
            <div style={{ display:"flex",alignItems:"center",gap:6,background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:prodOpen ? "8px 8px 0 0" : 8,padding:"5px 10px",cursor:"pointer",fontSize:11,color:"#166534",transition:"all .2s" }}>
              <span>🏭</span>
              <span style={{ fontWeight:700 }}>In Production</span>
              <span style={{ color:"#16a34a",fontWeight:600 }}>{nearestArrival ? formatDateShort(nearestArrival) : "—"}</span>
              <span style={{ marginLeft:"auto",fontWeight:700,color:"#15803d" }}>{totalProdUnits.toLocaleString()} units</span>
              <span style={{ fontSize:10,transition:"transform .2s",transform: prodOpen ? "rotate(180deg)" : "none" }}>▼</span>
            </div>
            {prodOpen && (
              <div style={{ background:"#f9fffe",border:"1px solid #bbf7d0",borderTop:"none",borderRadius:"0 0 8px 8px",padding:"0",fontSize:11 }}>
                {/* Deduction summary header */}
                {hasAnyDed && (
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 10px",background:"#fef2f2",borderBottom:"1px solid #fecaca",fontSize:10 }}>
                    <span style={{ color:"#991b1b",fontWeight:700 }}>Committed: {Math.abs(item.committed||0).toLocaleString()} · Allocated: {Math.abs(item.allocated||0).toLocaleString()}</span>
                    {overseasDed > 0 && <span style={{ color:"#dc2626",fontWeight:700 }}>OS Ded: {overseasDed.toLocaleString()}</span>}
                  </div>
                )}
                {/* Column headers */}
                <div style={{ display:"grid",gridTemplateColumns: hasAnyDed ? "1fr auto auto auto" : "1fr auto",padding:"4px 10px",background:"#f0fdf4",fontSize:9,fontWeight:700,color:"#166534",gap:6,borderBottom:"1px solid #dcfce7" }}>
                  <span>PO</span>
                  <span style={{ textAlign:"right" }}>Units</span>
                  {hasAnyDed && <span style={{ textAlign:"right" }}>Ded</span>}
                  {hasAnyDed && <span style={{ textAlign:"right" }}>ATS</span>}
                </div>
                {prodRows.map((p, i) => (
                  <div key={i} style={{ borderBottom:"1px solid #dcfce7" }}>
                    <div style={{ display:"grid",gridTemplateColumns: hasAnyDed ? "1fr auto auto auto" : "1fr auto",padding:"5px 10px",fontSize:10,gap:6,alignItems:"center",background:i%2===0?"#fff":"#f9fafb" }}>
                      <span style={{ fontWeight:600,color:"#1f2937",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }} title={p.production || ""}>{p.production || "—"}</span>
                      <span style={{ textAlign:"right",fontFamily:"monospace",fontWeight:700 }}>{(p.units||0).toLocaleString()}</span>
                      {hasAnyDed && <span style={{ textAlign:"right",fontFamily:"monospace",color:p.deducted>0?"#dc2626":"#9ca3af" }}>{p.deducted>0?`-${p.deducted.toLocaleString()}`:"—"}</span>}
                      {hasAnyDed && <span style={{ textAlign:"right",fontFamily:"monospace",fontWeight:800,color:"#166534" }}>{p.flowAts.toLocaleString()}</span>}
                    </div>
                    <div style={{ display:"flex",alignItems:"center",gap:5,padding:"2px 10px 5px",fontSize:10,color:"#6b7280" }}>
                      {p.fob_flag ? (
                        <span title={`David's ledger ETD: ${p.fob_note || "be ready"}`} style={{ background:"#dbeafe",color:"#1d4ed8",fontWeight:700,padding:"1px 8px",borderRadius:99 }}>🚢 FOB</span>
                      ) : (
                        <>
                          <span style={{ background:"#dcfce7",color:"#166534",fontWeight:600,padding:"1px 6px",borderRadius:99 }}>Ex-Fac {formatDateShort(p.etd) || "—"}</span>
                          <span style={{ color:"#9ca3af" }}>→</span>
                          <span style={{ background:"#dcfce7",color:"#166534",fontWeight:600,padding:"1px 6px",borderRadius:99 }}>Arrival {formatDateShort(p.arrival) || "—"}</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          );
        })()}

        {/* Transfer badge — view only, shows pending transfers for this SKU */}
        {transferHits.length > 0 && (
          <div style={{ marginBottom: 8 }}>
            <div style={{ display:"flex",alignItems:"center",gap:6,background:"#ecfdf5",border:"1px solid #6ee7b7",borderRadius: transferHits.length > 1 ? "8px 8px 0 0" : 8,padding:"5px 10px",fontSize:11,color:"#047857" }}>
              <span>🚚</span>
              <span style={{ fontWeight:700 }}>{transferHits.length === 1 ? "Pending Transfer" : `Pending Transfers (${transferHits.length})`}</span>
              <span style={{ fontSize:8,background:"#10b981",color:"#fff",padding:"1px 6px",borderRadius:99,fontWeight:700,letterSpacing:0.4 }}>VIEW ONLY</span>
              {transferHits.length === 1 && (
                <>
                  <span style={{ fontFamily:"monospace",fontWeight:800,color:"#065f46",marginLeft:"auto" }}>{transferHits[0].warehouseCode}</span>
                  <span style={{ color:"#10b981",fontSize:10 }}>{formatDateShort(transferHits[0].savedAt)}</span>
                  <span style={{ fontWeight:700,color:"#047857" }}>{transferHits[0].qty.toLocaleString()}</span>
                </>
              )}
              {transferHits.length > 1 && <span style={{ marginLeft:"auto",fontWeight:700,color:"#047857" }}>{transferTotalQty.toLocaleString()} units</span>}
            </div>
            {transferHits.length > 1 && (
              <div style={{ background:"#f0fdf4",border:"1px solid #6ee7b7",borderTop:"none",borderRadius:"0 0 8px 8px" }}>
                {transferHits.map((h, i) => (
                  <div key={i} style={{ display:"grid",gridTemplateColumns:"auto 1fr auto",padding:"4px 10px",fontSize:10,gap:8,alignItems:"center",borderBottom: i < transferHits.length-1 ? "1px solid #a7f3d0" : "none",background: i%2===0 ? "#fff" : "#f9fffe" }}>
                    <span style={{ fontFamily:"monospace",fontWeight:800,color:"#065f46" }}>{h.warehouseCode}</span>
                    <span style={{ color:"#6b7280" }}>{formatDateShort(h.savedAt)}</span>
                    <span style={{ textAlign:"right",fontFamily:"monospace",fontWeight:700,color:"#047857" }}>{h.qty.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Routing button — opens smart routing modal for this base style */}
        {onRoutingClick && (
          <button
            onClick={(e) => { e.stopPropagation(); onRoutingClick(item); }}
            style={{
              width:"100%",
              display:"flex",alignItems:"center",justifyContent:"center",gap:6,
              background:"linear-gradient(135deg,#f5f3ff,#ede9fe)",
              border:"1px solid #c4b5fd",
              borderRadius:8,
              padding:"6px 10px",
              fontSize:11,fontWeight:700,color:"#6d28d9",
              cursor:"pointer",
              marginBottom:8,
              transition:"all .15s"
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = "linear-gradient(135deg,#ede9fe,#ddd6fe)"; }}
            onMouseOut={(e) => { e.currentTarget.style.background = "linear-gradient(135deg,#f5f3ff,#ede9fe)"; }}
          >
            🎯 Routing
            <span style={{ fontSize:9,color:"#7c3aed",opacity:.75 }}>see where goods are flowing →</span>
          </button>
        )}

        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <span style={{ fontSize:13,fontWeight:700,color:atsColor }}>
            {ats > 0 ? `${ats.toLocaleString()} ${atsLabel}` : "Out of Stock"}
          </span>
          <div style={{ display:"flex",gap:4 }}>
            {item.jtw > 0 && <span style={{ fontSize:9,background:"#dbeafe",color:"#1d4ed8",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>JTW</span>}
            {item.tr > 0 && <span style={{ fontSize:9,background:"#f3e8ff",color:"#7c3aed",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>TR</span>}
            {item.dcw > 0 && <span style={{ fontSize:9,background:"#ffedd5",color:"#c2410c",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>DCW</span>}
            {(item.qa||0) > 0 && <span style={{ fontSize:9,background:"#ccfbf1",color:"#0f766e",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>QA</span>}
            {(item.nj||0) > 0 && <span style={{ fontSize:9,background:"#ffe4e6",color:"#e11d48",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>NJ</span>}
            {(item.abfi||0) > 0 && <span style={{ fontSize:9,background:"#e2e8f0",color:"#475569",padding:"2px 6px",borderRadius:4,fontWeight:700 }}>ABFI</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Fullscreen Image Viewer ────────────
function FullscreenImage({ src, alt, onClose }) {
  if (!src) return null;
  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); onClose(); } };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{
      position:"fixed",inset:0,background:"rgba(0,0,0,.92)",backdropFilter:"blur(8px)",
      display:"flex",alignItems:"center",justifyContent:"center",zIndex:1100,
      cursor:"zoom-out",padding:16
    }}>
      <button onClick={onClose} style={{
        position:"fixed",top:16,right:16,zIndex:1101,
        background:"rgba(255,255,255,.15)",border:"1px solid rgba(255,255,255,.2)",
        color:"#fff",fontSize:20,fontWeight:700,width:44,height:44,borderRadius:12,
        cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
        backdropFilter:"blur(4px)"
      }}>✕</button>
      <img src={src} alt={alt} style={{
        maxWidth:"95%",maxHeight:"92vh",objectFit:"contain",borderRadius:8,
        boxShadow:"0 20px 60px rgba(0,0,0,.5)"
      }} />
      <p style={{
        position:"fixed",bottom:20,left:0,right:0,textAlign:"center",
        color:"rgba(255,255,255,.6)",fontSize:13,fontWeight:600
      }}>{alt}</p>
    </div>
  );
}

// ─── Routing Modal ───────────────
// Shows the full smart routing breakdown for one base style:
//   • Each supply slot (warehouse + per production batch + FOB batches)
//   • Per-slot consumers (orders, APO, VW) with units claimed
//   • FOB customer badges where applicable
//   • "FOB" in place of dates for FOB-flagged production batches
//
// Reuses _routeBaseStyleMobile() so the breakdown is identical to what the
// rest of the app uses for routing decisions. If the SKU reconciliation
// fails (data mismatch), the modal shows a "reconciliation failed" notice
// instead of guessing.
function RoutingModal({ baseStyle, onClose, inventory, productionData, openOrdersData, apoData, allocationData }) {
  if (!baseStyle) return null;
  // the same route the app's numbers use: this style number on its own, allocations applied,
  // feed copies merged (baseStyle is the card's full style number)
  const result = _routeSkuMobile(baseStyle, _mergeRoutingRows(applyVwAllocations(inventory, allocationData)), productionData, openOrdersData, apoData, allocationData);

  // Format slot display order:
  //  • Warehouse first
  //  • Then dated production by arrival ASC (earliest first)
  //  • Then FOB-flagged production
  const slots = result?.slots ? [...result.slots] : [];
  slots.sort((a, b) => {
    if (a.type === "warehouse" && b.type !== "warehouse") return -1;
    if (b.type === "warehouse" && a.type !== "warehouse") return 1;
    if (a.fob_flag && !b.fob_flag) return 1;
    if (b.fob_flag && !a.fob_flag) return -1;
    const aD = a.arrival || a.etd || new Date("2099-12-31");
    const bD = b.arrival || b.etd || new Date("2099-12-31");
    return aD - bD;
  });

  // Sum unallocated supply across all slots (the "available" total)
  const totalSupply = slots.reduce((s, sl) => s + sl.originalUnits, 0);
  const totalClaimed = slots.reduce((s, sl) => s + (sl.originalUnits - sl.units), 0);
  const totalRemaining = slots.reduce((s, sl) => s + sl.units, 0);

  return (
    <div onClick={onClose} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1100,padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:"#fff",borderRadius:14,maxWidth:640,width:"100%",maxHeight:"88vh",display:"flex",flexDirection:"column",boxShadow:"0 25px 60px rgba(0,0,0,.4)" }}>
        {/* Header */}
        <div style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)",color:"#fff",padding:"14px 18px",borderRadius:"14px 14px 0 0",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <div>
            <p style={{ fontSize:11,opacity:.85,textTransform:"uppercase",letterSpacing:.5,marginBottom:2 }}>🎯 Smart Routing</p>
            <h2 style={{ fontSize:18,fontWeight:800,fontFamily:"monospace" }}>{baseStyle}</h2>
            <p style={{ fontSize:11,opacity:.85,marginTop:3 }}>Each demand claim takes from its best slot — tightest order dates first</p>
          </div>
          <button onClick={onClose} style={{ background:"rgba(255,255,255,.2)",border:"none",color:"#fff",fontSize:22,fontWeight:700,width:36,height:36,borderRadius:8,cursor:"pointer" }}>✕</button>
        </div>

        {/* Summary stats */}
        {result && !result.skipped && slots.length > 0 && (
          <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:1,background:"#e5e7eb",borderBottom:"1px solid #e5e7eb" }}>
            <div style={{ background:"#f9fafb",padding:"10px 12px",textAlign:"center" }}>
              <p style={{ fontSize:9,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5 }}>Total Supply</p>
              <p style={{ fontSize:17,fontWeight:800,color:"#1f2937",fontFamily:"monospace" }}>{totalSupply.toLocaleString()}</p>
            </div>
            <div style={{ background:"#f9fafb",padding:"10px 12px",textAlign:"center" }}>
              <p style={{ fontSize:9,color:"#dc2626",textTransform:"uppercase",letterSpacing:.5 }}>Claimed</p>
              <p style={{ fontSize:17,fontWeight:800,color:"#dc2626",fontFamily:"monospace" }}>{totalClaimed.toLocaleString()}</p>
            </div>
            <div style={{ background:"#f9fafb",padding:"10px 12px",textAlign:"center" }}>
              <p style={{ fontSize:9,color:"#16a34a",textTransform:"uppercase",letterSpacing:.5 }}>Available</p>
              <p style={{ fontSize:17,fontWeight:800,color:"#16a34a",fontFamily:"monospace" }}>{totalRemaining.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Scrollable body */}
        <div style={{ overflowY:"auto",padding:"14px 16px",flex:1 }}>
          {/* No data states */}
          {!result && (
            <div style={{ textAlign:"center",padding:"40px 20px",color:"#6b7280" }}>
              <p style={{ fontSize:32,marginBottom:10 }}>📭</p>
              <p style={{ fontSize:14,fontWeight:600,color:"#374151",marginBottom:6 }}>No routing data</p>
              <p style={{ fontSize:12 }}>This style has no committed/allocated demand to route, or no inventory rows match.</p>
            </div>
          )}
          {result && result.skipped && (
            <div style={{ background:"#fef3c7",border:"1px solid #fde68a",borderRadius:10,padding:"14px 16px",margin:"10px 0" }}>
              <p style={{ fontSize:13,fontWeight:700,color:"#92400e",marginBottom:6 }}>⚠ Reconciliation Failed</p>
              <p style={{ fontSize:12,color:"#78350f",lineHeight:1.5 }}>
                Smart routing couldn't reconcile demand against ATS deductions for one or more SKUs. The app is falling back to legacy FIFO for this style. This usually means: an APO/VW allocation row is missing from the feed, an extra row exists with no matching deduction, or there's a stale committed value in the ATS sheet.
              </p>
            </div>
          )}

          {/* Slots */}
          {result && !result.skipped && slots.map((slot, idx) => {
            const claimed = slot.originalUnits - slot.units;
            const pct = slot.originalUnits > 0 ? Math.round(claimed / slot.originalUnits * 100) : 0;
            const isWarehouse = slot.type === "warehouse";
            const isFob = !!slot.fob_flag;

            // Display order for consumers: dated orders first by start, then APO, then VW
            const consumers = [...(slot.consumers || [])].sort((a, b) => {
              // Order: order(dated) > order(undated) > apo > vw
              const rank = (c) => c.kind === "order" ? (c.startDate ? 0 : 1) : (c.kind === "apo" ? 2 : 3);
              const ra = rank(a), rb = rank(b);
              if (ra !== rb) return ra - rb;
              if (a.startDate && b.startDate) return a.startDate - b.startDate;
              return 0;
            });

            return (
              <div key={idx} style={{ marginBottom:14,border:"1px solid #e5e7eb",borderRadius:10,overflow:"hidden" }}>
                {/* Slot header */}
                <div style={{
                  padding:"10px 12px",
                  background: isWarehouse ? "linear-gradient(135deg,#dcfce7,#bbf7d0)" : isFob ? "linear-gradient(135deg,#dbeafe,#bfdbfe)" : "linear-gradient(135deg,#f0fdf4,#dcfce7)",
                  borderBottom:"1px solid #e5e7eb"
                }}>
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4 }}>
                    <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                      {isWarehouse ? (
                        <span style={{ fontSize:13,fontWeight:800,color:slot.nj?"#b45309":"#15803d" }}>{slot.nj ? `🏠 ${slot.landing || "NJ"} Warehouse (last resort)` : "🏠 Warehouse"}</span>
                      ) : (
                        <>
                          <span style={{ fontFamily:"monospace",fontSize:13,fontWeight:800,color:isFob?"#1d4ed8":"#15803d" }}>🚢 {slot.po || "—"}</span>
                          {isFob && (
                            <span title={`David's ledger ETD: ${slot.fob_note || "be ready"}`} style={{ background:"#1d4ed8",color:"#fff",fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:99,letterSpacing:.3 }}>FOB</span>
                          )}
                          {slot.nj && (
                            <span title={`Lands at the ${slot.landing || "NJ"} warehouse. Used only when no other supply exists for this style.`} style={{ background:"#b45309",color:"#fff",fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:99,letterSpacing:.3 }}>{slot.landing || "NJ"} LANDING · LAST RESORT</span>
                          )}
                        </>
                      )}
                    </div>
                    <span style={{ fontSize:11,fontFamily:"monospace",fontWeight:700,color:"#374151" }}>{slot.originalUnits.toLocaleString()} units</span>
                  </div>
                  {slot.poName && (
                    <p style={{ fontSize:10,color:"#6b7280",marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }} title={slot.poName}>{slot.poName}</p>
                  )}
                  <p style={{ fontSize:10,color:isFob?"#1d4ed8":"#6b7280",fontWeight:isFob?700:400 }}>
                    {isWarehouse
                      ? "Available immediately"
                      : isFob
                        ? <>Ex-Factory <strong style={{ background:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong> → Arrival <strong style={{ background:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong></>
                        : <>Ex-Factory <strong>{slot.etd ? formatDateShort(slot.etd) : "—"}</strong> → Arrival <strong>{slot.arrival ? formatDateShort(slot.arrival) : "—"}</strong></>}
                  </p>
                  {/* Progress bar */}
                  <div style={{ marginTop:6,background:"#fff",borderRadius:99,height:6,overflow:"hidden",border:"1px solid #d1d5db" }}>
                    <div style={{ width:`${pct}%`,height:"100%",background: pct >= 100 ? "#dc2626" : pct >= 80 ? "#f59e0b" : "#16a34a",transition:"width .3s" }} />
                  </div>
                  <p style={{ fontSize:10,color:"#6b7280",marginTop:3,fontFamily:"monospace" }}>
                    {claimed.toLocaleString()} of {slot.originalUnits.toLocaleString()} claimed ({pct}%) · <span style={{ color: slot.units > 0 ? "#16a34a" : "#dc2626",fontWeight:700 }}>{slot.units.toLocaleString()} available</span>
                  </p>
                </div>

                {/* Consumer rows */}
                {consumers.length === 0 ? (
                  <p style={{ padding:"10px 12px",fontSize:11,color:"#9ca3af",fontStyle:"italic" }}>No claims — fully available</p>
                ) : (
                  <div>
                    {/* Column headers */}
                    <div style={{ display:"grid",gridTemplateColumns:"60px 1fr auto auto",padding:"5px 12px",background:"#f9fafb",fontSize:9,fontWeight:700,color:"#6b7280",textTransform:"uppercase",letterSpacing:.3,gap:8,borderBottom:"1px solid #e5e7eb" }}>
                      <span>Type</span>
                      <span>Customer</span>
                      <span>Start</span>
                      <span style={{ textAlign:"right" }}>Units</span>
                    </div>
                    {consumers.map((c, ci) => {
                      const isOrder = c.kind === "order";
                      const isAPO = c.kind === "apo";
                      const isVW = c.kind === "vw";
                      const isFobConsumer = !!c.isFob;
                      // Friendly customer name lookup (customer code is in c.customer for orders)
                      let custDisplay = c.customer || "—";
                      if (isOrder) {
                        const code = (c.customer || "").toUpperCase().trim();
                        // Friendly name from CUSTOMER_CODES if it's a 2-char SKU prefix code
                        // (open orders feed sometimes carries full customer string already)
                        if (code.length <= 4 && CUSTOMER_CODES[code]) custDisplay = CUSTOMER_CODES[code];
                      }
                      const tagBg = isOrder ? (isFobConsumer ? "#dbeafe" : "#fef3c7") : isAPO ? "#fce7f3" : "#e0e7ff";
                      const tagColor = isOrder ? (isFobConsumer ? "#1d4ed8" : "#a16207") : isAPO ? "#be185d" : "#3730a3";
                      const tagLabel = isOrder ? "ORDER" : isAPO ? "APO" : "VW";
                      return (
                        <div key={ci} style={{ display:"grid",gridTemplateColumns:"60px 1fr auto auto",padding:"7px 12px",fontSize:11,gap:8,alignItems:"center",borderBottom: ci < consumers.length-1 ? "1px solid #f3f4f6" : "none",background: ci%2===0 ? "#fff" : "#fafafa" }}>
                          <span style={{ fontSize:9,fontWeight:700,background:tagBg,color:tagColor,padding:"2px 6px",borderRadius:4,textAlign:"center",letterSpacing:.3 }}>{tagLabel}</span>
                          <div style={{ minWidth:0,overflow:"hidden" }}>
                            <p style={{ fontWeight:600,color:"#1f2937",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }} title={custDisplay}>
                              {custDisplay}
                              {isFobConsumer && <span title="FOB customer (overseas pickup)" style={{ marginLeft:5,fontSize:8,fontWeight:700,background:"#dbeafe",color:"#1d4ed8",padding:"1px 5px",borderRadius:99 }}>FOB</span>}
                              {c._fobWarehouseFallback
                                ? <span title="FOB customer pulled from US warehouse — no production batches available. Verify customer FOB flag and ledger." style={{ marginLeft:5,fontSize:8,fontWeight:700,background:"#fef3c7",color:"#92400e",padding:"1px 5px",borderRadius:99 }}>⚠ WH FALLBACK</span>
                                : (c._forced && <span title="Forced into earlier slot — could not meet ship date" style={{ marginLeft:5,fontSize:9,color:"#d97706" }}>⚠</span>)}
                              {c._oneTimeNj && <span title="One-time exception for this style only (David, Sep 30 2026): this order takes the NJ units first." style={{ marginLeft:5,fontSize:8,fontWeight:700,background:"#ffe4e6",color:"#e11d48",padding:"1px 5px",borderRadius:99 }}>📌 NJ ONE-TIME</span>}
                            </p>
                            {isOrder && c.orderNo && (
                              <p style={{ fontSize:9,color:"#6b7280",fontFamily:"monospace",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>PO {c.orderNo}</p>
                            )}
                            {c.targetSku && c.targetSku !== baseStyle && (
                              <p style={{ fontSize:9,color:"#9ca3af",fontFamily:"monospace" }}>{c.targetSku}</p>
                            )}
                          </div>
                          <span style={{ fontSize:10,color:"#6b7280" }}>{isOrder ? (c.startDate ? formatDateShort(c.startDate) : "—") : "—"}</span>
                          <span style={{ fontFamily:"monospace",fontWeight:700,color:"#1f2937",textAlign:"right" }}>{c.units.toLocaleString()}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Legend at bottom */}
          {result && !result.skipped && slots.length > 0 && (
            <div style={{ marginTop:14,padding:"10px 12px",background:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:8,fontSize:10,color:"#6b7280",lineHeight:1.5 }}>
              <p style={{ fontWeight:700,color:"#374151",marginBottom:5 }}>How it works</p>
              <p>Tightest order start dates take from the LATEST production batch they can hit, leaving earlier supply free for orders downstream. FOB customers (GLOB, BFL, TJXAU, TJXUK, HALF, MULT, MULT1) pick up overseas — they prefer FOB-flagged batches and use ex-factory dates, never US warehouse.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// EXPORT ROW BUILDERS
// ═══════════════════════════════════════════
// Mirror the desktop's exportBrand()/buildCatalogExportItem() payload shape.
// The backend renders columns from fields the FRONTEND computes (color, fit,
// fabrication, delivery, warehouse names, prepack hints) — raw inventory items
// export with "N/A"/"Standard Fabric" everywhere, so rows must go through here.

// Flow expansion for exports — same math as the inline flow-mode expansion in
// filteredItems (proportional ledger→incoming scaling + FIFO overseas
// deduction). Mirrors desktop expandItemsToFlowRows: no-ops if rows are
// already expanded, keeps no-production items as a single dateless row.
function expandItemsToFlowRowsForExport(items, inventory, productionData, suppressionOverrides) {
  if (!items || items.length === 0) return [];
  if (items.some(i => i && i._flow)) return items; // already expanded
  const invBySku = new Map();
  (inventory || []).forEach(r => invBySku.set(r.sku, r));
  // a date window's lot list must stay inside the ledger this export may use (customer
  // exports pass a ledger without the admin-only hidden-landing lots)
  const allowed = new Set(productionData || []);
  const flowItems = [];
  items.forEach(item => {
    const rawItem = invBySku.get(item.sku);
    const rawWh = rawItem ? (rawItem.jtw||0)+(rawItem.tr||0)+(rawItem.dcw||0)+(rawItem.qa||0)+(rawItem.nj||0)+(rawItem.abfi||0) : 0;
    const split = item._dateLotSplit
      ? item._dateLotSplit.filter(r => allowed.has(r.lot))
      : splitOverseasLots([...getActiveProductionForSku(item.sku, productionData, rawWh, suppressionOverrides)].sort(_byArrival),
          item.incoming || 0, item._overseas_deducted || 0);
    if (split.length === 0) {
      // on order with no ledger line: the style's whole incoming and its order deduction, as a
      // lot row carries (its ATS here made a sold-out style export 0 incoming; desktop v73)
      flowItems.push({ ...item, _flow: true, _flow_production: "", _flow_po: "No Production Data", _flow_units: item.incoming || 0, _flow_deducted: item._overseas_deducted || 0, _flow_etd: null, _flow_arrival: null });
      return;
    }
    split.forEach(r => {
      flowItems.push({
        ...item,
        total_ats: r.ats,
        _flow: true,
        _flow_lot: r.lot,
        _flow_production: r.lot.production, _flow_po: r.lot.poName,
        _flow_units: r.share, _flow_deducted: r.ded,
        _flow_etd: r.lot.etd, _flow_arrival: r.lot.arrival
      });
    });
  });
  return flowItems;
}

// One export row. custView=false → full admin columns (warehouses, committed,
// allocated, per-PO production detail); custView=true → catalog format (no
// committed/allocated, warehouse NAMES not quantities, PO Ref #).
function buildExportRow(item, { custView, filterMode, productionData, suppressionOverrides, styleOverrides, colorMap, rawWhBySku }) {
  const wh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
  let delivery = "ATS";
  let arrivalStr = "", etdStr = "", nearestPoRef = "";
  // Per-PO flow rows keep their OWN dates only (blank when the ledger has none);
  // never borrow a sibling production's dates (mirrors desktop, Sep 3 2026).
  if (item._flow || item._flow_etd || item._flow_arrival) {
    // Flow row — per-PO dates already on the item
    etdStr = item._flow_etd ? formatDateShort(item._flow_etd) : "";
    arrivalStr = item._flow_arrival ? formatDateShort(item._flow_arrival) : "";
    nearestPoRef = item._flow_production || "";
  } else {
    // Nearest arrival from production data. Suppression check needs the RAW
    // warehouse count — incoming mode zeroes the item's own wh fields.
    const rawWh = rawWhBySku && rawWhBySku.has(item.sku) ? rawWhBySku.get(item.sku) : wh;
    const allowed = item._dateFilteredProds ? new Set(productionData || []) : null;
    const prods = item._dateFilteredProds
      ? item._dateFilteredProds.filter(p => allowed.has(p))
      : getActiveProductionForSku(item.sku, productionData, rawWh, suppressionOverrides);
    if (prods.length > 0) {
      const sorted = [...prods].sort((a, b) => (a.arrival || new Date("2099-01-01")) - (b.arrival || new Date("2099-01-01")));
      arrivalStr = sorted[0].arrival ? formatDateShort(sorted[0].arrival) : "";
      etdStr = sorted[0].etd ? formatDateShort(sorted[0].etd) : "";
      nearestPoRef = sorted[0].production || "";
    }
  }
  if (wh === 0 && (item.incoming || 0) > 0) delivery = arrivalStr || "Overseas";

  const fabric = getFabricFromSKU(item.sku, styleOverrides);
  const colorInfo = getStyleColorInfo(item.sku, item.brand_abbr || item.brand, colorMap, styleOverrides);
  const ov = getStyleOverride(item.sku, styleOverrides);
  // Flow rows carry their per-PO share in _flow_units; plain rows the rolled-up total
  const incomingVal = item._flow ? (item._flow_units || 0) : (item.incoming || 0);
  const base = {
    sku: item.sku,
    brand_abbr: item.brand_abbr,
    brand_full: item.brand_full,
    color: colorInfo ? colorInfo.display : "",
    fit: getFitFromSKU(item.sku, styleOverrides),
    fabric_code: fabric.code,
    fabrication: fabric.description,
    delivery,
    total_ats: item.total_ats,
    // Prepack grid hints — sent so backend grids match what the tiles show
    _export_category: getDetailedCategory(item.sku, item.brand_abbr, styleOverrides),
    _export_fit: extractFitCode(item.sku),
    _export_customer: (item.sku || "").substring(0, 2).toUpperCase(),
    _override_size_pack: (ov && ov.sizePack) ? ov.sizePack : null
  };

  if (custView) {
    if (filterMode !== "incoming") {
      const whNames = [];
      if (item.jtw > 0) whNames.push("JTW");
      if (item.tr > 0) whNames.push("TR");
      if (item.dcw > 0) whNames.push("DCW");
      if ((item.qa||0) > 0) whNames.push("QA");
      // NJ is admin-only: never named on a customer sheet (Sep 3 2026 audit).
      base.warehouse = whNames.join(", ") || "—";
    }
    base.incoming = incomingVal;
    if (filterMode === "incoming" && item._flow) base.po_ref = item._flow_production || "";
    if (filterMode === "all" && (item.incoming || 0) > 0 && nearestPoRef) base.po_ref = nearestPoRef;
  } else {
    base.jtw = item.jtw;
    base.tr = item.tr;
    base.dcw = item.dcw;
    base.qa = item.qa || 0;
    base.nj = item.nj || 0;
    base.abfi = item.abfi || 0;
    base.incoming = incomingVal;
    base.total_warehouse = item.total_warehouse;
    base.committed = item.committed;
    base.allocated = item.allocated;
    if (item._flow) {
      base.production = item._flow_production || "";
      base.po_name = item._flow_po || "";
    }
  }
  if (filterMode === "incoming" || (custView && filterMode === "all")) {
    base.ex_factory = etdStr;
    base.arrival = arrivalStr;
  }
  return base;
}

// ─── Export Panel ────────────────
// currentLabel: the open page's name when it is not one brand (the All Brands page)
function ExportPanel({ onClose, brands, currentBrand, currentLabel, filterMode, API_URL, filteredItems, productionData, viewMode, suppressionOverrides, styleOverrides, colorMap, prepackDefaults, inventory, flowMode, warehouseFilter, factoryPicks = [] }) {
  const [manifest, setManifest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);
  const [regenerating, setRegenerating] = useState(false);
  const [regenProgress, setRegenProgress] = useState("");
  const [exportStyle, setExportStyle] = useState("admin"); // "admin" | "customer"
  const custView = exportStyle === "customer";
  // Multi-select: tap brand rows to pick any set, then Generate builds one file
  // (single brand → /export line sheet, 2+ → /export-multi, one tab per brand)
  const [selectedBrands, setSelectedBrands] = useState(new Set());

  useEffect(() => {
    fetchManifest();
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const fetchManifest = async () => {
    try {
      const resp = await fetch(`${API_URL}/exports`);
      if (resp.ok) { setManifest(await resp.json()); }
    } catch (e) { console.warn("Export manifest error:", e); }
    setLoading(false);
  };

  // Raw warehouse per SKU for suppression checks (incoming mode zeroes item wh)
  const rawWhBySku = useMemo(() => {
    const m = new Map();
    (inventory || []).forEach(r => m.set(r.sku, (r.jtw||0)+(r.tr||0)+(r.dcw||0)+(r.qa||0)+(r.nj||0)+(r.abfi||0)));
    return m;
  }, [inventory]);

  // the ticked factories narrow every export in the Overseas view (brands arrive narrowed)
  const facPicked = filterMode === "incoming" && factoryPicks.length > 0;
  // Filename mode tag — includes the warehouse sub-filter when one is active, and the ticked
  // factories as the desktop names them ("Overseas_Factory_TF_NB")
  const fileModeLabel = filterMode === "incoming"
    ? "Overseas" + (facPicked ? "_" + ("Factory " + factoryPicks.map(c => c === FACTORY_NONE ? "No factory code" : c).join(" ")).replace(/[^A-Za-z0-9]+/g, "_") : "")
    : filterMode === "ats" ? (warehouseFilter && warehouseFilter !== "all" ? `Warehouse_${warehouseFilter.toUpperCase()}` : "Warehouse")
    : "All";
  const dateSuffix = new Date().toISOString().slice(0, 10);

  // Sort (customer = ATS desc like catalog exports, admin = warehouse desc),
  // force flow expansion where the desktop does, then build backend-ready rows.
  // Customer view: NJ (Edison 3PL) is admin-only. The phone is always authenticated,
  // so the server's anonymous-catalog scrub never runs — strip here (Sep 3 2026 audit).
  const stripNjForCustomer = (items) => {
   // one-time NJ exception: the style's NJ units (on its size rows once landed) take the order
   // they cover with them, on the row that carries the order (the base row, whose own nj can be 0)
   const oneOffNj = _oneTimeNjStyleNj(inventory);
   return items.filter(i => !i._nj_synth).map(i => {
    // Restricted warehouses NJ + ABFI (same rules, Sep 9 2026).
    const nj = +(i.nj || 0) + +(i.abfi || 0);
    const cover = _oneTimeNjCover(i, oneOffNj);
    if (!nj && !cover && !("nj" in i) && !("abfi" in i)) return i;
    const c = { ...i };
    if (cover) _oneTimeNjUncommit(c, cover);
    if (nj || cover) {
      c.total_warehouse = Math.max(0, (c.total_warehouse || 0) - nj); c.total_ats = (c.total_ats || 0) - nj + cover;
      // NJ was this row's ONLY stock (nothing else in any warehouse, nothing incoming,
      // no ATS left): never on a customer sheet, not even as a zero row (Sep 4 2026).
      if (nj && c.total_warehouse <= 0 && (c.incoming || 0) <= 0 && c.total_ats <= 0) return null;
    }
    c.nj = 0; c.abfi = 0;
    return c;
   }).filter(Boolean);
  };
  // The server cuts NJ/AE/AW/ABFI-landing units from customer rows unless told they were
  // already cut. They are, whenever the ledger loaded (stripHiddenLandingForCustomer).
  const landingStripped = custView && (productionData || []).length > 0;
  // Customer view: NJ/AE/AW-landing productions (ledger column I) are admin-only too.
  // Their units come out of incoming + Total ATS, dates / PO Ref # come from visible
  // productions only, and a style whose only supply lands there drops (Sep 4 2026).
  const HIDDEN_LANDING_WH = ["NJ", "AE", "AW", "ABFI"];
  const isHiddenLandingProd = (p) => HIDDEN_LANDING_WH.includes(String(p.warehouse || "").toUpperCase());
  const customerProductionData = useMemo(() => (productionData || []).filter(p => !isHiddenLandingProd(p)), [productionData]);
  const stripHiddenLandingForCustomer = (items) => {
    const hidden = new Map(), visible = new Set();
    (productionData || []).forEach(p => {
      const st = String(p.style || "").toUpperCase();
      if (!st) return;
      if (isHiddenLandingProd(p)) hidden.set(st, (hidden.get(st) || 0) + (+p.units || 0));
      else if ((+p.units || 0) > 0) visible.add(st);
    });
    if (!hidden.size) return items;   // no hidden-landing lot in the ledger at all
    const out = [];
    items.forEach(i => {
      const st = String(i.sku || "").toUpperCase();
      // A flow row (the on-screen Flow Mode list) is ONE lot: a hidden-landing lot's row never
      // reaches a customer, any other row goes as it is (its units are already its own share).
      if (i._flow) {
        if (i._flow_lot && isHiddenLandingProd(i._flow_lot)) return;
        out.push(i);
        return;
      }
      // A date-filtered style carries the exact split of its in-window lots: keep the visible
      // lots and their numbers, drop the hidden ones.
      if (i._dateLotSplit) {
        const vis = i._dateLotSplit.filter(r => !isHiddenLandingProd(r.lot));
        if (vis.length === i._dateLotSplit.length) { out.push(i); return; }
        const inc = vis.reduce((s, r) => s + r.share, 0);
        if (inc <= 0 && (+(i.total_warehouse || 0)) <= 0) return;   // only hidden supply was in the window
        out.push({ ...i, incoming: inc, total_ats: vis.reduce((s, r) => s + r.ats, 0),
          _dateLotSplit: vis, _dateFilteredProds: vis.map(r => r.lot) });
        return;
      }
      const h = hidden.get(st) || 0;
      const hasVisible = visible.has(st);
      if (h <= 0) { out.push(i); return; }
      const c = { ...i };
      const inc = +(c.incoming || 0);
      // every production hidden -> ALL overseas supply is invisible; mixed -> hidden units only
      const cut = hasVisible ? Math.min(inc, h) : inc;
      if (cut > 0) {
        c.incoming = inc - cut;
        if (filterMode !== "ats") {
          // one-time NJ exception: the order these units cover leaves with them
          const cover = _oneTimeNjCover(c, cut);
          c.total_ats = (+(c.total_ats || 0)) - cut + cover;
          if (cover) _oneTimeNjUncommit(c, cover);
        }
      }
      if ((+(c.total_warehouse || 0)) <= 0 && (+(c.incoming || 0)) <= 0) return;   // only supply was hidden
      out.push(c);
    });
    return out;
  };
  const buildRows = (items, { preSorted = false } = {}) => {
    let out = custView ? stripHiddenLandingForCustomer(stripNjForCustomer([...items])) : [...items];
    const prodData = custView ? customerProductionData : productionData;
    if (!preSorted) out.sort((a, b) => custView ? ((b.total_ats||0)-(a.total_ats||0)) : ((b.total_warehouse||0)-(a.total_warehouse||0)));
    if ((flowMode || custView) && filterMode === "incoming") {
      out = expandItemsToFlowRowsForExport(out, inventory, prodData, suppressionOverrides);
    }
    const opts = { custView, filterMode, productionData: prodData, suppressionOverrides, styleOverrides, colorMap, rawWhBySku };
    return out.map(i => buildExportRow(i, opts));
  };

  // flow_mode payload flag — gates the Production #/PO Name (admin) and
  // PO Ref #/Factory (customer) columns server-side
  const flowFlagFor = (items) => custView
    ? (filterMode === "incoming" || (filterMode === "all" && items.some(i => (i.incoming||0) > 0)))
    : (flowMode && filterMode === "incoming");

  const triggerDownload = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name;
    a.click(); URL.revokeObjectURL(url);
  };

  const postExport = async (endpoint, payload, timeoutMs) => {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Status ${resp.status}`);
      }
      return await resp.blob();
    } finally { clearTimeout(tid); }
  };

  const handleExportCurrentView = async () => {
    if (!filteredItems?.length) return;
    const brandName = currentLabel || (currentBrand ? (brands[currentBrand]?.full_name || currentBrand) : "Inventory");
    const filename = `${brandName}_${fileModeLabel}`;
    setDownloading("CURRENT");
    try {
      // Keep the on-screen sort — export exactly what's being viewed
      const blob = await postExport("/export", {
        data: buildRows(filteredItems, { preSorted: true }),
        filename,
        view_mode: filterMode,
        catalog_mode: custView,
        nj_stripped: custView,   // NJ already removed client-side; server must not subtract again
        abfi_stripped: custView,
        hidden_landing_stripped: landingStripped,
        flow_mode: flowFlagFor(filteredItems),
        prepack_defaults: prepackDefaults || []
      }, 300000);
      triggerDownload(blob, `${filename.replace(/\s/g,"_")}${custView ? "_Customer_View" : ""}_${dateSuffix}.xlsx`);
    } catch (e) { alert("Export failed: " + e.message); }
    setDownloading(null);
  };

  const handleExportBrandFiltered = async (abbr) => {
    const brandInfo = brands[abbr];
    if (!brandInfo?.items?.length) return;
    const brandName = brandInfo.full_name || abbr;
    setDownloading(abbr);
    try {
      const blob = await postExport("/export", {
        data: buildRows(brandInfo.items),
        filename: `${brandName}_${fileModeLabel}`,
        view_mode: filterMode,
        catalog_mode: custView,
        nj_stripped: custView,
        abfi_stripped: custView,
        hidden_landing_stripped: landingStripped,
        flow_mode: flowFlagFor(brandInfo.items),
        prepack_defaults: prepackDefaults || []
      }, 300000);
      triggerDownload(blob, `${brandName.replace(/\s/g,"_")}_${fileModeLabel}${custView ? "_Customer_View" : ""}_${dateSuffix}.xlsx`);
    } catch (e) { alert(`Export failed for ${brandName}: ${e.message}`); }
    setDownloading(null);
  };

  const handleDownloadAll = async () => {
    setDownloading("ALL");
    try {
      if (!custView && filterMode === "all") {
        // Admin + All Inventory → server's pre-built instant workbook
        const resp = await fetch(`${API_URL}/download/all`);
        if (!resp.ok) throw new Error("Not ready — try Regenerate first");
        triggerDownload(await resp.blob(), `All_Brands_${dateSuffix}.xlsx`);
      } else {
        // Filter-aware / customer view: build on demand, one tab per brand
        const entries = sortBrands(Object.entries(brands)).filter(([, info]) => (info.items || []).length > 0);
        const brandsList = entries
          .map(([abbr, info]) => ({ brand_name: info.full_name || abbr, items: buildRows(info.items) }))
          .filter(b => b.items.length > 0);
        if (brandsList.length === 0) throw new Error("Nothing to export in this view");
        const allItems = entries.flatMap(([, info]) => info.items || []);
        const blob = await postExport("/export-multi", {
          brands: brandsList,
          filename: `All_Brands_${fileModeLabel}`,
          view_mode: filterMode,
          catalog_mode: custView,
          nj_stripped: custView,
          abfi_stripped: custView,
          hidden_landing_stripped: landingStripped,
          flow_mode: flowFlagFor(allItems),
          prepack_defaults: prepackDefaults || []
        }, 600000);
        triggerDownload(blob, `All_Brands_${fileModeLabel}${custView ? "_Customer_View" : ""}_${dateSuffix}.xlsx`);
      }
    } catch (e) { alert("All-brands export failed: " + e.message); }
    setDownloading(null);
  };

  // ── Multi-select helpers ──
  const toggleBrandSelected = (abbr) => {
    setSelectedBrands(prev => {
      const next = new Set(prev);
      if (next.has(abbr)) next.delete(abbr); else next.add(abbr);
      return next;
    });
  };
  const selectAllBrands = () => {
    const all = sortBrands(Object.entries(brands))
      .filter(([, info]) => (info.items || []).length > 0)
      .map(([abbr]) => abbr);
    setSelectedBrands(new Set(all));
  };
  const clearBrandSelection = () => setSelectedBrands(new Set());

  const handleGenerateSelected = async () => {
    // Re-derive from BRAND_ORDER so tab order is stable regardless of tap order
    const entries = sortBrands(Object.entries(brands))
      .filter(([abbr, info]) => selectedBrands.has(abbr) && (info.items || []).length > 0);
    if (entries.length === 0) return;
    if (entries.length === 1) {
      // Single brand — same line sheet as a single-brand export (incl. size charts)
      await handleExportBrandFiltered(entries[0][0]);
      return;
    }
    setDownloading("GEN");
    try {
      const brandsList = entries
        .map(([abbr, info]) => ({ brand_name: info.full_name || abbr, items: buildRows(info.items) }))
        .filter(b => b.items.length > 0);
      const allItems = entries.flatMap(([, info]) => info.items || []);
      const filename = `Versa_${brandsList.length}_Brands_${fileModeLabel}`;
      const blob = await postExport("/export-multi", {
        brands: brandsList,
        filename,
        view_mode: filterMode,
        catalog_mode: custView,
        nj_stripped: custView,
        abfi_stripped: custView,
        hidden_landing_stripped: landingStripped,
        flow_mode: flowFlagFor(allItems),
        prepack_defaults: prepackDefaults || []
      }, 600000);
      triggerDownload(blob, `${filename}${custView ? "_Customer_View" : ""}_${dateSuffix}.xlsx`);
    } catch (e) { alert("Export failed: " + e.message); }
    setDownloading(null);
  };

  const handleRegenerate = async () => {
    setRegenerating(true); setRegenProgress("Starting...");
    try {
      await fetch(`${API_URL}/regenerate`, { method: "POST" });
      setRegenProgress("Generating exports...");
      const poll = setInterval(async () => {
        try {
          const resp = await fetch(`${API_URL}/exports`);
          if (resp.ok) {
            const m = await resp.json();
            if (m.generating) {
              setRegenProgress(m.progress || "Working...");
            } else {
              clearInterval(poll);
              setManifest(m);
              setRegenerating(false);
              setRegenProgress("");
            }
          }
        } catch (_) {}
      }, 3000);
    } catch (e) {
      setRegenerating(false); setRegenProgress("Error: " + e.message);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return "—";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  };

  const formatTime = (ts) => {
    if (!ts) return "never";
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", { month:"short", day:"numeric" }) + " " + d.toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" });
  };

  const filterLabel = filterMode === "incoming" ? "🚢 Overseas" : filterMode === "ats" ? (warehouseFilter && warehouseFilter !== "all" ? `🏭 ${warehouseFilter.toUpperCase()}` : "🏭 Warehouse") : "📦 All Inventory";
  const filterColor = filterMode === "incoming" ? "#f59e0b" : filterMode === "ats" ? "#3b82f6" : "#10b981";
  const isInBrand = viewMode === "inventory" && currentBrand;
  const currentBrandName = currentLabel || (currentBrand ? (brands[currentBrand]?.full_name || currentBrand) : "");

  // Sort brands: current brand first, then alphabetical
  const sortedBrands = sortBrands(Object.entries(brands));

  return (
    <div onClick={onClose} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(6px)",zIndex:1050,display:"flex",alignItems:"center",justifyContent:"center",padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:"#1e293b",borderRadius:16,border:"1px solid rgba(255,255,255,.1)",maxWidth:520,width:"100%",maxHeight:"85vh",display:"flex",flexDirection:"column",overflow:"hidden" }}>
        {/* Header */}
        <div style={{ padding:"16px 20px",borderBottom:"1px solid rgba(255,255,255,.08)",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <div>
            <h2 style={{ color:"#f1f5f9",fontSize:18,fontWeight:800 }}>📊 Excel Exports</h2>
            <p style={{ color:"#64748b",fontSize:12,marginTop:2 }}>
              <span style={{ color:filterColor,fontWeight:600 }}>{filterLabel}</span>
              {facPicked && <span style={{ color:"#c4b5fd",fontWeight:600 }}> · 🏭 {factoriesSummary(factoryPicks)}</span>}
              <span style={{ color: custView ? "#fbbf24" : "#818cf8",fontWeight:600 }}> · {custView ? "🛍️ Customer View" : "🗂️ Admin"}</span>
              {isInBrand && <span> · {currentBrandName}</span>}
            </p>
          </div>
          <button onClick={onClose} style={{ background:"rgba(255,255,255,.08)",border:"none",color:"#94a3b8",fontSize:18,width:36,height:36,borderRadius:10,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}>✕</button>
        </div>

        {/* Content */}
        <div style={{ flex:1,overflowY:"auto",padding:"12px 20px" }}>
          {loading ? (
            <div style={{ textAlign:"center",padding:40,color:"#64748b" }}>Loading exports...</div>
          ) : (
            <>
              {/* Export style — Admin vs Customer (mirrors desktop chooseExportStyle) */}
              <div style={{ marginBottom:16 }}>
                <p style={{ color:"#94a3b8",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:8 }}>Export Style</p>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
                  {[
                    { key:"admin", icon:"🗂️", title:"Full Admin", desc:"All columns — warehouses, committed, allocated, production detail", color:"#818cf8" },
                    { key:"customer", icon:"🛍️", title:"Customer View", desc:"What a customer catalog exports — reduced info, same items", color:"#fbbf24" },
                  ].map(s => {
                    const active = exportStyle === s.key;
                    return (
                      <button key={s.key} onClick={() => setExportStyle(s.key)} style={{
                        textAlign:"left",padding:"10px 12px",borderRadius:10,cursor:"pointer",transition:"all .15s",
                        background: active ? `${s.color}22` : "rgba(255,255,255,.04)",
                        border: active ? `2px solid ${s.color}` : "2px solid rgba(255,255,255,.08)"
                      }}>
                        <div style={{ fontWeight:800,fontSize:13,color: active ? s.color : "#e2e8f0" }}>{s.icon} {s.title}</div>
                        <div style={{ fontSize:10,color:"#64748b",marginTop:3,lineHeight:1.4 }}>{s.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Current View Export - shown when inside a brand */}
              {isInBrand && filteredItems?.length > 0 && (
                <div style={{ marginBottom:16 }}>
                  <p style={{ color:"#94a3b8",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:8 }}>Current View</p>
                  <button onClick={handleExportCurrentView} disabled={downloading === "CURRENT"} style={{
                    width:"100%",background:`linear-gradient(135deg,${filterColor},${filterColor}cc)`,color:"#fff",border:"none",
                    padding:"14px 16px",borderRadius:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"space-between",
                    opacity: downloading === "CURRENT" ? 0.6 : 1, transition:"all .2s"
                  }}>
                    <div style={{ textAlign:"left" }}>
                      <span style={{ fontWeight:800,fontSize:14 }}>📥 Export {currentBrandName}</span>
                      <p style={{ fontSize:11,opacity:0.85,marginTop:2 }}>
                        {filteredItems.length} {filteredItems.some(i => i._flow) ? "flow rows" : "styles"} · {filterLabel}{custView ? " · 🛍️ Customer View" : ""}
                        {filterMode === "incoming" && " · Includes Ex-Factory & Arrival dates"}
                      </p>
                    </div>
                    <span style={{ fontSize:13,fontWeight:600 }}>{downloading === "CURRENT" ? "⏳" : ".xlsx"}</span>
                  </button>
                </div>
              )}

              {/* All brands by filter */}
              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:8,flexWrap:"wrap" }}>
                <p style={{ color:"#94a3b8",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1 }}>
                  Export by Brand ({filterLabel})
                </p>
                <div style={{ display:"flex",gap:6 }}>
                  <button onClick={selectAllBrands} style={{ background:"rgba(129,140,248,.12)",border:"1px solid rgba(129,140,248,.3)",color:"#818cf8",padding:"4px 10px",borderRadius:8,fontSize:10,fontWeight:700,cursor:"pointer" }}>Select All</button>
                  {selectedBrands.size > 0 && (
                    <button onClick={clearBrandSelection} style={{ background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",color:"#94a3b8",padding:"4px 10px",borderRadius:8,fontSize:10,fontWeight:700,cursor:"pointer" }}>Clear ({selectedBrands.size})</button>
                  )}
                </div>
              </div>
              <p style={{ color:"#475569",fontSize:10,marginBottom:8 }}>Tap brands to select any combination, then hit ⚡ Generate below</p>

              {/* Download All — instant pre-built file for Admin+All, on-demand multi-tab build otherwise */}
              <button onClick={handleDownloadAll} disabled={downloading === "ALL"} style={{
                width:"100%",background:"linear-gradient(135deg,#818cf8,#6366f1)",color:"#fff",border:"none",
                padding:"14px 16px",borderRadius:12,cursor:"pointer",marginBottom:12,display:"flex",alignItems:"center",justifyContent:"space-between",
                opacity: downloading === "ALL" ? 0.6 : 1, transition:"all .2s"
              }}>
                <div style={{ textAlign:"left" }}>
                  <span style={{ fontWeight:800,fontSize:14 }}>📥 Download All Brands</span>
                  <p style={{ fontSize:11,opacity:0.8,marginTop:2 }}>
                    {!custView && filterMode === "all"
                      ? (manifest?.all_brands ? `${manifest.all_brands.items_count} items · ${formatSize(manifest.all_brands.size_bytes)} · ⚡ Instant` : "Complete inventory with images")
                      : `One tab per brand · ${filterLabel}${custView ? " · 🛍️ Customer View" : ""} · may take a few minutes`}
                  </p>
                </div>
                <span style={{ fontSize:13,fontWeight:600 }}>{downloading === "ALL" ? "⏳" : ".xlsx"}</span>
              </button>

              {/* Individual brands — tap to toggle selection */}
              <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
                {sortedBrands.map(([abbr, info]) => {
                  const mBrand = manifest?.brands?.[abbr];
                  const isCurrent = currentBrand && abbr === currentBrand;
                  const itemCount = (info.items||[]).length;
                  const isSelected = selectedBrands.has(abbr);
                  return (
                    <button key={abbr} onClick={() => toggleBrandSelected(abbr)} disabled={itemCount === 0}
                      style={{
                        display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,
                        background: isSelected ? "rgba(129,140,248,.18)" : isCurrent ? "rgba(129,140,248,.08)" : "rgba(255,255,255,.04)",
                        border: isSelected ? "1.5px solid #818cf8" : isCurrent ? "1px solid rgba(129,140,248,.3)" : "1px solid rgba(255,255,255,.06)",
                        borderRadius:10,padding:"10px 14px",cursor: itemCount > 0 ? "pointer" : "default",transition:"all .15s",
                        opacity: itemCount === 0 ? 0.4 : 1,
                        color:"#e2e8f0"
                      }}>
                      <div style={{ textAlign:"left",flex:1,minWidth:0 }}>
                        <span style={{ fontWeight:700,fontSize:13 }}>{info.full_name || abbr}</span>
                        {isCurrent && <span style={{ fontSize:9,background:"#818cf8",color:"#fff",padding:"2px 6px",borderRadius:4,marginLeft:8,fontWeight:700 }}>CURRENT</span>}
                        <p style={{ fontSize:11,color:"#64748b",marginTop:1 }}>
                          {itemCount} styles{filterMode === "all" && mBrand ? ` · ${formatSize(mBrand.size_bytes)}` : ""}
                          {filterMode !== "all" && itemCount > 0 ? ` · ${filterLabel}` : ""}
                        </p>
                      </div>
                      {/* Checkbox */}
                      <span style={{
                        width:20,height:20,borderRadius:6,flexShrink:0,
                        border: isSelected ? "2px solid #818cf8" : "2px solid rgba(255,255,255,.2)",
                        background: isSelected ? "#818cf8" : "transparent",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        color:"#fff",fontSize:13,fontWeight:800,transition:"all .15s"
                      }}>{isSelected ? "✓" : ""}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding:"12px 20px",borderTop:"1px solid rgba(255,255,255,.08)" }}>
          {/* Generate — builds one file from the selected brands */}
          {selectedBrands.size > 0 && (
            <button onClick={handleGenerateSelected} disabled={!!downloading}
              style={{
                width:"100%",marginBottom:10,
                background:"linear-gradient(135deg,#818cf8,#6366f1)",color:"#fff",border:"none",
                padding:"13px 16px",borderRadius:12,cursor:"pointer",fontSize:14,fontWeight:800,
                opacity: downloading ? 0.6 : 1,transition:"all .2s",
                display:"flex",alignItems:"center",justifyContent:"center",gap:8
              }}>
              {downloading ? "⏳ Generating…" : (
                <>⚡ Generate — {selectedBrands.size} Brand{selectedBrands.size > 1 ? "s" : ""}
                <span style={{ fontSize:11,fontWeight:600,opacity:.85 }}>
                  {selectedBrands.size > 1 ? "· one tab per brand" : "· line sheet"} · {filterLabel}{custView ? " · 🛍️" : ""}
                </span></>
              )}
            </button>
          )}
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between" }}>
            <p style={{ color:"#64748b",fontSize:11 }}>
              {regenerating ? regenProgress : filterMode === "incoming" ? "Overseas exports include shipment dates" : "Exports include product images"}
            </p>
            <button onClick={handleRegenerate} disabled={regenerating}
              style={{
                background: regenerating ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.08)",
                color: regenerating ? "#64748b" : "#e2e8f0",
                border:"1px solid rgba(255,255,255,.1)",padding:"8px 16px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:600
              }}>
              {regenerating ? "⏳ Generating..." : "🔄 Regenerate All"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Product Detail Modal ────────────────
function ProductDetailModal({ item, onClose, onAddToCart, filterMode, prodData, colorMap, allocationData, apoData, openOrdersData, suppressionOverrides, styleOverrides, prepackDefaults, deductionAssignments }) {
  if (!item) return null;
  const fabric = getFabricFromSKU(item.sku, styleOverrides);
  const fit = getFitFromSKU(item.sku, styleOverrides);
  // opened from one delivery: that order's own pack (David, Dec 29 2026)
  const sp = getSizePack(item.sku, item.brand_abbr || item.brand, prepackDefaults, styleOverrides, item._flow_production);
  const orderPack = (order) => {   // the pack of an order that is packed another way than the style, else null
    if (_orderPackIndex(item.sku, order) === undefined) return null;
    const own = getSizePack(item.sku, item.brand_abbr || item.brand, prepackDefaults, styleOverrides, order);
    const usual = getSizePack(item.sku, item.brand_abbr || item.brand, prepackDefaults, styleOverrides);
    return JSON.stringify(own.sizes) === JSON.stringify(usual.sizes) ? null : own;   // set by hand, or one single size
  };
  const totalStock = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
  // Use the pre-computed total_ats from rebuildBrands (already includes incoming - committed - allocated)
  // Falls back to manual recomputation for raw items that haven't been processed
  const ats = typeof item.total_ats === "number" ? item.total_ats : (totalStock + (item.incoming||0) - Math.abs(item.committed||0) - Math.abs(item.allocated||0));
  const [showFullImage, setShowFullImage] = useState(false);
  const [showAllocations, setShowAllocations] = useState(false);
  const isOverseas = filterMode === "incoming";
  const allDates = getEarliestDates(item.sku, prodData, totalStock, suppressionOverrides);
  // with a date window the popup lists only the in-window lots, and its first dates are theirs
  const winSet = item._dateFilteredProds ? new Set(item._dateFilteredProds) : null;
  const allProds = allDates.productions;
  const prods = winSet ? allProds.filter(p => winSet.has(p)) : allProds;
  const dates = winSet
    ? { ex_factory: prods[0] ? prods[0].etd : null, arrival: prods[0] ? prods[0].arrival : null, productions: prods }
    : allDates;
  const colorInfo = getStyleColorInfo(item.sku, item.brand_abbr || item.brand, colorMap, styleOverrides);

  // Manual holds from /allocations — exact SKU match
  const manualHolds = (allocationData || []).filter(a => a.sku === (item.sku || "").toUpperCase());

  // APO allocations from /apo — base style match, grouped by customer
  const baseStyle = (item.sku || "").toUpperCase().split("-")[0];
  const apoRows = (apoData || []).filter(r => (r.style || "").toUpperCase().split("-")[0] === baseStyle);
  const apoByCustomer = {};
  apoRows.forEach(r => {
    const c = r.customer || "—";
    apoByCustomer[c] = (apoByCustomer[c] || 0) + (parseInt(r.qty) || 0);
  });
  const apoTotal = apoRows.reduce((s, r) => s + (parseInt(r.qty) || 0), 0);

  // Open orders from orders API — base style match
  const openOrders = (openOrdersData || []).filter(o => {
    const oBase = (o.style || o.baseStyle || "").toUpperCase().split("-")[0];
    return oBase === baseStyle;
  });
  const openOrdersTotal = openOrders.reduce((s, o) => s + (parseInt(o.openQty) || 0) + (parseInt(o.pickQty) || 0), 0);

  const committed = Math.abs(item.committed || 0);
  const allocated = Math.abs(item.allocated || 0);
  const hasDeductions = committed > 0 || allocated > 0 || apoTotal > 0 || manualHolds.length > 0;

  return (
    <>
    {showFullImage && (
      <FullscreenImage src={resolveImageUrl(item, styleOverrides, "full")} alt={item.sku} onClose={() => setShowFullImage(false)} />
    )}
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16 }} onClick={onClose}>
      <div style={{ background:"rgba(255,255,255,.97)",borderRadius:14,maxWidth:580,width:"100%",maxHeight:"85vh",display:"flex",flexDirection:"column",boxShadow:"0 25px 60px rgba(0,0,0,.3)",position:"relative" }} onClick={e => e.stopPropagation()}>
        
        {/* Sticky header with close button */}
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 20px",borderBottom:"1px solid #e5e7eb",flexShrink:0 }}>
          <div>
            <h2 style={{ fontSize:18,fontWeight:800,color:"#1f2937" }}>{item.sku}</h2>
            <p style={{ fontSize:12,color:"#6b7280",display:"flex",alignItems:"center",gap:6 }}>
              {item.brand_full}
              <span style={{ fontSize:10,fontWeight:700,background:"#f0fdf4",color:"#15803d",padding:"1px 6px",borderRadius:4,border:"1px solid #bbf7d0" }}>
                {(() => { const c = (item.sku||"").substring(0,2).toUpperCase(); const n = CUSTOMER_CODES[c]||c; return (c==="CT" && (item.brand_abbr||item.brand||"").toUpperCase()==="CHAPS" && getItemCategory(item.sku,item.brand_abbr||item.brand)==="accessories") ? "BURLINGTON" : n; })()}
              </span>
            </p>
            {colorInfo && (
              <p style={{ fontSize:12,marginTop:2 }}>
                {colorInfo.hasPrint ? (
                  <><span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.ground}</span> <span style={{ color:"#6b7280" }}>/ {colorInfo.print}</span></>
                ) : (
                  <span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.display}</span>
                )}
              </p>
            )}
          </div>
          <button onClick={onClose} style={{ fontSize:24,background:"#f3f4f6",border:"none",color:"#6b7280",cursor:"pointer",lineHeight:1,width:36,height:36,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,flexShrink:0 }}>✕</button>
        </div>

        {/* Scrollable content */}
        <div style={{ overflowY:"auto",padding:"16px 20px" }}>
          
          {/* Image + Key Stats Row */}
          <div style={{ display:"flex",gap:16,marginBottom:16 }}>
            <div style={{ position:"relative",flexShrink:0,cursor:"zoom-in" }} onClick={() => setShowFullImage(true)}>
              <ImageWithFallback src={resolveImageUrl(item, styleOverrides, "grid")} alt={item.sku} style={{ width:140,height:180,borderRadius:10,objectFit:"cover",border:"2px solid #e5e7eb" }} />
              <div style={{ position:"absolute",bottom:6,right:6,background:"rgba(0,0,0,.5)",color:"#fff",borderRadius:6,padding:"3px 6px",fontSize:10,fontWeight:600,backdropFilter:"blur(4px)" }}>🔍 Tap</div>
            </div>
            <div style={{ flex:1,display:"flex",flexDirection:"column",gap:8 }}>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
                <div style={{ background: ats < 0 ? "linear-gradient(135deg,#ef4444,#dc2626)" : "linear-gradient(135deg,#10b981,#059669)",color:"#fff",padding:10,borderRadius:10 }}>
                  <p style={{ fontSize:10,opacity:.85 }}>ATS</p>
                  <p style={{ fontSize:22,fontWeight:800 }}>{ats.toLocaleString()}</p>
                </div>
                <div style={{ background:"linear-gradient(135deg,#3b82f6,#4f46e5)",color:"#fff",padding:10,borderRadius:10 }}>
                  <p style={{ fontSize:10,opacity:.85 }}>WH Stock</p>
                  <p style={{ fontSize:22,fontWeight:800 }}>{totalStock.toLocaleString()}</p>
                </div>
              </div>
              {(item.incoming || 0) > 0 && (
                <div style={{ background:"linear-gradient(135deg,#f59e0b,#d97706)",color:"#fff",padding:10,borderRadius:10 }}>
                  <p style={{ fontSize:10,opacity:.85 }}>🚢 Incoming (Overseas)</p>
                  <p style={{ fontSize:22,fontWeight:800 }}>{(item.incoming||0).toLocaleString()}</p>
                </div>
              )}
              {(committed > 0 || allocated > 0) && (
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
                  <div style={{ background:"#fef2f2",padding:8,borderRadius:8,border:"1px solid #fecaca" }}>
                    <p style={{ fontSize:10,color:"#991b1b",fontWeight:600 }}>Committed</p>
                    <p style={{ fontSize:16,fontWeight:800,color:"#dc2626" }}>{committed.toLocaleString()}</p>
                  </div>
                  <div style={{ background:"#fff7ed",padding:8,borderRadius:8,border:"1px solid #fed7aa" }}>
                    <p style={{ fontSize:10,color:"#9a3412",fontWeight:600 }}>Allocated</p>
                    <p style={{ fontSize:16,fontWeight:800,color:"#ea580c" }}>{allocated.toLocaleString()}</p>
                  </div>
                </div>
              )}
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
                <div style={{ background:"#f9fafb",padding:8,borderRadius:8 }}>
                  <p style={{ fontSize:10,color:"#6b7280",fontWeight:600 }}>Fit</p>
                  <p style={{ fontSize:13,fontWeight:700,color:"#7c3aed" }}>{fit}</p>
                </div>
                <div style={{ background:"#f9fafb",padding:8,borderRadius:8 }}>
                  <p style={{ fontSize:10,color:"#6b7280",fontWeight:600 }}>Fabric</p>
                  <p style={{ fontSize:13,fontWeight:700 }}>{fabric.code}: {fabric.description.length > 18 ? fabric.description.substring(0,16)+"…" : fabric.description}</p>
                </div>
              </div>
              {ats > 0 && (
                <button onClick={() => onAddToCart(item)} style={{ background:"linear-gradient(135deg,#667eea,#764ba2)",color:"#fff",border:"none",padding:"9px 0",borderRadius:10,fontSize:13,fontWeight:700,cursor:"pointer",width:"100%" }}>
                  🛒 Add to Cart
                </button>
              )}
            </div>
          </div>

          {/* Warehouse */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6,marginBottom:12 }}>
            {[["JTW",item.jtw,"#dbeafe","#1d4ed8"],["TR",item.tr,"#f3e8ff","#7c3aed"],["DCW",item.dcw,"#ffedd5","#c2410c"],["QA",item.qa||0,"#ccfbf1","#0f766e"],["NJ",item.nj||0,"#ffe4e6","#e11d48"],["ABFI",item.abfi||0,"#e2e8f0","#475569"]].map(([label,val,bg,color]) => (
              <div key={label} style={{ background:bg,padding:8,borderRadius:8,textAlign:"center" }}>
                <p style={{ fontSize:10,color,fontWeight:600 }}>{label}</p>
                <p style={{ fontSize:18,fontWeight:800 }}>{val}</p>
              </div>
            ))}
          </div>

          {/* Committed & Incoming row */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:12 }}>
            <div onClick={() => setShowAllocations(!showAllocations)}
              style={{ background:"#fefce8",padding:8,borderRadius:8,cursor:"pointer",border:showAllocations ? "2px solid #f59e0b" : "2px solid transparent",transition:"border .15s" }}>
              <p style={{ fontSize:10,color:"#a16207",fontWeight:600 }}>
                Deductions & Production <span style={{ fontSize:9,color:"#d97706" }}>{showAllocations ? "▲" : "▼"} details</span>
              </p>
              <p style={{ fontSize:16,fontWeight:800 }}>{(committed + allocated).toLocaleString()}</p>
              {committed > 0 && allocated > 0 && (
                <p style={{ fontSize:9,color:"#92400e",marginTop:2 }}>
                  Committed: {committed.toLocaleString()} · Allocated: {allocated.toLocaleString()}
                </p>
              )}
            </div>
            <div style={{ background:"#ecfeff",padding:8,borderRadius:8 }}>
              <p style={{ fontSize:10,color:"#0e7490",fontWeight:600 }}>Incoming</p>
              <p style={{ fontSize:16,fontWeight:800 }}>{(item.incoming||0).toLocaleString()}</p>
            </div>
          </div>

          {/* ── DEDUCTIONS BREAKDOWN ── expanded view matching main catalog */}
          {showAllocations && (
            <div style={{ marginBottom:12,border:"1px solid #fde68a",borderRadius:10,overflow:"hidden" }}>
              {/* Header */}
              <div style={{ background:"#92400e",color:"#fff",padding:"8px 12px",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                <span style={{ fontWeight:700,fontSize:12 }}>📋 Deductions Breakdown</span>
                <span style={{ fontSize:11,opacity:.8 }}>Total: {(committed + allocated).toLocaleString()} units</span>
              </div>

              {/* ── COMMITTED: A2000 open orders breakdown ── */}
              <div style={{ background:"#fffbeb",padding:"5px 10px",fontSize:10,fontWeight:700,color:"#92400e",borderBottom:"1px solid #fde68a",display:"flex",justifyContent:"space-between" }}>
                <span>📋 Committed — A2000 Open Orders</span>
                <span style={{ fontFamily:"monospace" }}>{committed.toLocaleString()}</span>
              </div>
              {openOrders.length > 0 ? (
                <>
                  <div style={{ background:"#fefce8",padding:"3px 10px 2px",display:"grid",gridTemplateColumns:"1fr auto auto",fontSize:10,fontWeight:600,color:"#a16207",gap:0 }}>
                    <span>Customer</span><span style={{ textAlign:"right" }}>Order #</span><span style={{ textAlign:"right",paddingLeft:12 }}>Qty</span>
                  </div>
                  {openOrders.map((o, i) => {
                    const rawCust = (o.customer || "").toUpperCase().trim();
                    const custCode = rawCust.length <= 4 ? rawCust : rawCust.substring(0, 2);
                    const custFull = CUSTOMER_CODES[custCode] || o.customerFull || custCode || "—";
                    const rawQty = parseInt(o.openQty) || 0;
                    const pickQty = parseInt(o.pickQty) || 0;
                    const qty = rawQty + pickQty;
                    const isOnPick = pickQty > 0;
                    return (
                      <div key={i} style={{ display:"grid",gridTemplateColumns:"1fr auto auto",padding:"5px 10px",fontSize:11,borderTop:"1px solid #fef3c7",background:i%2===0?"#fff":"#fffbeb",gap:0,alignItems:"center" }}>
                        <span style={{ fontWeight:600,color:"#1f2937",display:"flex",alignItems:"center",gap:4,flexWrap:"wrap" }}>
                          {custFull}
                          {isOnPick && <span style={{ display:"inline-block",background:"#f3e8ff",color:"#7c3aed",fontSize:8,fontWeight:800,padding:"2px 5px",borderRadius:4,border:"1px solid #ddd6fe",whiteSpace:"nowrap" }}>{"\uD83C\uDFAB"} ON PICK</span>}
                        </span>
                        <span style={{ textAlign:"right",color:"#6b7280",fontFamily:"monospace",fontSize:10 }}>{o.orderNo || o.ctrlNo || "—"}</span>
                        <span style={{ textAlign:"right",fontWeight:700,fontFamily:"monospace",paddingLeft:12,color:isOnPick?"#7c3aed":"inherit" }}>{qty.toLocaleString()}</span>
                      </div>
                    );
                  })}
                  <div style={{ display:"grid",gridTemplateColumns:"1fr auto",padding:"5px 10px",fontSize:11,borderTop:"2px solid #fde68a",background:"#fefce8",fontWeight:700 }}>
                    <span>A2000 Total</span>
                    <span style={{ textAlign:"right",fontFamily:"monospace" }}>{openOrdersTotal.toLocaleString()}</span>
                  </div>
                </>
              ) : (
                <div style={{ padding:"7px 12px",fontSize:11,color:"#92400e",background:"#fffbeb",borderBottom:"1px solid #fde68a",fontStyle:"italic",opacity:.7 }}>
                  {openOrdersData.length === 0 ? "Loading open orders…" : "No open orders found for this style"}
                </div>
              )}

              {/* ── ALLOCATED: APO virtual warehouse ── */}
              <div style={{ background:"#f5f3ff",padding:"5px 10px",fontSize:10,fontWeight:700,color:"#6d28d9",borderTop:"2px solid #fde68a",borderBottom:"1px solid #ede9fe",display:"flex",justifyContent:"space-between" }}>
                <span>🏭 Allocated — Virtual Warehouse (APO)</span>
                <span style={{ fontFamily:"monospace" }}>{allocated.toLocaleString()}</span>
              </div>
              {apoRows.length > 0 ? (
                <>
                  <div style={{ background:"#f5f3ff",padding:"3px 10px 2px",display:"grid",gridTemplateColumns:"1fr auto",fontSize:10,fontWeight:600,color:"#6d28d9",gap:0 }}>
                    <span>Customer</span><span style={{ textAlign:"right" }}>Qty</span>
                  </div>
                  {Object.entries(apoByCustomer).map(([cust, qty], i) => (
                    <div key={i} style={{ display:"grid",gridTemplateColumns:"1fr auto",padding:"5px 10px",fontSize:11,borderTop:"1px solid #ede9fe",background:i%2===0?"#fff":"#f5f3ff",gap:0 }}>
                      <span style={{ fontWeight:600,color:"#1f2937" }}>{CUSTOMER_CODES[cust] || cust}</span>
                      <span style={{ textAlign:"right",fontWeight:700,fontFamily:"monospace",color:"#7c3aed" }}>-{qty.toLocaleString()}</span>
                    </div>
                  ))}
                  {apoRows.length > 1 && (
                    <div style={{ display:"grid",gridTemplateColumns:"1fr auto",padding:"5px 10px",fontSize:11,borderTop:"2px solid #ede9fe",background:"#f5f3ff",fontWeight:700 }}>
                      <span style={{ color:"#6d28d9" }}>VW Total</span>
                      <span style={{ textAlign:"right",fontFamily:"monospace",color:"#6d28d9" }}>-{apoTotal.toLocaleString()}</span>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ padding:"7px 12px",fontSize:11,color:"#6d28d9",background:"#f5f3ff",borderBottom:"1px solid #ede9fe",fontStyle:"italic",opacity:.7 }}>
                  {apoData.length === 0 ? "Loading APO data…" : "No virtual warehouse allocations for this style"}
                </div>
              )}

              {/* Manual holds */}
              {manualHolds.length > 0 && (
                <>
                  <div style={{ background:"#fff7ed",padding:"5px 10px",fontSize:10,fontWeight:700,color:"#92400e",borderTop:"2px solid #fde68a",borderBottom:"1px solid #fed7aa" }}>
                    🔒 Manual Holds
                  </div>
                  {manualHolds.map((a, i) => (
                    <div key={i} style={{ display:"grid",gridTemplateColumns:"1fr auto auto",padding:"5px 10px",fontSize:11,borderTop:"1px solid #fed7aa",background:i%2===0?"#fff":"#fff7ed",gap:0 }}>
                      <span style={{ fontWeight:600,color:"#1f2937" }}>{a.customer || a.customer_code || "—"}</span>
                      <span style={{ textAlign:"right",color:"#6b7280",fontFamily:"monospace",fontSize:10 }}>{a.po || a.po_number || "—"}</span>
                      <span style={{ textAlign:"right",fontWeight:700,fontFamily:"monospace",paddingLeft:12 }}>{(a.qty||0).toLocaleString()}</span>
                    </div>
                  ))}
                </>
              )}

              {/* Production Orders waterfall — shows per-PO deduction same as main catalog */}
              {prods.length > 0 && (() => {
                // Mirror main catalog waterfall logic: deduct from productions FIFO
                const totalDed = Math.abs(item.committed||0)+Math.abs(item.allocated||0);
                const wh = (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0);
                const incoming = item.incoming||0;
                let overseasDed = 0;
                if (totalDed > 0) {
                  const _pAssign = (deductionAssignments || {})[item.sku] || null;
                  if (_pAssign === 'overseas') {
                    overseasDed = totalDed;
                  } else if (_pAssign === 'warehouse') {
                    overseasDed = 0;
                  } else {
                    // FIFO default: warehouse absorbs first, remainder to overseas
                    const whAbsorbed = Math.min(totalDed, wh);
                    overseasDed = Math.max(0, totalDed - whAbsorbed);
                  }
                }
                let remaining = overseasDed;
                const prodRows = [...allProds].sort((a,b)=>(a.arrival||new Date("2099"))-(b.arrival||new Date("2099"))).map(p => {
                  const ded = Math.min(remaining, p.units||0);
                  const flowAts = (p.units||0) - ded;
                  remaining -= ded;
                  return { ...p, _lot: p, deducted: ded, flowAts };
                }).filter(r => !winSet || winSet.has(r._lot));   // every lot takes its deduction; the window's are listed
                const totalProduced = prodRows.reduce((s,p)=>s+(p.units||0),0);
                return (
                  <>
                    <div style={{ background:"#166534",color:"#fff",padding:"5px 10px",fontSize:10,fontWeight:700,borderTop:"1px solid #fde68a",display:"flex",justifyContent:"space-between" }}>
                      <span>🏭 Production Orders ({prods.length} PO{prods.length>1?"s":""}) · {totalProduced.toLocaleString()} total units</span>
                      {overseasDed > 0 && <span style={{ opacity:.8 }}>Overseas deduction: {overseasDed.toLocaleString()}</span>}
                    </div>
                    {/* Table header */}
                    <div style={{ display:"grid",gridTemplateColumns:"1.6fr 1.8fr auto auto auto",padding:"4px 10px",background:"#f0fdf4",fontSize:9,fontWeight:700,color:"#166534",gap:4,borderBottom:"1px solid #dcfce7" }}>
                      <span>Prod #</span><span>PO Name</span><span style={{ textAlign:"right" }}>Units</span><span style={{ textAlign:"right" }}>Ded</span><span style={{ textAlign:"right" }}>ATS</span>
                    </div>
                    {prodRows.map((p, i) => (
                      <div key={i} style={{ background:i%2===0?"#fff":"#f9fafb",borderBottom:"1px solid #dcfce7" }}>
                        <div style={{ display:"grid",gridTemplateColumns:"1.6fr 1.8fr auto auto auto",padding:"5px 10px",fontSize:10,gap:4,alignItems:"center" }}>
                          <span style={{ fontFamily:"monospace",fontWeight:700,color:"#1f2937",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{p.production||"—"}</span>
                          <span style={{ color:"#374151",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }} title={p.poName}>{p.poName||"—"}</span>
                          <span style={{ textAlign:"right",fontFamily:"monospace",fontWeight:700 }}>{(p.units||0).toLocaleString()}</span>
                          <span style={{ textAlign:"right",fontFamily:"monospace",color:p.deducted>0?"#dc2626":"#9ca3af" }}>{p.deducted>0?`-${p.deducted.toLocaleString()}`:"—"}</span>
                          <span style={{ textAlign:"right",fontFamily:"monospace",fontWeight:800,color:"#166534" }}>{p.flowAts.toLocaleString()}</span>
                        </div>
                        {/* Dates sub-row — FOB-flagged rows show 'FOB' in place of dates */}
                        <div style={{ display:"flex",gap:8,padding:"2px 10px 5px",fontSize:9,color:"#6b7280",alignItems:"center" }}>
                          {p.fob_flag ? (
                            <>
                              <span title={`David's ledger ETD: ${p.fob_note || "be ready"}`}>📦 Ex-Fac: <strong style={{ color:"#1d4ed8",background:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong></span>
                              <span title={`David's ledger ETD: ${p.fob_note || "be ready"}`}>🚢 Arrival: <strong style={{ color:"#1d4ed8",background:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong></span>
                            </>
                          ) : (
                            <>
                              <span>📦 Ex-Fac: <strong style={{ color:"#92400e" }}>{formatDateShort(p.etd)}</strong></span>
                              <span>🚢 Arrival: <strong style={{ color:"#166534" }}>{formatDateShort(p.arrival)}</strong></span>
                            </>
                          )}
                        </div>
                        {(() => { const own = orderPack(p.production); return own && (
                          <div style={{ padding:"0 10px 6px",fontSize:10,lineHeight:1.4,color:"#6d28d9" }}>This order is packed {own.sizes.map(x => `${x[0]} ${x[1]}`).join(" · ")} ({own.master_qty} per carton)</div>
                        ); })()}
                      </div>
                    ))}
                  </>
                );
              })()}
            </div>
          )}

          {/* Shipment Dates (always show if available, highlighted in overseas mode) */}
          {!showAllocations && (dates.ex_factory || dates.arrival) && (
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:12 }}>
              <div style={{ background: isOverseas ? "#fffbeb" : "#f9fafb",padding:8,borderRadius:8,textAlign:"center",border: isOverseas ? "1px solid #fcd34d" : "none" }}>
                <p style={{ fontSize:10,color:"#92400e",fontWeight:600 }}>🚢 Ex-Factory</p>
                <p style={{ fontSize:14,fontWeight:800,color:"#78350f" }}>{formatDateShort(dates.ex_factory)}</p>
              </div>
              <div style={{ background: isOverseas ? "#ecfeff" : "#f9fafb",padding:8,borderRadius:8,textAlign:"center",border: isOverseas ? "1px solid #a5f3fc" : "none" }}>
                <p style={{ fontSize:10,color:"#0e7490",fontWeight:600 }}>📅 Est. Arrival</p>
                <p style={{ fontSize:14,fontWeight:800,color:"#164e63" }}>{formatDateShort(dates.arrival)}</p>
              </div>
            </div>
          )}

          {/* Size Pack */}
          <div style={{ display:"flex",gap:12,marginBottom:10 }}>
            <div style={{ background:"#faf5ff",padding:8,borderRadius:8,flex:1 }}>
              <p style={{ fontSize:10,color:"#6b7280" }}>Master</p>
              <p style={{ fontSize:16,fontWeight:800,color:"#7c3aed" }}>{sp.master_qty} pcs</p>
            </div>
            <div style={{ background:"#eff6ff",padding:8,borderRadius:8,flex:1 }}>
              <p style={{ fontSize:10,color:"#6b7280" }}>Inner</p>
              <p style={{ fontSize:16,fontWeight:800,color:"#3b82f6" }}>{sp.inner_qty} pcs</p>
            </div>
          </div>
          <div style={{ background:"#e5e7eb",borderRadius:8,overflow:"hidden" }}>
            <div style={{ background:"#667eea",color:"#fff",padding:6,textAlign:"center",fontWeight:700,fontSize:11 }}>Size Breakdown</div>
            {sp.sizes.map(([size, qty], i) => (
              <div key={i} style={{ display:"grid",gridTemplateColumns:"2fr 1fr",gap:1 }}>
                <div style={{ background:"#fff",padding:5,textAlign:"center",fontWeight:600,fontSize:12 }}>{size}</div>
                <div style={{ background:"#fff",padding:5,textAlign:"center",color:"#7c3aed",fontWeight:700,fontSize:12 }}>{qty} pcs</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

// ─── Cart Modal ──────────────────────────
function CartModal({ cart, onClose, onRemove, onClear, onUpdateQty, styleOverrides }) {
  const totalItems = cart.length;
  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20 }} onClick={onClose}>
      <div style={{ background:"rgba(255,255,255,.97)",borderRadius:16,maxWidth:700,width:"100%",maxHeight:"90vh",overflowY:"auto",padding:28,boxShadow:"0 25px 60px rgba(0,0,0,.3)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
          <h2 style={{ fontSize:22,fontWeight:800 }}>🛒 Cart</h2>
          <button onClick={onClose} style={{ fontSize:28,background:"none",border:"none",color:"#9ca3af",cursor:"pointer" }}>×</button>
        </div>
        {cart.length === 0 ? (
          <div style={{ textAlign:"center",padding:40,color:"#9ca3af" }}>
            <p style={{ fontSize:48,marginBottom:12 }}>🛒</p>
            <p style={{ fontSize:16 }}>Cart is empty</p>
          </div>
        ) : (
          <>
            {cart.map((c, i) => (
              <div key={i} style={{ display:"flex",alignItems:"center",gap:14,padding:14,border:"1px solid #e5e7eb",borderRadius:12,marginBottom:10 }}>
                <ImageWithFallback src={resolveImageUrl(c, styleOverrides)} alt={c.sku} style={{ width:56,height:56,borderRadius:8,objectFit:"cover" }} />
                <div style={{ flex:1 }}>
                  <p style={{ fontWeight:700,fontSize:14 }}>{c.sku}</p>
                  <p style={{ fontSize:12,color:"#6b7280" }}>{c.brand_full}</p>
                </div>
                <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                  <button onClick={() => onUpdateQty(i, Math.max(1, c.qty-1))} style={{ width:28,height:28,border:"1px solid #d1d5db",borderRadius:6,background:"#fff",cursor:"pointer",fontWeight:700 }}>−</button>
                  <span style={{ width:36,textAlign:"center",fontWeight:700,fontSize:15 }}>{c.qty}</span>
                  <button onClick={() => onUpdateQty(i, c.qty+1)} style={{ width:28,height:28,border:"1px solid #d1d5db",borderRadius:6,background:"#fff",cursor:"pointer",fontWeight:700 }}>+</button>
                </div>
                <button onClick={() => onRemove(i)} style={{ color:"#ef4444",background:"none",border:"none",cursor:"pointer",fontSize:18 }}>×</button>
              </div>
            ))}
            <div style={{ borderTop:"2px solid #e5e7eb",paddingTop:16,marginTop:16 }}>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:16,fontWeight:700,marginBottom:6 }}>
                <span>Total Items:</span><span>{totalItems}</span>
              </div>
              <div style={{ display:"flex",justifyContent:"space-between",fontSize:16,fontWeight:700 }}>
                <span>Total Quantity:</span><span>{totalQty}</span>
              </div>
            </div>
            <div style={{ display:"flex",gap:10,marginTop:20 }}>
              <button onClick={onClear} style={{ background:"#ef4444",color:"#fff",border:"none",padding:"12px 20px",borderRadius:10,fontWeight:700,cursor:"pointer",fontSize:14 }}>
                🗑️ Clear Cart
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Universal Search Dropdown ───────────
function UniversalSearch({ items, onSelect, placeholder, styleOverrides }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const results = useMemo(() => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();
    return items.filter(i => i.sku?.toLowerCase().includes(q) || i.brand_full?.toLowerCase().includes(q)).slice(0, 15);
  }, [query, items]);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} style={{ position:"relative",maxWidth:600,margin:"0 auto 24px" }}>
      <input value={query} onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder || "🔍 Search any SKU across all brands..."}
        style={{ width:"100%",padding:"14px 20px",border:"2px solid #d1d5db",borderRadius:14,fontSize:15,outline:"none",background:"#fff",transition:"border-color .2s" }}
        onFocus={e => e.target.style.borderColor = "#667eea"}
        onBlur={e => { e.target.style.borderColor = "#d1d5db"; }}
      />
      {open && results.length > 0 && (
        <div style={{ position:"absolute",top:"100%",left:0,right:0,background:"#fff",border:"2px solid #e5e7eb",borderTop:"none",borderRadius:"0 0 14px 14px",maxHeight:380,overflowY:"auto",zIndex:100,boxShadow:"0 10px 25px rgba(0,0,0,.12)" }}>
          {results.map((item, i) => (
            <div key={i} onClick={() => { onSelect(item); setOpen(false); setQuery(""); }}
              style={{ display:"flex",alignItems:"center",padding:"10px 16px",cursor:"pointer",borderBottom:"1px solid #f3f4f6",transition:"background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <ImageWithFallback src={resolveImageUrl(item, styleOverrides)} alt={item.sku} style={{ width:48,height:48,objectFit:"cover",borderRadius:8,marginRight:14 }} />
              <div style={{ flex:1 }}>
                <p style={{ fontWeight:700,fontSize:13,color:"#1f2937" }}>{item.sku}</p>
                <p style={{ fontSize:11,color:"#6b7280" }}>{item.brand_full}</p>
              </div>
              <span style={{ fontSize:12,fontWeight:700,color: (item.total_ats||0) > 0 ? "#16a34a" : "#dc2626" }}>
                {(item.total_ats||0).toLocaleString()} ATS
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// PO SEARCH (David, Sep 29 2026)
// ═══════════════════════════════════════════
// The desktop brand page's "Search by PO (Customer or Production)", view only (no
// presentation set). Customer POs are the A2000 open orders (label = PO, else order #),
// grouped as on the desktop. Production POs are the Style Ledger's column A ref and
// column B PO name; one ref can carry several PO names (DP26021 = five TK Maxx POs), so
// each (ref, name) pair is also its own result, as on the desktop (performPoSearch).
function _poNorm(s) { return String(s == null ? "" : s).toUpperCase().replace(/[^A-Z0-9]/g, ""); }
function _orderUnits(o) { return (parseInt(o.openQty) || 0) + (parseInt(o.pickQty) || 0); }
function _poDate(v) { if (!v) return null; const d = v instanceof Date ? v : new Date(v); return isNaN(d) ? null : d; }
// A pasted list splits on newline, comma, semicolon, pipe, tab or 2+ spaces. One space is
// NOT a separator, because "50 667206" is one PO.
function splitPoTokens(raw) {
  return String(raw || "").split(/[\n,;|\t]+|\s{2,}/).map(t => t.trim()).filter(Boolean);
}

function buildPoIndex(openOrdersData, productionData) {
  const byId = new Map(), cust = [], prod = [];
  const custByNorm = new Map(), prodByRefNorm = new Map(), prodByNameNorm = new Map();
  (openOrdersData || []).forEach(o => {
    const qty = _orderUnits(o);
    if (qty <= 0) return;
    const label = String(o.po || "").trim() || String(o.orderNo || o.ctrlNo || "").trim();
    if (!label) return;
    const id = "c|" + label.toUpperCase();
    let e = byId.get(id);
    if (!e) {
      e = { id, kind: "cust", label, customer: o.customerFull || o.shipToName || o.customer || "—",
            fob: false, bulk: false, units: 0, styles: new Set(), startMin: null, cancelMax: null, rows: [] };
      byId.set(id, e); cust.push(e);
      const n = _poNorm(label);
      if (n && !custByNorm.has(n)) custByNorm.set(n, e);
    }
    e.units += qty;
    e.rows.push(o);
    const sk = String(o.style || o.baseStyle || "").trim().toUpperCase();
    if (sk) e.styles.add(sk);
    const sd = _poDate(o.startDate), cd = _poDate(o.cancelDate);
    if (sd && (!e.startMin || sd < e.startMin)) e.startMin = sd;
    if (cd && (!e.cancelMax || cd > e.cancelMax)) e.cancelMax = cd;
    if (o.isPipeline) e.bulk = true;
    if (_isFobCustomer(o.customer)) e.fob = true;
  });

  const namesByRef = new Map();
  (productionData || []).forEach(p => {
    if (!p.production || !p.poName) return;
    if (!namesByRef.has(p.production)) namesByRef.set(p.production, new Set());
    namesByRef.get(p.production).add(p.poName);
  });
  const addProd = (id, fields, p) => {
    let e = byId.get(id);
    if (!e) { e = { id, kind: "prod", ...fields, units: 0, styles: new Set(), etd: null, rows: [] }; byId.set(id, e); prod.push(e); }
    e.units += p.units || 0;
    e.rows.push(p);
    if (p.style) e.styles.add(p.style);
    if (!e.poName && p.poName) e.poName = p.poName;
    if (p.etd && (!e.etd || p.etd < e.etd)) e.etd = p.etd;
    return e;
  };
  (productionData || []).forEach(p => {
    const key = p.production || p.poName;
    if (!key) return;
    const nNames = p.production ? (namesByRef.get(p.production) || new Set()).size : 0;
    const whole = addProd("p|" + key, { ref: p.production || "", poName: p.poName || "", multiPo: false, poNameCount: nNames > 1 ? nNames : 0 }, p);
    const sub = p.production && p.poName && nNames > 1
      ? addProd("s|" + p.production + "||" + p.poName, { ref: p.production, poName: p.poName, multiPo: true }, p)
      : null;
    // exact matches for a typed or pasted PO: the ref first, then a ledger PO name
    const nr = _poNorm(p.production);
    if (nr && !prodByRefNorm.has(nr)) prodByRefNorm.set(nr, whole);
    const nn = _poNorm(p.poName);
    if (nn && !prodByNameNorm.has(nn)) prodByNameNorm.set(nn, sub || whole);
  });
  return { byId, cust, prod, custByNorm, prodByRefNorm, prodByNameNorm };
}

// Dropdown results: up to 8 customer POs (latest start first), then up to 10 productions
// (latest ex-factory first). Same matching as the desktop.
function searchPoIndex(index, query) {
  const q = String(query || "").trim().toLowerCase();
  if (q.length < 2) return [];
  const qn = _poNorm(q);
  const hitC = e => e.label.toLowerCase().includes(q) || e.customer.toLowerCase().includes(q)
    || (qn.length >= 3 && _poNorm(e.label).includes(qn));
  const hitP = e => e.ref.toLowerCase().includes(q) || e.poName.toLowerCase().includes(q)
    || (qn.length >= 3 && (_poNorm(e.ref).includes(qn) || _poNorm(e.poName).includes(qn)));
  const t = d => (d ? d.getTime() : 0);
  return [
    ...index.cust.filter(hitC).sort((a, b) => t(b.startMin) - t(a.startMin)).slice(0, 8),
    ...index.prod.filter(hitP).sort((a, b) => t(b.etd) - t(a.etd)).slice(0, 10),
  ];
}

// Exact match per token: a customer PO first, then a production ref, then a ledger PO name
// (the desktop's _poSetAddTokens order).
function resolvePoTokens(index, tokens) {
  const ids = [], missing = [];
  tokens.forEach(tok => {
    const n = _poNorm(tok);
    if (!n) return;
    const e = index.custByNorm.get(n) || index.prodByRefNorm.get(n) || index.prodByNameNorm.get(n);
    if (!e) missing.push(tok);
    else if (!ids.includes(e.id)) ids.push(e.id);
  });
  return { ids, missing };
}

// One tile per style on the PO (a production can ship a style in several lots).
function poStyleRows(e) {
  const byStyle = new Map();
  e.rows.forEach(r => {
    if (e.kind === "cust") {
      const sk = String(r.style || r.baseStyle || "").trim().toUpperCase();
      if (!sk) return;
      if (!byStyle.has(sk)) byStyle.set(sk, { style: sk, brand: "", units: 0, start: null, cancel: null });
      const s = byStyle.get(sk);
      s.units += _orderUnits(r);
      const sd = _poDate(r.startDate), cd = _poDate(r.cancelDate);
      if (sd && (!s.start || sd < s.start)) s.start = sd;
      if (cd && (!s.cancel || cd > s.cancel)) s.cancel = cd;
    } else {
      if (!r.style) return;
      if (!byStyle.has(r.style)) byStyle.set(r.style, { style: r.style, brand: r.brand || "", units: 0, etd: null, arrival: null, lots: 0, fob: false });
      const s = byStyle.get(r.style);
      s.units += r.units || 0;
      s.lots += 1;
      if (r.fob_flag) s.fob = true;
      if (r.etd && (!s.etd || r.etd < s.etd)) s.etd = r.etd;
      if (r.arrival && (!s.arrival || r.arrival < s.arrival)) s.arrival = r.arrival;
    }
  });
  return [...byStyle.values()].sort((a, b) => a.style.localeCompare(b.style));
}

function _poTitle(e) { return e.kind === "cust" ? e.label : (e.ref || e.poName || "(no ref)"); }
function _poSub(e) {
  if (e.kind === "cust") return e.customer;
  if (e.multiPo) return `PO name ${e.poName}`;
  if (e.poNameCount > 1) return `${e.poNameCount} PO names on this production (whole run)`;
  return e.ref ? e.poName : "";
}
function _poDateRange(dates) {
  const ts = dates.filter(Boolean).map(d => d.getTime());
  if (!ts.length) return "—";
  const a = Math.min(...ts), b = Math.max(...ts);
  return a === b ? formatDateShort(a) : `${formatDateShort(a)} to ${formatDateShort(b)}`;
}

const _PO_CHIPS = {
  cust: { text: "CUSTOMER PO", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
  prod: { text: "PRODUCTION", bg: "#f0f9ff", color: "#0369a1", border: "#bae6fd" },
  name: { text: "PO NAME", bg: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" },
  bulk: { text: "BULK", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  fob:  { text: "🚢 FOB", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
};
function PoChip({ k }) {
  const c = _PO_CHIPS[k];
  return <span style={{ fontSize:9,fontWeight:800,padding:"2px 6px",borderRadius:5,background:c.bg,color:c.color,border:`1px solid ${c.border}`,whiteSpace:"nowrap",letterSpacing:".02em" }}>{c.text}</span>;
}
function PoChips({ e }) {
  return (
    <>
      <PoChip k={e.kind === "cust" ? "cust" : e.multiPo ? "name" : "prod"} />
      {e.bulk && <PoChip k="bulk" />}
      {e.fob && <PoChip k="fob" />}
    </>
  );
}

// The search box. mode "open" (brand page) opens the PO screen; mode "add" (on the PO
// screen) adds to it. Tap a result, or paste several POs and tap "Show all".
function PoSearch({ index, onOpen, ordersStatus, onRetryOrders, mode = "open" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const ref = useRef(null);
  const tokens = useMemo(() => splitPoTokens(query), [query]);
  const multi = tokens.length > 1;
  const results = useMemo(() => (multi ? [] : searchPoIndex(index, query)), [index, query, multi]);
  const resolved = useMemo(() => (multi ? resolvePoTokens(index, tokens) : null), [index, tokens, multi]);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  // a "no match" note is stale once the POs change (customer orders arrived)
  useEffect(() => { setNote(""); }, [index]);

  const finish = (ids, missing) => { onOpen(ids, missing || []); setQuery(""); setNote(""); setOpen(false); };
  const ordersNote = ordersStatus === "loading" ? " Customer orders are still loading."
    : ordersStatus === "failed" ? " Customer orders did not load." : "";
  const submit = () => {
    if (!tokens.length) return;
    const r = resolvePoTokens(index, tokens);
    if (r.ids.length) { finish(r.ids, r.missing); return; }
    if (!multi && results.length === 1) { finish([results[0].id]); return; }
    setNote(multi ? `None of these match a PO exactly.${ordersNote}`
      : results.length ? "No exact match. Tap one of the results." : `No PO matches "${tokens[0]}".${ordersNote}`);
    setOpen(true);
  };
  // A column pasted from Excel arrives with line breaks, which a one-line box would drop
  // (gluing the POs together), so they become commas.
  const onPaste = e => {
    const t = e.clipboardData && e.clipboardData.getData("text");
    if (!t || !/[\r\n\t]/.test(t.trim())) return;
    e.preventDefault();
    const joined = t.split(/[\r\n\t]+/).map(x => x.trim()).filter(Boolean).join(", ");
    const el = e.target;
    const a = el.selectionStart == null ? query.length : el.selectionStart;
    const b = el.selectionEnd == null ? query.length : el.selectionEnd;
    setQuery(query.slice(0, a) + joined + query.slice(b));
    setNote(""); setOpen(true);
  };
  const adding = mode === "add";
  const showList = open && (query.trim().length >= 2 || multi || note || !query.trim());

  return (
    <div ref={ref} style={{ position:"relative",maxWidth:600,margin: adding ? "0 0 16px" : "0 auto 24px" }}>
      <input value={query} type="text" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
        onChange={e => { setQuery(e.target.value); setNote(""); setOpen(true); }}
        onFocus={e => { setOpen(true); e.target.style.borderColor = "#667eea"; }}
        onBlur={e => { e.target.style.borderColor = "#d1d5db"; }}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        onPaste={onPaste}
        placeholder={adding ? "＋ Add another PO..." : "📦 Search a customer PO or production PO..."}
        style={{ width:"100%",padding:"14px 20px",border:"2px solid #d1d5db",borderRadius:14,fontSize:15,outline:"none",background:"#fff",transition:"border-color .2s" }}
      />
      {showList && (
        <div style={{ position:"absolute",top:"100%",left:0,right:0,background:"#fff",border:"2px solid #e5e7eb",borderTop:"none",borderRadius:"0 0 14px 14px",maxHeight:420,overflowY:"auto",zIndex:100,boxShadow:"0 10px 25px rgba(0,0,0,.12)" }}>
          {!query.trim() && (
            <p style={{ padding:"12px 16px",fontSize:12,color:"#6b7280",lineHeight:1.5 }}>
              Type part of a customer PO, a production ref or a PO name. To see several at once, paste them separated by commas.
            </p>
          )}
          {note && <p style={{ padding:"10px 16px",fontSize:12,fontWeight:600,color:"#b45309",background:"#fffbeb",borderBottom:"1px solid #fde68a" }}>{note}</p>}
          {multi && resolved && (
            <div style={{ padding:"12px 16px",borderBottom:"1px solid #f3f4f6" }}>
              <button disabled={!resolved.ids.length} onClick={() => finish(resolved.ids, resolved.missing)}
                style={{ width:"100%",padding:"11px 14px",borderRadius:10,border:"none",fontWeight:800,fontSize:14,cursor: resolved.ids.length ? "pointer" : "default",
                         color:"#fff",background: resolved.ids.length ? "linear-gradient(135deg,#6366f1,#4f46e5)" : "#cbd5e1" }}>
                {resolved.ids.length
                  ? (adding ? `＋ Add ${resolved.ids.length} PO${resolved.ids.length === 1 ? "" : "s"} to this screen` : `Show all ${resolved.ids.length} PO${resolved.ids.length === 1 ? "" : "s"} on one screen`)
                  : "None of these match a PO"}
              </button>
              {resolved.missing.length > 0 && (
                <p style={{ fontSize:11,color:"#b45309",marginTop:8 }}>
                  Not found: {resolved.missing.slice(0, 8).join(", ")}{resolved.missing.length > 8 ? " ..." : ""}{ordersNote}
                </p>
              )}
            </div>
          )}
          {results.map(e => (
            <div key={e.id} onClick={() => finish([e.id])}
              style={{ padding:"10px 16px",cursor:"pointer",borderBottom:"1px solid #f3f4f6" }}
              onMouseEnter={ev => ev.currentTarget.style.background = "#f3f4f6"}
              onMouseLeave={ev => ev.currentTarget.style.background = "transparent"}>
              <div style={{ display:"flex",alignItems:"center",gap:6,flexWrap:"wrap" }}>
                <PoChips e={e} />
                <span style={{ fontFamily:"monospace",fontWeight:800,fontSize:13,color:"#1f2937" }}>{_poTitle(e)}</span>
              </div>
              {_poSub(e) && <p style={{ fontSize:12,color:"#4b5563",marginTop:3 }}>{_poSub(e)}</p>}
              <p style={{ fontSize:11,color:"#6b7280",marginTop:2 }}>
                {e.kind === "cust" ? "🧾" : "📦"} {e.units.toLocaleString()} units · {e.styles.size} style{e.styles.size === 1 ? "" : "s"}
                {e.kind === "cust"
                  ? ((e.startMin || e.cancelMax) ? ` · ${formatDateShort(e.startMin)} → cancel ${formatDateShort(e.cancelMax)}` : "")
                  : ` · Ex-Fty ${formatDateShort(e.etd)}`}
              </p>
            </div>
          ))}
          {!multi && query.trim().length >= 2 && !results.length && !note && (
            <p style={{ padding:"14px 16px",fontSize:13,color:"#6b7280",textAlign:"center" }}>No customer or production POs match "{query.trim()}"</p>
          )}
          {query.trim().length >= 2 && ordersStatus === "loading" && (
            <p style={{ padding:"8px 16px",fontSize:11,color:"#9ca3af",textAlign:"center" }}>Loading customer orders...</p>
          )}
          {query.trim().length >= 2 && ordersStatus === "failed" && (
            <p style={{ padding:"8px 16px",fontSize:11,color:"#b91c1c",textAlign:"center" }}>
              Customer orders did not load, so only production POs are listed.{" "}
              <button onClick={onRetryOrders} style={{ background:"none",border:"none",color:"#4f46e5",fontWeight:700,textDecoration:"underline",cursor:"pointer",fontSize:11 }}>Try again</button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function PoLine({ k, v, color }) {
  return (
    <div style={{ display:"flex",justifyContent:"space-between",gap:6 }}>
      <span style={{ color:"#6b7280" }}>{k}</span>
      <span style={{ fontWeight:600,color: color || "#1f2937",textAlign:"right",whiteSpace:"nowrap" }}>{v}</span>
    </div>
  );
}

function PoStyleTile({ s, kind, hit, atsLabel, filterMode, colorMap, styleOverrides, onClick }) {
  const item = hit ? hit.item : null;
  const brandAbbr = item ? (item.brand_abbr || item.brand || "") : (styleNumberBrand(s.style) || s.brand || SKU_BRAND_CODE_MAP[s.style.substring(2, 4)] || "");
  const brandFull = item && item.brand_full ? item.brand_full : ((BRAND_MAPPING[brandAbbr] || {}).full_name || brandAbbr);
  const colorInfo = getStyleColorInfo(s.style, brandAbbr, colorMap, styleOverrides);
  const inView = hit && hit.inView;
  const ats = inView ? (item.total_ats || 0) : 0;
  return (
    <div onClick={() => onClick(s.style, brandAbbr)} className="product-card" style={{ background:"#fff",borderRadius:14,overflow:"hidden",border:"2px solid #e5e7eb" }}>
      <ImageWithFallback src={resolveImageUrl(item || { sku: s.style, brand_abbr: brandAbbr }, styleOverrides, "grid")} alt={s.style}
        style={{ width:"100%",height:170,objectFit:"cover",background:"#f3f4f6",display:"block" }} />
      <div style={{ padding:"10px 12px" }}>
        <h3 style={{ fontSize:14,fontWeight:700,color:"#1f2937",wordBreak:"break-all" }}>{s.style}</h3>
        {brandFull && <p style={{ fontSize:11,color:"#6b7280" }}>{brandFull}</p>}
        {colorInfo && (
          <p style={{ fontSize:11,marginTop:2 }}>
            {colorInfo.hasPrint
              ? <><span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.ground}</span> <span style={{ color:"#6b7280" }}>/ {colorInfo.print}</span></>
              : <span style={{ color:"#7c3aed",fontWeight:600 }}>{colorInfo.display}</span>}
          </p>
        )}
        <div style={{ borderTop:"1px solid #f1f5f9",marginTop:8,paddingTop:8,fontSize:11,display:"flex",flexDirection:"column",gap:2 }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"baseline" }}>
            <span style={{ color:"#6b7280" }}>On this PO</span>
            <span style={{ fontSize:20,fontWeight:800,color: kind === "cust" ? "#4f46e5" : "#d97706" }}>{s.units.toLocaleString()}</span>
          </div>
          {kind === "cust" ? (
            <>
              <PoLine k="Starts" v={formatDateShort(s.start)} />
              <PoLine k="Cancel" v={formatDateShort(s.cancel)} />
            </>
          ) : (
            <>
              <PoLine k="Ex-Fty" v={s.etd ? formatDateShort(s.etd) : s.fob ? "FOB" : "—"} />
              <PoLine k="Arrival" v={s.arrival ? formatDateShort(s.arrival) : s.fob ? "FOB" : "—"} />
            </>
          )}
          {inView
            ? <PoLine k={atsLabel} v={ats.toLocaleString()} color={ats > 0 ? "#059669" : "#dc2626"} />
            : <span style={{ color:"#9ca3af" }}>{item && filterMode !== "all" ? "Not in this view" : "Not in inventory feed yet"}</span>}
          {kind !== "cust" && s.lots > 1 && <span style={{ color:"#9ca3af",fontSize:10 }}>{s.lots} shipments on this PO</span>}
        </div>
      </div>
    </div>
  );
}

// The PO screen: one section per PO, every style as a tappable tile.
function PoResultsView({ ids, missing, index, lookup, ordersStatus, onRetryOrders, onAdd, onRemove, onBack, onTile, filterMode, warehouseFilter, colorMap, styleOverrides }) {
  const entries = ids.map(id => index.byId.get(id) || { id, unresolved: true });
  const found = entries.filter(e => !e.unresolved);
  const styleRows = useMemo(() => {
    const m = new Map();
    ids.forEach(id => { const e = index.byId.get(id); if (e) m.set(id, poStyleRows(e)); });
    return m;
  }, [ids, index]);
  // Customer order units and production units are different things, so they are totalled
  // apart, and a lot or order line on two of these POs (a whole run and one of its PO names)
  // counts once.
  const custRows = new Set(), prodRows = new Set(), styleSet = new Set();
  found.forEach(e => {
    e.rows.forEach(r => (e.kind === "cust" ? custRows : prodRows).add(r));
    e.styles.forEach(st => styleSet.add(st));
  });
  let custUnits = 0, prodUnits = 0;
  custRows.forEach(r => { custUnits += _orderUnits(r); });
  prodRows.forEach(r => { prodUnits += r.units || 0; });
  const atsLabel = filterMode === "incoming" ? "Overseas ATS"
    : filterMode === "ats" ? (warehouseFilter !== "all" ? `${warehouseFilter.toUpperCase()} ATS` : "WH ATS") : "ATS now";

  return (
    <>
      <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:14,flexWrap:"wrap" }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,.08)",color:"#e2e8f0",border:"1px solid rgba(255,255,255,.1)",padding:"9px 16px",borderRadius:10,fontWeight:600,fontSize:13,cursor:"pointer" }}>
          ← Brands
        </button>
        <div style={{ flex:1,minWidth:0 }}>
          <h2 style={{ fontSize:20,fontWeight:800,color:"#f1f5f9" }}>📦 PO Search</h2>
          <p style={{ fontSize:12,color:"#94a3b8" }}>
            {found.length} PO{found.length === 1 ? "" : "s"} · {styleSet.size} style{styleSet.size === 1 ? "" : "s"}
            {custRows.size > 0 && <> · 🧾 {custUnits.toLocaleString()} ordered</>}
            {prodRows.size > 0 && <> · 📦 {prodUnits.toLocaleString()} in production</>}
          </p>
        </div>
      </div>

      <PoSearch index={index} onOpen={onAdd} ordersStatus={ordersStatus} onRetryOrders={onRetryOrders} mode="add" />

      {missing.length > 0 && (
        <div style={{ background:"rgba(245,158,11,.12)",border:"1px solid rgba(245,158,11,.35)",color:"#fbbf24",borderRadius:12,padding:"10px 14px",fontSize:12,fontWeight:600,marginBottom:16 }}>
          Not found: {missing.slice(0, 10).join(", ")}{missing.length > 10 ? " ..." : ""}
          {ordersStatus !== "ok" && (ordersStatus === "loading" ? " (customer orders are still loading)" : " (customer orders did not load)")}
        </div>
      )}

      {entries.map(e => {
        if (e.unresolved) {
          const label = e.id.slice(2).replace("||", " · ");
          return (
            <div key={e.id} style={{ background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:14,marginBottom:18,color:"#94a3b8",fontSize:13,display:"flex",alignItems:"center",gap:10 }}>
              <span style={{ flex:1 }}>
                <b style={{ color:"#e2e8f0",fontFamily:"monospace" }}>{label}</b>{" "}
                {e.id.startsWith("c|") && ordersStatus === "loading" ? "Loading customer orders..."
                  : e.id.startsWith("c|") && ordersStatus === "failed" ? "Customer orders did not load."
                  : "No open lines on this PO any more."}
              </span>
              {e.id.startsWith("c|") && ordersStatus === "failed" && (
                <button onClick={onRetryOrders} className="filter-pill active">Try again</button>
              )}
              {ids.length > 1 && <button onClick={() => onRemove(e.id)} aria-label="Remove this PO" style={{ background:"none",border:"none",color:"#94a3b8",fontSize:18,cursor:"pointer" }}>✕</button>}
            </div>
          );
        }
        const rows = styleRows.get(e.id) || [];
        const isCust = e.kind === "cust";
        const brands = isCust ? [] : [...new Set(e.rows.map(r => r.brand).filter(Boolean))];
        const lands = isCust ? [] : [...new Set(e.rows.map(r => r.warehouse).filter(Boolean))];
        return (
          <div key={e.id} style={{ background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:14,marginBottom:18 }}>
            <div style={{ display:"flex",alignItems:"flex-start",gap:8,marginBottom:12 }}>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ display:"flex",alignItems:"center",gap:6,flexWrap:"wrap" }}>
                  <PoChips e={e} />
                  <span style={{ fontFamily:"monospace",fontWeight:800,fontSize:18,color:"#f1f5f9",wordBreak:"break-all" }}>{_poTitle(e)}</span>
                </div>
                {_poSub(e) && <p style={{ fontSize:13,fontWeight:700,color: isCust ? "#a5b4fc" : "#c4b5fd",marginTop:4 }}>{_poSub(e)}</p>}
                <div style={{ display:"flex",gap:"4px 14px",flexWrap:"wrap",fontSize:12,color:"#94a3b8",marginTop:6 }}>
                  <span><b style={{ color:"#e2e8f0" }}>{e.units.toLocaleString()}</b> {isCust ? "open units" : "units"}</span>
                  <span><b style={{ color:"#e2e8f0" }}>{rows.length}</b> style{rows.length === 1 ? "" : "s"}</span>
                  {isCust ? (
                    (e.startMin || e.cancelMax) && <span>Starts <b style={{ color:"#e2e8f0" }}>{formatDateShort(e.startMin)}</b> → cancel <b style={{ color:"#e2e8f0" }}>{formatDateShort(e.cancelMax)}</b></span>
                  ) : (
                    <>
                      <span>Ex-Factory <b style={{ color:"#e2e8f0" }}>{_poDateRange(e.rows.map(r => r.etd))}</b></span>
                      <span>Est. Arrival <b style={{ color:"#e2e8f0" }}>{_poDateRange(e.rows.map(r => r.arrival))}</b></span>
                      {brands.length > 0 && <span>Brand <b style={{ color:"#e2e8f0" }}>{brands.join(", ")}</b></span>}
                      {lands.length > 0 && <span>Lands <b style={{ color:"#e2e8f0" }}>{lands.join(", ")}</b></span>}
                    </>
                  )}
                </div>
              </div>
              {ids.length > 1 && (
                <button onClick={() => onRemove(e.id)} aria-label="Remove this PO" title="Remove this PO"
                  style={{ background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.12)",color:"#cbd5e1",width:32,height:32,borderRadius:10,fontSize:14,cursor:"pointer",flexShrink:0 }}>✕</button>
              )}
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(145px,1fr))",gap:12 }}>
              {rows.map(s => (
                <PoStyleTile key={s.style} s={s} kind={e.kind} hit={lookup(s.style)} atsLabel={atsLabel} filterMode={filterMode}
                  colorMap={colorMap} styleOverrides={styleOverrides} onClick={onTile} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ─── Color Name Helpers ─────────────────
const COLOR_MAP_URL = "https://nauticaslimfit.s3.us-east-2.amazonaws.com/Inventory+Colors+Data/style_color_map.xlsx?v=" + Math.floor(Date.now() / (1000 * 60 * 60));

function formatColorName(raw) {
  if (!raw) return "";
  let s = raw.trim();
  const replacements = { BLK:"Black", WHT:"White", BLU:"Blue", NVY:"Navy", GRY:"Grey", SRNTY:"Serenity", TRQ:"Turquoise" };
  s = s.replace(/\b([A-Za-z]+)\b/g, word => {
    const match = replacements[word.toUpperCase()];
    if (match) return match;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
  return s.replace(/\s{2,}/g, " ").trim();
}

function getStyleColorInfo(sku, brandAbbr, colorMap, styleOverrides) {
  if (!colorMap || Object.keys(colorMap).length === 0) return null;
  const fullSku = (sku || "").toUpperCase().trim();
  const baseSku = fullSku.split("-")[0];

  // 0) Style override color — highest priority. The row's OWN override first, then the
  //    style's, then a prefix key: a base record without a colour used to hide the
  //    colour saved on a -V (Oct 19 2026, same as the desktop).
  if (styleOverrides) {
    const exact = (styleOverrides[fullSku] || {}).color || (styleOverrides[baseSku] || {}).color;
    const ov = exact ? null : getStyleOverride(sku, styleOverrides);
    const oc = exact || (ov && ov.color);
    if (oc) return { display: formatColorName(oc), ground: formatColorName(oc), hasPrint: false };
  }

  let raw = fullSku.includes("-") ? colorMap[fullSku] : undefined;
  if (!raw) raw = colorMap[baseSku];
  if (!raw) {
    const fbKeys = styleColorFallbackKeys(baseSku, brandAbbr);
    if (fbKeys.length === 0) return null;
    for (const k of fbKeys) {
      raw = colorMap[k];
      if (raw) break;
    }
  }
  if (!raw) return null;
  if (raw.includes("||")) {
    const parts = raw.split("||");
    return { ground: formatColorName(parts[0]), print: formatColorName(parts[1]), display: formatColorName(parts[0]) + " / " + formatColorName(parts[1]), hasPrint: true };
  }
  return { color: formatColorName(raw), display: formatColorName(raw), hasPrint: false };
}

// ─── Production / Shipment Date Helpers ──────
function formatDateShort(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
}

// A row's production: the ledger lines for this exact SKU, as the desktop reads them (its
// getProductionForSku is an exact match). Where a style is made by size (the -FBA sizes, 1P
// prepacks) each size has lines of its own, sometimes at another factory than the base style.
// Matching on the base style gave every size row all its siblings' lines: the Overseas tab
// counted each line once per size, and size cards and Flow Mode split a row over lines that
// were not its own (Nov 4 2026). Smart routing pools a base style's rows, so it reads
// getProductionForBaseStyle.
function getProductionForSku(sku, prodData) {
  if (!sku || !prodData || prodData.length === 0) return [];
  return (_prodBySku(prodData).get(String(sku).toUpperCase()) || []).slice();
}
// every ledger line of a base style, all its sizes: smart routing's supply for the style
function getProductionForBaseStyle(baseStyle, prodData) {
  if (!baseStyle || !prodData || prodData.length === 0) return [];
  const b = String(baseStyle).split("-")[0].toUpperCase();
  return prodData.filter(p => (p.style || "").split("-")[0].toUpperCase() === b);
}

function getEarliestDates(sku, prodData, warehouseQty, suppressionOverrides) {
  const prods = typeof warehouseQty === 'number'
    ? getActiveProductionForSku(sku, prodData, warehouseQty, suppressionOverrides)
    : getProductionForSku(sku, prodData);
  if (prods.length === 0) return { ex_factory: null, arrival: null, productions: [] };
  const sorted = [...prods].sort((a, b) => (a.arrival || new Date("2099")) - (b.arrival || new Date("2099")));
  return {
    ex_factory: sorted[0].etd,
    arrival: sorted[0].arrival,
    productions: sorted
  };
}

// ═══════════════════════════════════════════
// ARRIVAL SUPPRESSION
// ═══════════════════════════════════════════
const _SUPPRESS_WINDOW_MS = 14 * 24 * 60 * 60 * 1000; // 2 weeks
const _SUPPRESS_TOLERANCE = 0.10; // 10%

function _isProductionSuppressed(warehouseQty, prod, sku, suppressionOverrides) {
  // Arrival suppression is OFF (David, Oct 19 2026), same as the desktop and the server:
  // a program shipping the same carton count monthly lost a real in-transit lot to it.
  return false;
  // eslint-disable-next-line no-unreachable
  if (sku && suppressionOverrides && suppressionOverrides.has(sku.toUpperCase())) return false;
  if (!prod.arrival) return false;
  const now = new Date();
  const diffMs = Math.abs(now.getTime() - prod.arrival.getTime());
  if (diffMs > _SUPPRESS_WINDOW_MS) return false;
  if (prod.units <= 0) return false;
  const pct = Math.abs(warehouseQty - prod.units) / prod.units;
  return pct <= _SUPPRESS_TOLERANCE;
}

function getActiveProductionForSku(sku, prodData, warehouseQty, suppressionOverrides) {
  const all = getProductionForSku(sku, prodData);
  if (typeof warehouseQty !== 'number') return all;
  return all.filter(p => !_isProductionSuppressed(warehouseQty, p, sku, suppressionOverrides));
}

// ═══════════════════════════════════════════
// OVERSEAS DATE WINDOW (David, Sep 28 2026)
// ═══════════════════════════════════════════
// Filter the overseas view by arrival and/or ex-factory date. Like the desktop's
// _overseasDateWindow, every production lot is judged on its own dates, a lot with no
// date on file for the field being filtered stays in (same rule as the desktop and the
// server decks), and a style keeps only its qualifying lots. Its incoming / ATS become
// those lots' numbers from the same lot split Flow Mode uses (splitOverseasLots). Dates are
// inclusive calendar days ("on or after", "on or before"), in the phone's local time.
const EMPTY_DATE_WINDOW = { arrFrom: "", arrTo: "", etdFrom: "", etdTo: "" };
const _FAR_DATE = new Date("2099-01-01");
function dateWindowActive(w) {
  return !!(w && (w.arrFrom || w.arrTo || w.etdFrom || w.etdTo));
}
function _isoDay(iso, endOfDay) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d);
}
function prodInDateWindow(p, w) {
  const a = p.arrival, e = p.etd;
  if (w.arrFrom && a && a < _isoDay(w.arrFrom)) return false;
  if (w.arrTo && a && a > _isoDay(w.arrTo, true)) return false;
  if (w.etdFrom && e && e < _isoDay(w.etdFrom)) return false;
  if (w.etdTo && e && e > _isoDay(w.etdTo, true)) return false;
  return true;
}
// production lots by SKU (getProductionForSku), built once per production load (a scan of
// the whole ledger for every style is too slow on a phone)
const _prodSkuIndexCache = new WeakMap();
function _prodBySku(prodData) {
  let m = _prodSkuIndexCache.get(prodData);
  if (!m) {
    m = new Map();
    (prodData || []).forEach(p => {
      const k = (p.style || "").toUpperCase();
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(p);
    });
    if (prodData) _prodSkuIndexCache.set(prodData, m);
  }
  return m;
}
// Split a style's incoming and overseas deduction over its lots, in the order given
// (earliest arrival first). Each lot gets its units share of incoming by cumulative rounding,
// so shares are never negative and always add up to incoming (an equal split when no lot has
// units on file). The deduction is charged to the earliest lots first, like the phone's
// Flow Mode has always done. Returns [{ lot, share, ded, ats }] plus .leftover: deduction
// beyond incoming (an oversold style), which no single lot absorbs.
function splitOverseasLots(lots, incoming, deducted) {
  const n = lots.length;
  const tot = lots.reduce((s, p) => s + Math.max(0, p.units || 0), 0);
  let cum = 0, prev = 0, rem = Math.max(0, deducted || 0);
  const rows = lots.map(p => {
    cum += tot > 0 ? Math.max(0, p.units || 0) : 1;
    const upTo = Math.round(cum / (tot > 0 ? tot : n) * (incoming || 0));
    const share = upTo - prev;
    prev = upTo;
    const ded = Math.min(rem, share);
    rem -= ded;
    return { lot: p, share, ded, ats: share - ded };
  });
  rows.leftover = rem;
  return rows;
}
const _byArrival = (a, b) => (a.arrival || a.etd || _FAR_DATE) - (b.arrival || b.etd || _FAR_DATE);

// The Factories picker (factories = ticked codes, [] = every factory) narrows the lots in the
// same pass: a style keeps only its lots that pass both, and their split.
function applyOverseasDateWindow(items, w, prodData, inventory, suppressionOverrides, rawBySku, factories) {
  const dated = dateWindowActive(w);
  const fac = factories && factories.length ? new Set(factories) : null;
  if (!dated && !fac) return items;
  if (!rawBySku) {
    rawBySku = new Map();
    (inventory || []).forEach(r => rawBySku.set(r.sku, r));
  }
  const bySku = _prodBySku(prodData);
  return items.map(item => {
    const raw = rawBySku.get(item.sku);
    const wh = raw ? (raw.jtw||0)+(raw.tr||0)+(raw.dcw||0)+(raw.qa||0)+(raw.nj||0)+(raw.abfi||0) : 0;
    // same lots as getActiveProductionForSku, from the index
    const prods = (bySku.get((item.sku || "").toUpperCase()) || [])
      .filter(p => !_isProductionSuppressed(wh, p, item.sku, suppressionOverrides));
    // no lots on file: cannot be dated, keep; its factory is "No factory code"
    if (prods.length === 0) return !fac || fac.has(FACTORY_NONE) ? item : null;
    const q = prods.filter(p => (!dated || prodInDateWindow(p, w)) && (!fac || fac.has(lotFactory(p))));
    if (q.length === 0) return null;                          // no lot in the window
    // a picked factory needs a lot with units on it, as on the desktop
    if (fac && !q.some(p => (p.units || 0) > 0)) return null;
    if (q.length === prods.length) return item;               // every lot passes: unchanged
    // Split the style over ALL its lots exactly as Flow Mode does (splitOverseasLots), then
    // keep the lots that pass and their split. The card, the brand totals, Flow Mode rows and
    // exports then show the same number for the same lot. (The desktop's date filter still
    // scales by units share, so the two apps can differ for a style with deductions.)
    const sorted = [...prods].sort(_byArrival);
    const split = splitOverseasLots(sorted, item.incoming || 0, item._overseas_deducted || 0);
    const inWin = new Set(q);
    const kept = split.filter(r => inWin.has(r.lot));
    const qInc = kept.reduce((s, r) => s + r.share, 0);
    // an oversold style stays negative when its last lot is in the window
    const qDed = kept.reduce((s, r) => s + r.ded, 0) + (inWin.has(sorted[sorted.length - 1]) ? split.leftover : 0);
    return { ...item, incoming: qInc, _overseas_deducted: qDed, total_ats: qInc - qDed,
      _dateFilteredProds: kept.map(r => r.lot), _dateLotSplit: kept };
  }).filter(Boolean);
}
function windowBrands(brands, w, prodData, inventory, suppressionOverrides, factories) {
  if (!dateWindowActive(w) && !(factories && factories.length)) return brands;
  const rawBySku = new Map();
  (inventory || []).forEach(r => rawBySku.set(r.sku, r));
  const out = {};
  Object.entries(brands).forEach(([abbr, b]) => {
    const items = applyOverseasDateWindow(b.items || [], w, prodData, inventory, suppressionOverrides, rawBySku, factories);
    if (!items.length) return;
    out[abbr] = {
      ...b, items,
      sku_count: items.length,
      total_ats: items.reduce((s, i) => s + (i.total_ats || 0), 0),
      total_warehouse: items.reduce((s, i) => s + (i.total_warehouse || 0), 0),
    };
  });
  return out;
}
// the lots a style shows: the date window's lots when some were cut, else all active lots
function itemEarliestArrival(item, prodData, suppressionOverrides, fallback) {
  const lots = item._dateFilteredProds
    || getEarliestDates(item.sku, prodData, (item.jtw||0)+(item.tr||0)+(item.dcw||0)+(item.qa||0)+(item.nj||0)+(item.abfi||0), suppressionOverrides).productions;
  let best = null;
  lots.forEach(p => { if (p.arrival && (!best || p.arrival < best)) best = p.arrival; });
  return best || fallback;
}
function _shortDay(iso) {
  const d = _isoDay(iso);
  const opts = { month: "short", day: "numeric" };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString(undefined, opts);
}
function _rangeText(from, to) {
  if (from && to) return `${_shortDay(from)} to ${_shortDay(to)}`;
  if (from) return `on or after ${_shortDay(from)}`;
  return `on or before ${_shortDay(to)}`;
}
function dateWindowSummary(w) {
  const bits = [];
  if (w.arrFrom || w.arrTo) bits.push(`Arriving ${_rangeText(w.arrFrom, w.arrTo)}`);
  if (w.etdFrom || w.etdTo) bits.push(`Ex-factory ${_rangeText(w.etdFrom, w.etdTo)}`);
  return bits.join(" · ");
}
function _isoInDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ═══════════════════════════════════════════
// OVERSEAS FACTORY FILTER (David, Nov 4 2026)
// ═══════════════════════════════════════════
// The desktop's Factories picker: in the Inventory tab's Overseas view tick one or more
// factories and only their production shows, on the brand cards, inside each brand, in Flow
// Mode and in the exports. The Overseas tab has the same picker over its own rows (same
// pick). Nothing ticked = every factory. A lot's factory is the first two letters of its
// production # (factoryOf, as on the Calendar tab). A lot with no code ("N/A", blank) and a
// style on order with no ledger line count as FACTORY_NONE ("No factory code").
// applyOverseasDateWindow narrows the lots, in the same pass as the dates.
const FACTORY_NONE = "-";   // the Calendar's key for a production # with no factory code
function lotFactory(p) { return factoryOf(p && p.production) || FACTORY_NONE; }
function factoryLabel(code) { return FACTORY_NAMES[code] ? `${FACTORY_NAMES[code]} (${code})` : factoryName(code); }
function factoriesSummary(codes) {
  return codes.length <= 3 ? codes.map(factoryLabel).join(" + ") : `${codes.length} factories`;
}
// the picks in one order whatever order they were ticked in, "No factory code" last
function sortFactoryPicks(codes) {
  return [...new Set(codes)].sort((a, b) => (a === FACTORY_NONE) - (b === FACTORY_NONE) || a.localeCompare(b));
}
// The picker's counts: how many of these styles each factory makes, before the pick. A style
// counts under every factory with a lot of its own (with units) in the date window, and a
// style with no ledger line of its own under "No factory code". Same count as the desktop's.
function factoryStyleCounts(items, w, prodData, inventory, suppressionOverrides) {
  const dated = dateWindowActive(w);
  const bySku = _prodBySku(prodData);
  const rawBySku = new Map();
  (inventory || []).forEach(r => rawBySku.set(r.sku, r));
  const counts = {};
  (items || []).forEach(item => {
    const raw = rawBySku.get(item.sku);
    const wh = raw ? (raw.jtw||0)+(raw.tr||0)+(raw.dcw||0)+(raw.qa||0)+(raw.nj||0)+(raw.abfi||0) : 0;
    const lots = (bySku.get((item.sku || "").toUpperCase()) || [])
      .filter(p => !_isProductionSuppressed(wh, p, item.sku, suppressionOverrides));
    const codes = new Set();
    if (!lots.length) codes.add(FACTORY_NONE);
    lots.forEach(p => { if ((p.units || 0) > 0 && (!dated || prodInDateWindow(p, w))) codes.add(lotFactory(p)); });
    codes.forEach(c => { counts[c] = (counts[c] || 0) + 1; });
  });
  return counts;
}

function _getSuppressedIncoming(sku, prodData, warehouseQty, suppressionOverrides) {
  const all = getProductionForSku(sku, prodData);
  let suppressed = 0;
  all.forEach(p => {
    if (_isProductionSuppressed(warehouseQty, p, sku, suppressionOverrides)) suppressed += p.units;
  });
  return suppressed;
}

// ═══════════════════════════════════════════
// BANNER RULES HELPERS
// ═══════════════════════════════════════════
function _ruleFits(rule) {
  if (Array.isArray(rule.fits)) return rule.fits.filter(f => f && f !== 'any');
  if (rule.fit && rule.fit !== 'any') return [rule.fit];
  return [];
}
function _ruleCustomers(rule) {
  if (Array.isArray(rule.customers)) return rule.customers.filter(c => c && c.trim());
  if (rule.customer && rule.customer.trim()) return [rule.customer.trim()];
  return [];
}
function _ruleBrands(rule) {
  if (Array.isArray(rule.brands)) return rule.brands.filter(b => b && b.trim());
  return [];
}
function _ruleFabrics(rule) {
  if (Array.isArray(rule.fabrics)) return rule.fabrics.filter(f => f && f.trim());
  return [];
}

// Mirrors desktop extractFitCode 1:1.
//   1. Von Dutch B&T (WB/BT at positions 4-5) — checked FIRST so longer VD
//      bases still resolve correctly (otherwise slice(-3,-1) might land on
//      something else).
//   2. Try base.slice(-3, -1) and validate against FIT_CODES.
//   3. Fall back to dash suffix (e.g. NONAU175-SL).
//   4. Final fallback: whatever slice(-3, -1) returned, even if not in FIT_CODES.
function extractFitCode(sku) {
  if (!sku || sku.length < 3) return '';
  const parts = sku.toUpperCase().split('-');
  const baseStyle = parts[0];
  if (baseStyle.length >= 6 && baseStyle.substring(2, 4) === 'VD') {
    const vdFit = baseStyle.substring(4, 6);
    if (vdFit === 'WB' || vdFit === 'BT') return vdFit;
  }
  if (baseStyle.length >= 3) {
    const fitFromBase = baseStyle.slice(-3, -1);
    if (FIT_CODES[fitFromBase]) return fitFromBase;
  }
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i].trim();
    if (FIT_CODES[part]) return part;
  }
  return baseStyle.length >= 3 ? baseStyle.slice(-3, -1) : '';
}

function getMatchingBanners(sku, brandAbbr, bannerRules) {
  if (!bannerRules || bannerRules.length === 0) return [];
  const skuUpper = sku.toUpperCase().trim();
  const base = skuUpper.split('-')[0];
  const brandUp = (brandAbbr || '').toUpperCase().trim();
  const fit = extractFitCode(sku);
  const fab = base.length >= 6 ? base.substring(4, 6) : '';

  return bannerRules.filter(r => {
    // Visibility: mobile app is admin only
    const vis = r.visibility || 'both';
    if (vis === 'catalog') return false;

    // SKU-specific match (ONLY these SKUs — bypasses everything below)
    const rSkus = r.skus || [];
    if (rSkus.length > 0) {
      return rSkus.some(s => {
        const su = s.toUpperCase().trim();
        return su && (su === skuUpper || su === base || skuUpper.startsWith(su));
      });
    }

    // "Also Apply To" SKUs — additive: matches these IN ADDITION to dimensions
    const rAlsoSkus = r.alsoSkus || [];
    if (rAlsoSkus.length > 0) {
      const alsoMatch = rAlsoSkus.some(s => {
        const su = s.toUpperCase().trim();
        return su && (su === skuUpper || su === base || skuUpper.startsWith(su));
      });
      if (alsoMatch) return true;
    }

    // Dimension matching (all specified dimensions must match)
    const rCat = r.category || 'any';
    // Inclusive category match — a BC Carpenter matches 'pants', 'sportswear', AND 'young_men' rules
    if (rCat !== 'any' && !matchesCategory(sku, brandAbbr, rCat, true)) return false;
    const rFits = _ruleFits(r);
    if (rFits.length > 0 && !rFits.includes(fit)) return false;
    const rCusts = _ruleCustomers(r);
    if (rCusts.length > 0) return false; // mobile has no customer context
    const rBrands = _ruleBrands(r);
    if (rBrands.length > 0 && (!brandUp || !rBrands.map(b => b.toUpperCase()).includes(brandUp))) return false;
    const rFabs = _ruleFabrics(r);
    if (rFabs.length > 0 && (!fab || !rFabs.map(f => f.toUpperCase()).includes(fab))) return false;

    return true;
  });
}

function BannerBadges({ sku, brandAbbr, bannerRules }) {
  const banners = getMatchingBanners(sku, brandAbbr, bannerRules);
  if (banners.length === 0) return null;
  const byPos = {};
  banners.forEach(b => {
    const pos = b.position || 'top-left';
    if (!byPos[pos]) byPos[pos] = [];
    byPos[pos].push(b);
  });
  const posStyle = {
    'top-left':      (i) => ({ position:'absolute',top:6+i*24,left:6 }),
    'top-center':    (i) => ({ position:'absolute',top:6+i*24,left:'50%',transform:'translateX(-50%)' }),
    'top-right':     (i) => ({ position:'absolute',top:6+i*24,right:6 }),
    'middle-left':   (i) => ({ position:'absolute',top:'50%',left:6,transform:`translateY(calc(-50% + ${i*24}px))` }),
    'middle-right':  (i) => ({ position:'absolute',top:'50%',right:6,transform:`translateY(calc(-50% + ${i*24}px))` }),
    'bottom-left':   (i) => ({ position:'absolute',bottom:8+i*24,left:8 }),
    'bottom-center': (i) => ({ position:'absolute',bottom:8+i*24,left:'50%',transform:'translateX(-50%)' }),
    'bottom-right':  (i) => ({ position:'absolute',bottom:8+i*24,right:8 }),
  };
  const badges = [];
  for (const [pos, items] of Object.entries(byPos)) {
    const fn = posStyle[pos] || posStyle['top-left'];
    items.forEach((b, i) => {
      badges.push(
        <span key={`${pos}-${i}`} style={{ ...fn(i), background:b.bgColor||'rgba(220,38,38,0.9)',color:b.textColor||'#fff',padding:'3px 9px',borderRadius:6,fontSize:10,fontWeight:700,letterSpacing:'.3px',backdropFilter:'blur(2px)',zIndex:5,whiteSpace:'nowrap',maxWidth:'calc(100% - 16px)',overflow:'hidden',textOverflow:'ellipsis' }}>{b.text||''}</span>
      );
    });
  }
  return <>{badges}</>;
}

// ═══════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
// ANALYTICS VIEW — Brand → Color Breakdown
// ═══════════════════════════════════════════
const COLOR_CATS = ["white","black","navy","other_solids","fancies"];
const COLOR_CAT_LABELS = { white:"White Solid", black:"Black Solid", navy:"All Shades of Blue", other_solids:"Other Solids", fancies:"Fancies" };
const COLOR_CAT_EMOJI = { white:"⬜", black:"⬛", navy:"🟦", other_solids:"🎨", fancies:"✨" };

function AnalyticsView({ inventory, colorMap, styleOverrides, deductionAssignments, smartPerSku }) {
  const [expandedBrand, setExpandedBrand] = useState({});
  const [sortBy, setSortBy] = useState("total-desc");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("color"); // "color" | "fabric"

  const data = useMemo(() => {
    if (!inventory?.length) return [];

    const brandMap = {};
    inventory.forEach(item => {
      if (!item.sku) return;
      const wh = (item.jtw||0) + (item.tr||0) + (item.dcw||0) + (item.qa||0) + (item.nj||0) + (item.abfi||0);
      const incoming = item.incoming || 0;
      const committed = Math.abs(item.committed||0) + Math.abs(item.allocated||0);
      const totalStock = wh + incoming;
      // The All Inventory view's formula on the same rows (virtual warehouse allocations
      // included), so this ATS matches the Inventory tab (David, Nov 19 2026)
      const ats = totalStock - committed;

      // ── Split committed into WH vs Overseas the way the Warehouse view deducts it: smart
      // routing's warehouse share when the style also has incoming, else all of it on the
      // warehouse (rebuildBrands "ats" branch). Overseas is the rest, including orders the
      // stock and production can't cover yet. ──
      let commWh = committed, commOs = 0;
      if (committed > 0) {
        const assign = (deductionAssignments || {})[item.sku] || null;
        const smart = smartPerSku ? smartPerSku[item.sku] : null;
        if (assign === 'overseas') commWh = 0;
        else if (assign === 'warehouse') commWh = committed;
        else if (smart && incoming > 0) commWh = Math.min(committed, smart.warehouseConsumed || 0);
        else if (incoming > 0) commWh = Math.min(committed, wh);
        else commWh = committed;
        commOs = committed - commWh;
      }

      // Brand resolution
      let brand = item.brand || "UNKNOWN";
      const _BA2 = { NM: "NICOLE" };
      if (_BA2[brand]) brand = _BA2[brand];
      const named = styleNumberBrand(item.sku);
      if (named) brand = named;
      else if (item.sku.length >= 4) {
        const code = item.sku.substring(2,4).toUpperCase();
        if (SKU_BRAND_CODE_MAP[code] && !BRAND_MAPPING[brand]) brand = SKU_BRAND_CODE_MAP[code];
      }
      if (styleOverrides) {
        const ov = getStyleOverride(item.sku, styleOverrides);
        if (ov && ov.brand) brand = ov.brand;
      }

      // Color classification
      const ci = getStyleColorInfo(item.sku, brand, colorMap, styleOverrides);
      const colorCat = classifyColor(ci ? ci.display : "", brand);

      // Fabric classification
      const fab = getFabricFromSKU(item.sku, styleOverrides);
      const fabKey = fab.code.toUpperCase();

      if (!brandMap[brand]) {
        brandMap[brand] = {
          brand,
          fullName: (BRAND_MAPPING[brand]||{}).full_name || brand,
          logo: (BRAND_MAPPING[brand]||{}).logo || DEFAULT_LOGO,
          colors: {},
          fabrics: {},
          totals: { wh:0, incoming:0, totalStock:0, committed:0, commWh:0, commOs:0, ats:0, skus:0 }
        };
        COLOR_CATS.forEach(c => { brandMap[brand].colors[c] = { wh:0, incoming:0, totalStock:0, committed:0, commWh:0, commOs:0, ats:0, skus:0 }; });
      }

      const b = brandMap[brand];

      // Color bucket
      const cc = b.colors[colorCat];
      cc.wh += wh; cc.incoming += incoming; cc.totalStock += totalStock; cc.committed += committed; cc.commWh += commWh; cc.commOs += commOs; cc.ats += ats; cc.skus++;

      // Fabric bucket
      if (!b.fabrics[fabKey]) b.fabrics[fabKey] = { code: fab.code, description: fab.description, wh:0, incoming:0, totalStock:0, committed:0, commWh:0, commOs:0, ats:0, skus:0 };
      const fc = b.fabrics[fabKey];
      fc.wh += wh; fc.incoming += incoming; fc.totalStock += totalStock; fc.committed += committed; fc.commWh += commWh; fc.commOs += commOs; fc.ats += ats; fc.skus++;

      b.totals.wh += wh; b.totals.incoming += incoming; b.totals.totalStock += totalStock; b.totals.committed += committed; b.totals.commWh += commWh; b.totals.commOs += commOs; b.totals.ats += ats; b.totals.skus++;
    });

    // Sort brands
    let list = Object.values(brandMap).filter(b => b.totals.totalStock > 0 || b.totals.ats !== 0);
    // Apply brand order first, then override with user sort
    list.sort((a, b) => {
      const ia = BRAND_ORDER.indexOf(a.brand);
      const ib = BRAND_ORDER.indexOf(b.brand);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    const [key, dir] = sortBy.split("-");
    list.sort((a, b) => {
      let va, vb;
      if (key === "total") { va = a.totals.totalStock; vb = b.totals.totalStock; }
      else if (key === "ats") { va = a.totals.ats; vb = b.totals.ats; }
      else if (key === "wh") { va = a.totals.wh; vb = b.totals.wh; }
      else if (key === "incoming") { va = a.totals.incoming; vb = b.totals.incoming; }
      else if (key === "committed") { va = a.totals.committed; vb = b.totals.committed; }
      else if (key === "name") { return dir === "asc" ? a.fullName.localeCompare(b.fullName) : b.fullName.localeCompare(a.fullName); }
      else { va = a.totals.totalStock; vb = b.totals.totalStock; }
      return dir === "asc" ? va - vb : vb - va;
    });

    return list;
  }, [inventory, colorMap, styleOverrides, sortBy, deductionAssignments, smartPerSku]);

  const filtered = useMemo(() => {
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter(b => b.fullName.toLowerCase().includes(s) || b.brand.toLowerCase().includes(s));
  }, [data, search]);

  // Global sums
  const gTotals = useMemo(() => {
    const g = { wh:0, incoming:0, totalStock:0, committed:0, commWh:0, commOs:0, ats:0 };
    filtered.forEach(b => { g.wh += b.totals.wh; g.incoming += b.totals.incoming; g.totalStock += b.totals.totalStock; g.committed += b.totals.committed; g.commWh += b.totals.commWh; g.commOs += b.totals.commOs; g.ats += b.totals.ats; });
    return g;
  }, [filtered]);

  if (!inventory?.length) {
    return (
      <div style={{ textAlign:"center", padding:80, color:"#64748b" }}>
        <p style={{ fontSize:56, marginBottom:16 }}>📊</p>
        <p style={{ fontSize:20, fontWeight:700, color:"#e2e8f0", marginBottom:8 }}>No Inventory Data</p>
        <p style={{ fontSize:14, color:"#94a3b8" }}>Waiting for inventory to load...</p>
      </div>
    );
  }

  const numCell = { textAlign:"right", padding:"6px 8px", fontWeight:700, fontSize:13, fontFamily:"'DM Sans',monospace" };
  const headCell = { textAlign:"right", padding:"7px 8px", fontSize:10, fontWeight:800, color:"#64748b", textTransform:"uppercase", letterSpacing:".04em", whiteSpace:"nowrap" };
  const pctBadge = (ats, total) => {
    if (total <= 0) return null;
    const pct = Math.round((ats / total) * 100);
    const color = pct <= 15 ? "#ef4444" : pct <= 30 ? "#f59e0b" : "#34d399";
    return <span style={{ fontSize:10, fontWeight:800, color, marginLeft:4 }}>({pct}%)</span>;
  };

  return (
    <div style={{ paddingBottom:16 }}>
      {/* Global Summary Row */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(2, 1fr)", gap:8, marginBottom:16 }}>
        {[
          { label:"Total Stock", val:gTotals.totalStock, color:"#e2e8f0", icon:"📦" },
          { label:"Warehouse", val:gTotals.wh, color:"#a78bfa", icon:"🏭" },
          { label:"Overseas", val:gTotals.incoming, color:"#fbbf24", icon:"🚢" },
          { label:"Total Committed", val:gTotals.committed, color:"#f87171", icon:"📋" },
          { label:"Comm (WH)", val:gTotals.commWh, color:"#fb923c", icon:"🏭" },
          { label:"Comm (OS)", val:gTotals.commOs, color:"#c084fc", icon:"🚢" },
          { label:"ATS", val:gTotals.ats, color:"#34d399", icon:"✅" },
        ].map((s, i) => (
          <div key={s.label} style={{
            background:"linear-gradient(135deg,rgba(30,41,59,.9),rgba(15,23,42,.9))",
            border:"1px solid rgba(255,255,255,.1)", borderRadius:12, padding:"12px 10px", textAlign:"center",
            ...(i === 6 ? { gridColumn:"span 2" } : {})
          }}>
            <div style={{ fontSize:10, marginBottom:2 }}>{s.icon}</div>
            <div style={{ fontSize:18, fontWeight:800, color:s.color }}>{s.val.toLocaleString()}</div>
            <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Mode Toggle */}
      <div style={{ display:"flex", background:"linear-gradient(135deg,rgba(30,41,59,.9),rgba(15,23,42,.9))", borderRadius:12, border:"1px solid rgba(255,255,255,.1)", overflow:"hidden", marginBottom:12 }}>
        {[{ key:"color", label:"🎨 By Color", desc:"White / Black / All Shades of Blue / Solids / Fancies" }, { key:"fabric", label:"🧵 By Fabric", desc:"Fabric code breakdown" }].map(v => (
          <button key={v.key} onClick={() => { setMode(v.key); setExpandedBrand({}); }} style={{
            flex:1, padding:"12px 16px", border:"none", cursor:"pointer", transition:"all .15s", textAlign:"center",
            background: mode === v.key ? "rgba(129,140,248,.2)" : "transparent",
            borderBottom: mode === v.key ? "2px solid #818cf8" : "2px solid transparent"
          }}>
            <div style={{ fontSize:13, fontWeight:800, color: mode === v.key ? "#e2e8f0" : "#64748b" }}>{v.label}</div>
            <div style={{ fontSize:10, color: mode === v.key ? "#94a3b8" : "#475569", marginTop:2 }}>{v.desc}</div>
          </button>
        ))}
      </div>

      {/* Search + Sort */}
      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
        <div style={{ flex:1, minWidth:180, position:"relative" }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:14 }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter brands..."
            style={{ width:"100%", padding:"10px 14px 10px 34px", background:"rgba(255,255,255,.06)", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, color:"#e2e8f0", fontSize:13, outline:"none", boxSizing:"border-box" }} />
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          style={{ padding:"10px 12px", background:"rgba(255,255,255,.06)", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, color:"#e2e8f0", fontSize:12, fontWeight:600, outline:"none" }}>
          <option value="total-desc">Total Stock ↓</option>
          <option value="total-asc">Total Stock ↑</option>
          <option value="ats-desc">ATS ↓</option>
          <option value="ats-asc">ATS ↑</option>
          <option value="wh-desc">Warehouse ↓</option>
          <option value="incoming-desc">Overseas ↓</option>
          <option value="committed-desc">Committed ↓</option>
          <option value="name-asc">Name A-Z</option>
        </select>
      </div>

      {/* Brand Cards */}
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.map(b => {
          const isOpen = !!expandedBrand[b.brand];
          const t = b.totals;
          const atsPct = t.totalStock > 0 ? Math.round((t.committed / t.totalStock) * 100) : 0;

          return (
            <div key={b.brand} style={{ background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14, overflow:"hidden" }}>
              {/* Brand Header */}
              <div onClick={() => setExpandedBrand(prev => ({...prev, [b.brand]: !prev[b.brand]}))}
                style={{ padding:"14px 16px", cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ fontSize:14, transition:"transform 0.2s", transform:`rotate(${isOpen ? "90" : "0"}deg)`, flexShrink:0, color:"#64748b" }}>▶</div>
                <img src={b.logo} alt={b.fullName} style={{ height:26, maxWidth:80, objectFit:"contain", borderRadius:5, flexShrink:0 }} onError={e => { e.target.style.display = "none"; }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:800, fontSize:15, color:"#e2e8f0" }}>{b.fullName}</div>
                  <div style={{ fontSize:11, color:"#64748b", marginTop:1 }}>
                    {t.skus} styles
                  </div>
                </div>
                <div style={{ display:"flex", gap:16, alignItems:"center", flexShrink:0 }}>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#a78bfa" }}>{t.wh.toLocaleString()}</div>
                    <div style={{ fontSize:8, color:"#64748b" }}>WH</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#fbbf24" }}>{t.incoming.toLocaleString()}</div>
                    <div style={{ fontSize:8, color:"#64748b" }}>OVERSEAS</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:16, fontWeight:800, color:"#34d399" }}>{t.ats.toLocaleString()}</div>
                    <div style={{ fontSize:8, color:"#64748b" }}>ATS</div>
                  </div>
                </div>
              </div>

              {/* Expanded: Breakdown Table */}
              {isOpen && (() => {
                // Build rows based on mode
                const rows = mode === "color"
                  ? COLOR_CATS.map(c => {
                      const cc = b.colors[c];
                      if (cc.totalStock === 0 && cc.ats === 0) return null;
                      return { key: c, label: COLOR_CAT_LABELS[c], icon: COLOR_CAT_EMOJI[c], ...cc };
                    }).filter(Boolean)
                  : Object.values(b.fabrics)
                      .filter(f => f.totalStock > 0 || f.ats !== 0)
                      .sort((a, b) => b.totalStock - a.totalStock)
                      .map(f => ({ key: f.code, label: f.description, icon: f.code, isFabric: true, ...f }));

                return (
                <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", background:"rgba(0,0,0,.15)", overflowX:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse", minWidth:680 }}>
                    <thead>
                      <tr style={{ borderBottom:"2px solid rgba(255,255,255,.1)" }}>
                        <th style={{ ...headCell, textAlign:"left", paddingLeft:16 }}>{mode === "color" ? "Color" : "Fabrication"}</th>
                        <th style={headCell}>Total Stock</th>
                        <th style={headCell}>Warehouse</th>
                        <th style={headCell}>Overseas</th>
                        <th style={headCell}>Comm (WH)</th>
                        <th style={headCell}>Comm (OS)</th>
                        <th style={headCell}>Total Comm</th>
                        <th style={headCell}>ATS</th>
                        <th style={headCell}>Sell-Thru %</th>
                        <th style={headCell}>Styles</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(r => {
                        const sp = r.totalStock > 0 ? Math.round((r.committed / r.totalStock) * 100) : 0;
                        const spColor = sp >= 80 ? "#ef4444" : sp >= 60 ? "#f59e0b" : "#34d399";
                        return (
                          <tr key={r.key} style={{ borderBottom:"1px solid rgba(255,255,255,.05)" }}>
                            <td style={{ padding:"8px 8px 8px 16px" }}>
                              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                {r.isFabric
                                  ? <span style={{ fontSize:10, fontWeight:800, color:"#818cf8", background:"rgba(129,140,248,.15)", padding:"2px 6px", borderRadius:4, fontFamily:"monospace" }}>{r.icon}</span>
                                  : <span style={{ fontSize:14 }}>{r.icon}</span>
                                }
                                <span style={{ fontSize:12, fontWeight:700, color:"#e2e8f0", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:180 }} title={r.label}>{r.label}</span>
                              </div>
                            </td>
                            <td style={{ ...numCell, color:"#e2e8f0" }}>{r.totalStock.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#a78bfa" }}>{r.wh.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#fbbf24" }}>{r.incoming.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#fb923c" }}>{r.commWh.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#c084fc" }}>{r.commOs.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#f87171" }}>{r.committed.toLocaleString()}</td>
                            <td style={{ ...numCell, color:"#34d399" }}>{r.ats.toLocaleString()}</td>
                            <td style={{ ...numCell }}>
                              <span style={{ fontSize:12, fontWeight:800, color:spColor, background: sp >= 80 ? "rgba(239,68,68,.12)" : sp >= 60 ? "rgba(245,158,11,.12)" : "rgba(52,211,153,.12)", padding:"3px 8px", borderRadius:6 }}>{sp}%</span>
                            </td>
                            <td style={{ ...numCell, color:"#94a3b8" }}>{r.skus}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr style={{ borderTop:"2px solid rgba(255,255,255,.1)" }}>
                        <td style={{ padding:"10px 8px 10px 16px", fontSize:12, fontWeight:800, color:"#94a3b8" }}>TOTAL</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#e2e8f0" }}>{t.totalStock.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#a78bfa" }}>{t.wh.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#fbbf24" }}>{t.incoming.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#fb923c" }}>{t.commWh.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#c084fc" }}>{t.commOs.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#f87171" }}>{t.committed.toLocaleString()}</td>
                        <td style={{ ...numCell, fontWeight:800, color:"#34d399" }}>{t.ats.toLocaleString()}</td>
                        <td style={{ ...numCell }}>
                          <span style={{ fontSize:12, fontWeight:800, color: atsPct >= 80 ? "#ef4444" : atsPct >= 60 ? "#f59e0b" : "#34d399", background: atsPct >= 80 ? "rgba(239,68,68,.12)" : atsPct >= 60 ? "rgba(245,158,11,.12)" : "rgba(52,211,153,.12)", padding:"3px 8px", borderRadius:6 }}>{atsPct}%</span>
                        </td>
                        <td style={{ ...numCell, fontWeight:800, color:"#94a3b8" }}>{t.skus}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                );
              })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// PRODUCTION RECAP VIEW
// ═══════════════════════════════════════════
// Transit time from ex-factory to US warehouse arrival for a lot with no port
// date (David, Oct 20 2026; was 45 / 55): 55 days for shirts and every other
// category, 60 for pants, and 60 for any style on a Pinnacle (PC) production
// order. Same rule as the web platform's _transitDaysFor and the API. Style code
// or brand can both feed isPants(); passing brand helps it disambiguate.
const FOB_WAREHOUSE_DAYS_SHIRTS = 55;
const FOB_WAREHOUSE_DAYS_PANTS  = 60;
const FOB_WAREHOUSE_DAYS_PINNACLE = 60;
// Kept as a no-arg back-compat alias for older callers that don't have style/brand;
// defaults to shirts since most items are shirts and that's the legacy behavior.
const FOB_WAREHOUSE_DAYS = FOB_WAREHOUSE_DAYS_SHIRTS;
function getProdArrival(etd, style, brandAbbr, production) {
  if (!etd) return null;
  const transitDays = String(production || "").trim().toUpperCase().startsWith("PC")
    ? FOB_WAREHOUSE_DAYS_PINNACLE
    : (style && isPants(style, brandAbbr))
      ? FOB_WAREHOUSE_DAYS_PANTS
      : FOB_WAREHOUSE_DAYS_SHIRTS;
  const d = new Date(etd.getTime());
  d.setDate(d.getDate() + transitDays);
  return d;
}
// Timezone-safe ledger date parser.
// Backend returns plain ISO strings like "2026-04-20". `new Date("2026-04-20")`
// parses that as midnight UTC, which renders as the PREVIOUS calendar day in
// any timezone west of UTC (EST, PST, etc). This parses YYYY-MM-DD as LOCAL
// midnight so the displayed date matches the ledger 1:1 in every timezone.
function parseLedgerDate(raw) {
  if (!raw) return null;
  const s = String(raw);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
function fmtDateShort(d) {
  if (!d || !(d instanceof Date) || isNaN(d)) return "—";
  return d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"2-digit" });
}

function ProductionRecapView({ productionData, openOrdersData, styleOverrides, inventory, onStyleClick }) {
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState("etd-asc");
  const [expanded, setExpanded] = useState({});
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "producing" | "transit" | "arrived" | "noetd"

  // Find inventory item by base style and open the detail modal
  const handleStyleClick = useCallback((baseStyle) => {
    if (!inventory?.length || !onStyleClick) return;
    const match = inventory.find(i => (i.sku || "").toUpperCase().split("-")[0] === baseStyle.toUpperCase());
    if (match) onStyleClick(match);
  }, [inventory, onStyleClick]);

  // Status resolver — used for both filtering and display
  const getStatus = useCallback((g) => {
    const now = new Date();
    if (g.etds.length === 0) return { key:"noetd", label:"NO ETD", emoji:"❓", bg:"#fef2f2", color:"#dc2626" };
    // Each line's own arrival (port date, else ETD + transit by category and factory).
    const arrs = g.lines.map(l => l.arrival).filter(Boolean);
    const latestArr = arrs.length ? new Date(Math.max(...arrs.map(d => d.getTime()))) : null;
    const etdMin = new Date(Math.min(...g.etds.map(d => d.getTime())));
    if (latestArr && latestArr < now) return { key:"arrived", label:"ARRIVED", emoji:"✅", bg:"#d1fae5", color:"#065f46" };
    if (etdMin < now) return { key:"transit", label:"IN TRANSIT", emoji:"🚢", bg:"#fef3c7", color:"#92400e" };
    return { key:"producing", label:"PRODUCING", emoji:"🏭", bg:"#dbeafe", color:"#1e40af" };
  }, []);

  // Group production data by production PO
  const groups = useMemo(() => {
    const g = {};
    productionData.forEach(p => {
      const key = p.production || "(No Production #)";
      if (!g[key]) g[key] = { production: key, poName: p.poName || "", lines: [], totalUnits: 0, styles: new Set(), etds: [], brands: new Set() };
      g[key].lines.push(p);
      g[key].totalUnits += p.units || 0;
      g[key].styles.add(p.style);
      if (p.brand) g[key].brands.add(p.brand);
      if (p.etd) g[key].etds.push(p.etd);
      if (p.poName && !g[key].poName) g[key].poName = p.poName;
    });
    return g;
  }, [productionData]);

  // Filter and sort
  const groupList = useMemo(() => {
    let list = Object.values(groups);

    // Status filter
    if (statusFilter !== "all") {
      list = list.filter(g => getStatus(g).key === statusFilter);
    }

    if (search) {
      const s = search.toLowerCase();
      list = list.filter(g =>
        g.production.toLowerCase().includes(s) ||
        g.poName.toLowerCase().includes(s) ||
        [...g.brands].some(b => b.toLowerCase().includes(s)) ||
        g.lines.some(l => l.style.toLowerCase().includes(s)) ||
        g.lines.some(l => {
          if (!openOrdersData?.length) return false;
          return openOrdersData.filter(o => {
            const oBase = (o.style || o.baseStyle || "").toUpperCase().split("-")[0];
            return oBase === l.style && (o.openQty || o.open_qty || 0) > 0;
          }).some(o => (o.orderNo || o.po_number || "").toLowerCase().includes(s) || (o.customerFull || o.customer || "").toLowerCase().includes(s));
        })
      );
    }
    const [sortKey, sortDir] = sortMode.split("-");
    list.sort((a, b) => {
      let va, vb;
      if (sortKey === "units") { va = a.totalUnits; vb = b.totalUnits; }
      else if (sortKey === "etd") {
        va = a.etds.length ? Math.min(...a.etds.map(d => d.getTime())) : Infinity;
        vb = b.etds.length ? Math.min(...b.etds.map(d => d.getTime())) : Infinity;
      } else if (sortKey === "name") {
        va = (a.poName || a.production).toLowerCase();
        vb = (b.poName || b.production).toLowerCase();
        return sortDir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
      } else if (sortKey === "styles") { va = a.styles.size; vb = b.styles.size; }
      else { va = a.totalUnits; vb = b.totalUnits; }
      return sortDir === "asc" ? va - vb : vb - va;
    });
    return list;
  }, [groups, search, sortMode, openOrdersData, statusFilter, getStatus]);

  // Status counts (from unfiltered groups, for pill badges)
  const statusCounts = useMemo(() => {
    const counts = { all:0, producing:0, transit:0, arrived:0, noetd:0 };
    Object.values(groups).forEach(g => {
      counts.all++;
      counts[getStatus(g).key]++;
    });
    return counts;
  }, [groups, getStatus]);

  // Summary stats
  const totalPOs = groupList.length;
  const totalLines = groupList.reduce((s, g) => s + g.lines.length, 0);
  const totalUnits = groupList.reduce((s, g) => s + g.totalUnits, 0);
  const allStyles = new Set(); groupList.forEach(g => g.styles.forEach(s => allStyles.add(s)));
  const allBrands = new Set(); groupList.forEach(g => g.brands.forEach(b => allBrands.add(b)));
  const allEtds = []; groupList.forEach(g => g.etds.forEach(d => allEtds.push(d)));
  const earliestEtd = allEtds.length ? new Date(Math.min(...allEtds.map(d => d.getTime()))) : null;
  const latestEtd = allEtds.length ? new Date(Math.max(...allEtds.map(d => d.getTime()))) : null;

  const toggleGroup = (prod) => setExpanded(prev => ({ ...prev, [prod]: !prev[prod] }));
  const expandAll = () => {
    const all = {};
    groupList.forEach(g => { all[g.production] = true; });
    setExpanded(all);
  };
  const collapseAll = () => setExpanded({});

  const getLinkedPOs = (style) => {
    if (!openOrdersData?.length) return [];
    return openOrdersData.filter(o => {
      const oBase = (o.style || o.baseStyle || "").toUpperCase().split("-")[0];
      return oBase === style && ((o.openQty || o.open_qty || 0) > 0 || (parseInt(o.pickQty) || 0) > 0);
    });
  };

  if (productionData.length === 0) {
    return (
      <div style={{ textAlign:"center", padding:80, color:"#64748b" }}>
        <p style={{ fontSize:56, marginBottom:16 }}>🏭</p>
        <p style={{ fontSize:20, fontWeight:700, color:"#e2e8f0", marginBottom:8 }}>No Production Data</p>
        <p style={{ fontSize:14, color:"#94a3b8" }}>Production data is loading or unavailable</p>
      </div>
    );
  }

  const statCardStyle = { background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14, padding:"16px 12px", textAlign:"center" };

  return (
    <div style={{ paddingBottom:16 }}>
      {/* Summary Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:10, marginBottom:16 }}>
        <div style={statCardStyle}>
          <div style={{ fontSize:26, fontWeight:800, color:"#0891b2" }}>{totalPOs}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Production POs{search ? " (filtered)" : ""}</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:26, fontWeight:800, color:"#7c3aed" }}>{totalLines}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Lines</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:26, fontWeight:800, color:"#059669" }}>{totalUnits.toLocaleString()}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Total Units</div>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:10, marginBottom:20 }}>
        <div style={statCardStyle}>
          <div style={{ fontSize:26, fontWeight:800, color:"#d97706" }}>{allStyles.size}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Unique Styles</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:26, fontWeight:800, color:"#dc2626" }}>{allBrands.size}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Brands</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:14, fontWeight:800, color:"#e2e8f0" }}>{fmtDateShort(earliestEtd)}</div>
          <div style={{ fontSize:9, color:"#64748b", margin:"1px 0" }}>to</div>
          <div style={{ fontSize:14, fontWeight:800, color:"#e2e8f0" }}>{fmtDateShort(latestEtd)}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase", marginTop:2 }}>ETD Range</div>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div style={{ display:"flex", gap:6, marginBottom:12, flexWrap:"wrap" }}>
        {[
          { key:"all", label:"All", emoji:"📦", color:"#818cf8" },
          { key:"producing", label:"Producing", emoji:"🏭", color:"#3b82f6" },
          { key:"transit", label:"In Transit", emoji:"🚢", color:"#f59e0b" },
          { key:"arrived", label:"Arrived", emoji:"✅", color:"#10b981" },
          { key:"noetd", label:"No ETD", emoji:"❓", color:"#ef4444" },
        ].map(f => {
          const count = statusCounts[f.key];
          const active = statusFilter === f.key;
          return (
            <button key={f.key} onClick={() => setStatusFilter(f.key)} style={{
              display:"flex", alignItems:"center", gap:5, padding:"7px 12px", borderRadius:10, fontSize:12, fontWeight:700,
              border: active ? `2px solid ${f.color}` : "2px solid rgba(255,255,255,.1)",
              background: active ? `${f.color}22` : "rgba(255,255,255,.04)",
              color: active ? f.color : "#94a3b8",
              cursor:"pointer", transition:"all .15s", whiteSpace:"nowrap"
            }}>
              <span style={{ fontSize:13 }}>{f.emoji}</span>
              {f.label}
              <span style={{
                fontSize:10, fontWeight:800, padding:"1px 6px", borderRadius:6, marginLeft:2,
                background: active ? `${f.color}33` : "rgba(255,255,255,.08)",
                color: active ? f.color : "#64748b"
              }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search + Sort + Actions */}
      <div style={{ background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14, padding:14, marginBottom:16 }}>
        <div style={{ position:"relative", marginBottom:10 }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16 }}>🔍</span>
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search PO #, production #, brand, style..."
            style={{ width:"100%", padding:"11px 14px 11px 38px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:14, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", boxSizing:"border-box" }}
          />
        </div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
          <select value={sortMode} onChange={e => setSortMode(e.target.value)}
            style={{ flex:1, minWidth:140, padding:"9px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:12, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", cursor:"pointer" }}>
            <option value="units-desc">Most Units</option>
            <option value="units-asc">Fewest Units</option>
            <option value="styles-desc">Most Styles</option>
            <option value="etd-asc">Earliest ETD</option>
            <option value="etd-desc">Latest ETD</option>
            <option value="name-asc">Name A-Z</option>
          </select>
          <button onClick={expandAll} style={{ padding:"9px 14px", background:"rgba(255,255,255,.08)", border:"1px solid rgba(255,255,255,.1)", borderRadius:10, fontSize:11, fontWeight:700, color:"#94a3b8", cursor:"pointer" }}>Expand All</button>
          <button onClick={collapseAll} style={{ padding:"9px 14px", background:"rgba(255,255,255,.08)", border:"1px solid rgba(255,255,255,.1)", borderRadius:10, fontSize:11, fontWeight:700, color:"#94a3b8", cursor:"pointer" }}>Collapse</button>
        </div>
      </div>

      {/* Production PO Groups */}
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {groupList.length === 0 ? (
          <div style={{ background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14, padding:48, textAlign:"center" }}>
            <p style={{ fontSize:48, marginBottom:16 }}>🔍</p>
            <p style={{ fontSize:18, fontWeight:700, color:"#e2e8f0" }}>No production found</p>
            <p style={{ fontSize:14, color:"#94a3b8" }}>Try adjusting your {statusFilter !== "all" ? "status filter or " : ""}search terms</p>
            {statusFilter !== "all" && (
              <button onClick={() => setStatusFilter("all")} style={{ marginTop:12, background:"rgba(129,140,248,.15)", color:"#818cf8", border:"1px solid rgba(129,140,248,.3)", padding:"8px 20px", borderRadius:10, fontWeight:700, fontSize:13, cursor:"pointer" }}>
                Show All Statuses
              </button>
            )}
          </div>
        ) : groupList.map(g => {
          const isOpen = !!expanded[g.production];
          const status = getStatus(g);
          const brandList = [...g.brands];
          const etdMin = g.etds.length ? new Date(Math.min(...g.etds.map(d => d.getTime()))) : null;
          const etdMax = g.etds.length ? new Date(Math.max(...g.etds.map(d => d.getTime()))) : null;
          const etdRange = etdMin ? (etdMin.getTime() === etdMax.getTime() ? fmtDateShort(etdMin) : `${fmtDateShort(etdMin)} → ${fmtDateShort(etdMax)}`) : "No ETD";
          const sortedLines = [...g.lines].sort((a, b) => (b.units || 0) - (a.units || 0));

          return (
            <div key={g.production} style={{ background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14, overflow:"hidden", borderLeft:`4px solid ${g.etds.length === 0 ? "#fecaca" : "#67e8f9"}` }}>
              {/* Header row - clickable */}
              <div onClick={() => toggleGroup(g.production)} style={{ padding:"14px 16px", cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ fontSize:16, transition:"transform 0.2s", transform:`rotate(${isOpen ? "90" : "0"}deg)`, flexShrink:0, color:"#94a3b8" }}>▶</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginBottom:4 }}>
                    <span style={{ fontWeight:800, fontSize:14, color:"#e2e8f0", fontFamily:"monospace" }}>{g.production}</span>
                    {g.poName && <span style={{ fontWeight:600, fontSize:12, color:"#94a3b8" }}>— {g.poName}</span>}
                    <span style={{ fontSize:10, fontWeight:700, background:status.bg, color:status.color, padding:"2px 8px", borderRadius:6 }}>{status.emoji} {status.label}</span>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", fontSize:11, color:"#64748b" }}>
                    {brandList.map(b => (
                      <span key={b} style={{ fontWeight:700, background:"rgba(99,102,241,.15)", color:"#818cf8", padding:"1px 8px", borderRadius:4, fontSize:10 }}>{b}</span>
                    ))}
                    <span>📦 <strong style={{ color:"#e2e8f0" }}>{g.styles.size}</strong> styles</span>
                    <span>📅 {etdRange}</span>
                  </div>
                </div>
                <div style={{ textAlign:"right", flexShrink:0 }}>
                  <div style={{ fontSize:20, fontWeight:800, color:"#0891b2" }}>{g.totalUnits.toLocaleString()}</div>
                  <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>units</div>
                </div>
              </div>

              {/* Expanded detail */}
              {isOpen && (
                <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", padding:"12px 12px 8px", background:"rgba(0,0,0,.15)" }}>
                  {sortedLines.map((l, li) => {
                    const arrival = l.arrival || null;
                    const custPOs = getLinkedPOs(l.style);
                    // Same photo lookup as every other phone image: full SKU first, then base,
                    // with the cache-buster (Sep 10 2026).
                    const imgUrl = getImageUrl({ sku: l.style, brand_abbr: l.brand || "" }, styleOverrides);
                    return (
                      <div key={`${l.style}-${li}`} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 4px", borderBottom: li < sortedLines.length - 1 ? "1px solid rgba(255,255,255,.06)" : "none" }}>
                        <img src={imgUrl} alt={l.style} style={{ width:40, height:40, objectFit:"cover", borderRadius:8, border:"1px solid rgba(255,255,255,.1)", flexShrink:0 }}
                          onError={e => { e.target.style.display = "none"; }} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div onClick={(e) => { e.stopPropagation(); handleStyleClick(l.style); }} style={{ fontWeight:700, fontFamily:"monospace", color:"#818cf8", fontSize:13, cursor:"pointer", textDecoration:"underline", textDecorationStyle:"dotted", textUnderlineOffset:3 }}>{l.style}</div>
                          <div style={{ fontSize:11, color:"#64748b", display:"flex", gap:8, flexWrap:"wrap", marginTop:2 }}>
                            <span>{l.brand}</span>
                            <span>ETD: {l.etd ? fmtDateShort(l.etd) : "—"}</span>
                            <span>Arrival: {arrival ? fmtDateShort(arrival) : "—"}</span>
                          </div>
                          {custPOs.length > 0 && (
                            <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:4 }}>
                              {custPOs.slice(0, 4).map((o, oi) => {
                                const poNum = o.orderNo || o.po_number || "PO";
                                const isPipeline = o.isPipeline || o.is_pipeline;
                                const isOnPick = (parseInt(o.pickQty) || 0) > 0;
                                return (
                                  <span key={oi} style={{ fontSize:9, fontWeight:700, background: isOnPick ? "#f3e8ff" : isPipeline ? "#fef3c7" : "#f0fdf4", color: isOnPick ? "#7c3aed" : isPipeline ? "#92400e" : "#16a34a", padding:"2px 6px", borderRadius:4, fontFamily:"monospace", border: isOnPick ? "1px solid #ddd6fe" : "none" }}>
                                    {poNum}{isPipeline ? " B" : ""}{isOnPick ? " 🎟️" : ""}
                                  </span>
                                );
                              })}
                              {custPOs.length > 4 && <span style={{ fontSize:9, color:"#94a3b8", fontWeight:600 }}>+{custPOs.length - 4} more</span>}
                            </div>
                          )}
                        </div>
                        <div style={{ textAlign:"right", flexShrink:0 }}>
                          <div style={{ fontWeight:700, color:"#e2e8f0", fontSize:14 }}>{(l.units || 0).toLocaleString()}</div>
                        </div>
                      </div>
                    );
                  })}
                  {/* Footer */}
                  <div style={{ marginTop:8, paddingTop:8, borderTop:"1px solid rgba(255,255,255,.08)", display:"flex", gap:12, fontSize:10, color:"#64748b", flexWrap:"wrap" }}>
                    <span>🏭 <strong>{g.production}</strong></span>
                    {g.poName && <span>📋 {g.poName}</span>}
                    <span>📦 <strong>{g.totalUnits.toLocaleString()}</strong> units · <strong>{g.styles.size}</strong> styles</span>
                    <span>📅 {etdRange}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// PRODUCTION CALENDAR VIEW
// ═══════════════════════════════════════════
// Overseas production on a calendar (David, Oct 29 2026), laid out like the
// open-order phone app's calendar: Day / Week / Month / Year. The switch on top
// puts every production line on its arrival date or on its ex-factory date, and
// the dropdown keeps one factory: the first two letters of the production #,
// read the way the API's _factory_label reads them. Tap a day for the
// production orders on it, tap an order for its styles. Arrival is the same
// per-line date the rest of the phone uses: port date + 10 when the ledger has
// a port date, else ex-factory + 55 days (60 for pants and Pinnacle). A line
// with no date (FOB "be ready", or no ETD yet) cannot sit on a day, so the
// screen counts it apart under the calendar.
const FACTORY_NAMES = { TF:"Top Find", NB:"Yuxiu", PC:"Pinnacle", DP:"David Peng", FR:"Frank", NK:"Najmul" };   // the API's FACTORY_NAMES
const EMPTY_CAL_VIEW = { field:"arrival", factory:"", mode:"month", anchor:null };   // anchor null = today
function factoryOf(production) {
  const ref = String(production || "").trim().toUpperCase();
  return /^[A-Z]{2}/.test(ref) ? ref.slice(0, 2) : "";
}
function factoryName(code) { return code && code !== "-" ? (FACTORY_NAMES[code] || code) : "No factory code"; }
function _calKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function _calUnits(n) {
  if (n >= 999500) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 9950) return Math.round(n / 1e3) + "K";
  if (n >= 1000) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

function ProductionCalendarView({ productionData, openOrdersData, styleOverrides, inventory, onStyleClick, value = EMPTY_CAL_VIEW, onChange }) {
  const { field, mode } = value;
  const etd = field === "etd";
  const anchor = value.anchor || new Date();
  const [selDay, setSelDay] = useState(null);
  const [open, setOpen] = useState({});
  const detailRef = useRef(null);
  const set = patch => onChange(v => ({ ...v, ...patch }));
  const AC = "#a78bfa";                      // the tab's colour: today, the picked day, the mode pill
  const UC = etd ? "#fbbf24" : "#22d3ee";    // units: amber by ex-factory, cyan by arrival
  const todayKey = _calKey(new Date());

  // factories on the ledger, biggest first ("-" = a production # with no factory code)
  const factories = useMemo(() => {
    const u = {};
    productionData.forEach(p => { const f = factoryOf(p.production) || "-"; u[f] = (u[f] || 0) + (p.units || 0); });
    return Object.keys(u).sort((a, b) => u[b] - u[a]);
  }, [productionData]);
  // a factory that left the ledger reads as All factories
  const factory = factories.includes(value.factory) ? value.factory : "";

  // units per day, and per production order within the day
  const cal = useMemo(() => {
    const byDay = {}, perProd = {};
    let undated = 0, undatedLines = 0;
    productionData.forEach(p => {
      if (factory && (factoryOf(p.production) || "-") !== factory) return;
      const prod = p.production || "(No Production #)";
      const u = p.units || 0;
      perProd[prod] = (perProd[prod] || 0) + u;
      const d = etd ? p.etd : p.arrival;
      if (!d) { undated += u; undatedLines++; return; }
      const key = _calKey(d);
      const day = byDay[key] || (byDay[key] = { units:0, prods:{} });
      const g = day.prods[prod] || (day.prods[prod] = { production:prod, poName:"", units:0, lines:[], brands:new Set() });
      day.units += u;
      g.units += u;
      g.lines.push(p);
      if (p.brand) g.brands.add(p.brand);
      if (!g.poName && p.poName) g.poName = p.poName;
    });
    return { byDay, perProd, undated, undatedLines };
  }, [productionData, factory, etd]);

  // open customer orders by base style (the Production tab's linked-PO rule)
  const ordersByStyle = useMemo(() => {
    const m = {};
    (openOrdersData || []).forEach(o => {
      if (!((o.openQty || o.open_qty || 0) > 0 || (parseInt(o.pickQty) || 0) > 0)) return;
      const b = (o.style || o.baseStyle || "").toUpperCase().split("-")[0];
      (m[b] || (m[b] = [])).push(o);
    });
    return m;
  }, [openOrdersData]);

  const handleStyleClick = useCallback((baseStyle) => {
    if (!inventory?.length || !onStyleClick) return;
    const match = inventory.find(i => (i.sku || "").toUpperCase().split("-")[0] === baseStyle.toUpperCase());
    if (match) onStyleClick(match);
  }, [inventory, onStyleClick]);

  // the day's list opens under the calendar, so bring it into view
  useEffect(() => {
    if (selDay && detailRef.current) detailRef.current.scrollIntoView({ behavior:"smooth", block:"start" });
  }, [selDay]);

  if (productionData.length === 0) {
    return (
      <div style={{ textAlign:"center", padding:80, color:"#64748b" }}>
        <p style={{ fontSize:56, marginBottom:16 }}>📅</p>
        <p style={{ fontSize:20, fontWeight:700, color:"#e2e8f0", marginBottom:8 }}>No Production Data</p>
        <p style={{ fontSize:14, color:"#94a3b8" }}>Production data is loading or unavailable</p>
      </div>
    );
  }

  const y = anchor.getFullYear(), m = anchor.getMonth(), d0 = anchor.getDate();
  const weekStart = new Date(y, m, d0 - anchor.getDay());
  const go = dir => {
    set({ anchor: mode === "month" ? new Date(y, m + dir, 1) : new Date(y, m, d0 + (mode === "week" ? 7 : 1) * dir) });
    setSelDay(null);
  };
  const setMode = md => { set({ mode:md }); setSelDay(null); };
  const tapDay = key => setSelDay(s => (s === key ? null : key));
  const sum = keys => {
    let units = 0;
    const prods = new Set();
    keys.forEach(k => { const dd = cal.byDay[k]; if (dd) { units += dd.units; Object.keys(dd.prods).forEach(p => prods.add(p)); } });
    return { units, prods:prods.size };
  };
  const nOrders = n => `${n.toLocaleString()} production order${n === 1 ? "" : "s"}`;
  const verb = etd ? "leaving the factory" : "landing";
  const card = { background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14 };
  const totalsRow = t => (
    <div style={{ fontSize:11, fontWeight:700, color:"#94a3b8", padding:"2px 4px 8px", display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
      <span><strong style={{ color:UC }}>{t.units.toLocaleString()}</strong> units {verb}</span>
      <span>{nOrders(t.prods)}</span>
    </div>
  );

  const renderMonth = () => {
    const first = new Date(y, m, 1).getDay();
    const cells = Array.from({ length:42 }, (_, i) => new Date(y, m, 1 - first + i));
    const daysIn = new Date(y, m + 1, 0).getDate();
    return (
      <div style={{ ...card, padding:8 }}>
        {totalsRow(sum(Array.from({ length:daysIn }, (_, i) => _calKey(new Date(y, m, i + 1)))))}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:2 }}>
          {["S","M","T","W","T","F","S"].map((w, i) => (
            <div key={i} style={{ textAlign:"center", fontSize:10, fontWeight:700, color:"#64748b", padding:"4px 0" }}>{w}</div>
          ))}
          {cells.map(d => {
            const key = _calKey(d);
            const dd = cal.byDay[key];
            const isToday = key === todayKey, isSel = key === selDay;
            return (
              <div key={key} onClick={dd ? () => tapDay(key) : undefined} style={{
                aspectRatio:"1", borderRadius:8, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:2,
                border: isSel ? `1.5px solid ${AC}` : "1.5px solid transparent",
                background: isSel ? "rgba(167,139,250,.18)" : dd ? "rgba(255,255,255,.05)" : "transparent",
                opacity: d.getMonth() === m ? 1 : .3, cursor: dd ? "pointer" : "default"
              }}>
                <span style={isToday
                  ? { fontSize:11, fontWeight:800, color:"#fff", background:AC, width:22, height:22, borderRadius:"50%", display:"inline-flex", alignItems:"center", justifyContent:"center" }
                  : { fontSize:12, fontWeight:600, color:"#e2e8f0" }}>{d.getDate()}</span>
                {dd && <span style={{ fontSize:9, fontWeight:800, color:UC, lineHeight:1 }}>{_calUnits(dd.units)}</span>}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeek = () => {
    const days = Array.from({ length:7 }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i));
    return (
      <div style={{ ...card, padding:10 }}>
        {totalsRow(sum(days.map(_calKey)))}
        {days.map((d, i) => {
          const key = _calKey(d);
          const dd = cal.byDay[key];
          const isToday = key === todayKey, isSel = key === selDay;
          return (
            <div key={key} onClick={dd ? () => tapDay(key) : undefined} style={{
              display:"flex", alignItems:"center", gap:12, padding:"10px 8px", borderRadius:10,
              background: isSel || isToday ? "rgba(167,139,250,.14)" : "transparent",
              borderBottom: i < 6 ? "1px solid rgba(255,255,255,.06)" : "none", cursor: dd ? "pointer" : "default"
            }}>
              <div style={{ textAlign:"center", minWidth:38 }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>{d.toLocaleDateString("en-US", { weekday:"short" })}</div>
                <div style={{ fontSize:18, fontWeight:800, color: isToday ? AC : "#e2e8f0" }}>{d.getDate()}</div>
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                {dd ? <>
                  <div style={{ fontSize:15, fontWeight:800, color:UC }}>{dd.units.toLocaleString()} <span style={{ fontSize:11, fontWeight:600, color:"#94a3b8" }}>units</span></div>
                  <div style={{ fontSize:11, color:"#94a3b8" }}>{nOrders(Object.keys(dd.prods).length)}</div>
                </> : <div style={{ fontSize:12, color:"#64748b" }}>Nothing {verb}</div>}
              </div>
              {dd && <span style={{ color:"#64748b", fontSize:16 }}>›</span>}
            </div>
          );
        })}
      </div>
    );
  };

  // Year: from the current month on, like the open-order calendar's Year view;
  // earlier dates stay one tap away in the month view.
  const renderYear = () => {
    const now = new Date();
    const startIdx = now.getFullYear() * 12 + now.getMonth();
    const months = {};
    let earlier = 0;
    Object.entries(cal.byDay).forEach(([key, dd]) => {
      const idx = +key.slice(0, 4) * 12 + (+key.slice(5, 7) - 1);
      if (idx < startIdx) { earlier += dd.units; return; }
      const e = months[idx] || (months[idx] = { units:0, prods:new Set() });
      e.units += dd.units;
      Object.keys(dd.prods).forEach(p => e.prods.add(p));
    });
    const lastIdx = Math.max(startIdx + 11, ...Object.keys(months).map(Number));
    const rows = [];
    for (let i = startIdx; i <= lastIdx; i++) rows.push({ idx:i, units:0, prods:new Set(), ...months[i] });
    const all = new Set();
    rows.forEach(r => r.prods.forEach(p => all.add(p)));
    const max = Math.max(1, ...rows.map(r => r.units));
    return (
      <div style={{ ...card, padding:12 }}>
        {totalsRow({ units:rows.reduce((t, r) => t + r.units, 0), prods:all.size })}
        {rows.map(r => {
          const yy = Math.floor(r.idx / 12), mm = r.idx % 12;
          const isCur = r.idx === startIdx;
          const has = r.units > 0;
          return (
            <div key={r.idx} onClick={has ? () => { set({ mode:"month", anchor:new Date(yy, mm, 1) }); setSelDay(null); } : undefined} style={{
              display:"flex", alignItems:"center", gap:12, padding:"10px 8px", borderRadius:10,
              background: isCur ? "rgba(167,139,250,.12)" : "transparent",
              borderBottom:"1px solid rgba(255,255,255,.06)", cursor: has ? "pointer" : "default"
            }}>
              <div style={{ minWidth:40, textAlign:"center" }}>
                <div style={{ fontSize:13, fontWeight:800, color: isCur ? AC : "#e2e8f0" }}>{new Date(yy, mm, 1).toLocaleDateString("en-US", { month:"short" })}</div>
                <div style={{ fontSize:9, fontWeight:700, color:"#64748b" }}>{yy}</div>
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                {has ? <>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8 }}>
                    <span style={{ fontSize:14, fontWeight:800, color:UC }}>{r.units.toLocaleString()} <span style={{ fontSize:10, fontWeight:600, color:"#94a3b8" }}>units</span></span>
                    <span style={{ fontSize:11, color:"#94a3b8", whiteSpace:"nowrap" }}>{nOrders(r.prods.size)}</span>
                  </div>
                  <div style={{ height:4, background:"rgba(255,255,255,.08)", borderRadius:2, marginTop:6, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${Math.max(2, Math.round(r.units / max * 100))}%`, background:`linear-gradient(90deg,${AC},${UC})`, borderRadius:2 }} />
                  </div>
                </> : <div style={{ fontSize:12, color:"#64748b" }}>Nothing scheduled</div>}
              </div>
              {has && <span style={{ color:"#64748b", fontSize:16 }}>›</span>}
            </div>
          );
        })}
        <div style={{ fontSize:10, color:"#64748b", marginTop:8, lineHeight:1.5 }}>
          From this month on, by {etd ? "ex-factory" : "arrival"} date.{earlier > 0 ? ` ${earlier.toLocaleString()} units have earlier dates. The month view shows them.` : ""} Tap a month to open it.
        </div>
      </div>
    );
  };

  // One day: its production orders, biggest first; tap one for its styles.
  const renderDay = key => {
    const dd = cal.byDay[key];
    const [ky, km, kd] = key.split("-").map(Number);
    const label = new Date(ky, km - 1, kd).toLocaleDateString("en-US", { weekday:"long", month:"short", day:"numeric", year:"numeric" });
    if (!dd) {
      return (
        <div ref={detailRef} style={{ ...card, scrollMarginTop:90, marginTop:12, padding:"28px 16px", textAlign:"center" }}>
          <div style={{ fontSize:14, fontWeight:700, color:"#94a3b8" }}>Nothing {verb} this day</div>
          <div style={{ fontSize:12, color:"#64748b", marginTop:4 }}>{label}</div>
        </div>
      );
    }
    const list = Object.values(dd.prods).sort((a, b) => b.units - a.units);
    return (
      <div ref={detailRef} style={{ scrollMarginTop:90, marginTop:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", gap:10, margin:"0 2px 8px" }}>
          <div style={{ minWidth:0 }}>
            <div style={{ fontSize:11, fontWeight:800, color:UC, textTransform:"uppercase", letterSpacing:".05em" }}>{etd ? "🏭 Leaving the factory" : "🚢 Landing"}</div>
            <div style={{ fontSize:15, fontWeight:800, color:"#f1f5f9", marginTop:2 }}>{label}</div>
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:20, fontWeight:800, color:UC }}>{dd.units.toLocaleString()}</div>
            <div style={{ fontSize:10, fontWeight:700, color:"#64748b" }}>units · {nOrders(list.length)}</div>
          </div>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {list.map(g => {
            const ok = `${key}|${g.production}`;
            const isOpen = !!open[ok];
            const styles = new Set(g.lines.map(l => l.style)).size;
            const whole = cal.perProd[g.production] || g.units;
            const lines = [...g.lines].sort((a, b) => (b.units || 0) - (a.units || 0));
            return (
              <div key={g.production} style={{ ...card, overflow:"hidden", borderLeft:`4px solid ${UC}` }}>
                <div onClick={() => setOpen(o => ({ ...o, [ok]: !o[ok] }))} style={{ padding:"12px 14px", cursor:"pointer", display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ fontSize:14, transition:"transform 0.2s", transform:`rotate(${isOpen ? 90 : 0}deg)`, flexShrink:0, color:"#94a3b8" }}>▶</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"baseline", gap:6, flexWrap:"wrap", marginBottom:4 }}>
                      <span style={{ fontWeight:800, fontSize:14, color:"#e2e8f0", fontFamily:"monospace" }}>{g.production}</span>
                      {g.poName && <span style={{ fontWeight:600, fontSize:12, color:"#94a3b8" }}>{g.poName}</span>}
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", fontSize:11, color:"#64748b" }}>
                      <span style={{ fontWeight:700, background:"rgba(167,139,250,.15)", color:"#c4b5fd", padding:"1px 8px", borderRadius:4, fontSize:10 }}>🏭 {factoryName(factoryOf(g.production))}</span>
                      {[...g.brands].map(b => (
                        <span key={b} style={{ fontWeight:700, background:"rgba(99,102,241,.15)", color:"#818cf8", padding:"1px 8px", borderRadius:4, fontSize:10 }}>{b}</span>
                      ))}
                      <span>📦 <strong style={{ color:"#e2e8f0" }}>{styles}</strong> style{styles === 1 ? "" : "s"}</span>
                    </div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div style={{ fontSize:18, fontWeight:800, color:UC }}>{g.units.toLocaleString()}</div>
                    <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>units</div>
                  </div>
                </div>
                {isOpen && (
                  <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", padding:"8px 12px", background:"rgba(0,0,0,.15)" }}>
                    {lines.map((l, li) => {
                      const custPOs = ordersByStyle[l.style] || [];
                      const imgUrl = getImageUrl({ sku: l.style, brand_abbr: l.brand || "" }, styleOverrides);
                      return (
                        <div key={`${l.style}-${li}`} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 2px", borderBottom: li < lines.length - 1 ? "1px solid rgba(255,255,255,.06)" : "none" }}>
                          <img src={imgUrl} alt={l.style} style={{ width:40, height:40, objectFit:"cover", borderRadius:8, border:"1px solid rgba(255,255,255,.1)", flexShrink:0 }}
                            onError={e => { e.target.style.display = "none"; }} />
                          <div style={{ flex:1, minWidth:0 }}>
                            <div onClick={() => handleStyleClick(l.style)} style={{ fontWeight:700, fontFamily:"monospace", color:"#818cf8", fontSize:13, cursor:"pointer", textDecoration:"underline", textDecorationStyle:"dotted", textUnderlineOffset:3 }}>{l.style}</div>
                            <div style={{ fontSize:11, color:"#64748b", display:"flex", gap:8, flexWrap:"wrap", marginTop:2 }}>
                              {l.brand && <span>{l.brand}</span>}
                              <span>Ex-factory {fmtDateShort(l.etd)}</span>
                              <span>Arrival {fmtDateShort(l.arrival)}{l.port_dated ? " ⚓" : ""}</span>
                              {l.warehouse && <span>📍 {l.warehouse}</span>}
                              {l.shipmentNo && <span>Shipment {l.shipmentNo}</span>}
                            </div>
                            {custPOs.length > 0 && (
                              <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:4 }}>
                                {custPOs.slice(0, 4).map((o, oi) => {
                                  const poNum = o.orderNo || o.po_number || "PO";
                                  const isPipeline = o.isPipeline || o.is_pipeline;
                                  const isOnPick = (parseInt(o.pickQty) || 0) > 0;
                                  return (
                                    <span key={oi} style={{ fontSize:9, fontWeight:700, background: isOnPick ? "#f3e8ff" : isPipeline ? "#fef3c7" : "#f0fdf4", color: isOnPick ? "#7c3aed" : isPipeline ? "#92400e" : "#16a34a", padding:"2px 6px", borderRadius:4, fontFamily:"monospace", border: isOnPick ? "1px solid #ddd6fe" : "none" }}>
                                      {poNum}{isPipeline ? " B" : ""}{isOnPick ? " 🎟️" : ""}
                                    </span>
                                  );
                                })}
                                {custPOs.length > 4 && <span style={{ fontSize:9, color:"#94a3b8", fontWeight:600 }}>+{custPOs.length - 4} more</span>}
                              </div>
                            )}
                          </div>
                          <div style={{ fontWeight:700, color:"#e2e8f0", fontSize:14, flexShrink:0 }}>{(l.units || 0).toLocaleString()}</div>
                        </div>
                      );
                    })}
                    {whole > g.units && (
                      <div style={{ marginTop:6, paddingTop:8, borderTop:"1px solid rgba(255,255,255,.08)", fontSize:11, color:"#94a3b8" }}>
                        {g.production} has {whole.toLocaleString()} units in all. This day has {g.units.toLocaleString()} of them.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const title = mode === "year" ? `From ${new Date().toLocaleDateString("en-US", { month:"short", year:"numeric" })}`
    : mode === "month" ? anchor.toLocaleDateString("en-US", { month:"long", year:"numeric" })
    : mode === "week" ? `Week of ${weekStart.toLocaleDateString("en-US", { month:"short", day:"numeric" })}`
    : anchor.toLocaleDateString("en-US", { weekday:"short", month:"short", day:"numeric", year:"numeric" });
  const navBtn = { width:36, height:36, borderRadius:10, border:"1px solid rgba(255,255,255,.12)", background:"rgba(255,255,255,.06)", color:"#e2e8f0", fontSize:20, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", padding:0 };

  return (
    <div style={{ maxWidth:640, margin:"0 auto", paddingBottom:16 }}>
      {/* Arrival or ex-factory */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:4, background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.08)", borderRadius:12, padding:4, marginBottom:8 }}>
        {[["arrival", "🚢 Arrival", "#22d3ee"], ["etd", "🏭 Ex-Factory", "#fbbf24"]].map(([k, label, c]) => {
          const on = field === k;
          return (
            <button key={k} onClick={() => set({ field:k })} style={{
              padding:"10px 8px", borderRadius:9, fontSize:13, fontWeight:800, cursor:"pointer", transition:"all .15s",
              border: on ? `1.5px solid ${c}` : "1.5px solid transparent",
              background: on ? `${c}22` : "transparent", color: on ? c : "#94a3b8"
            }}>{label}</button>
          );
        })}
      </div>

      {/* Factory */}
      <select value={factory} onChange={e => set({ factory:e.target.value })} style={{ width:"100%", padding:"10px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:13, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", cursor:"pointer", colorScheme:"dark", marginBottom:12 }}>
        <option value="">🏭 All factories</option>
        {factories.map(f => <option key={f} value={f}>{f === "-" ? "No factory code" : `${factoryName(f)} (${f})`}</option>)}
      </select>

      {/* Period and Today */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, marginBottom:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          {mode !== "year" && <button onClick={() => go(-1)} style={navBtn} aria-label="Previous">‹</button>}
          <span style={{ fontSize:16, fontWeight:800, color:"#f1f5f9", minWidth:150, textAlign:"center" }}>{title}</span>
          {mode !== "year" && <button onClick={() => go(1)} style={navBtn} aria-label="Next">›</button>}
        </div>
        <button onClick={() => { set({ anchor:null }); setSelDay(null); }} style={{ padding:"7px 12px", borderRadius:9, border:"1px solid rgba(167,139,250,.4)", background:"rgba(167,139,250,.1)", color:AC, fontSize:12, fontWeight:800, cursor:"pointer" }}>Today</button>
      </div>

      {/* Day / Week / Month / Year */}
      <div style={{ display:"flex", gap:3, background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.08)", padding:3, borderRadius:10, marginBottom:12 }}>
        {[["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"]].map(([k, label]) => (
          <button key={k} onClick={() => setMode(k)} style={{ flex:1, padding:"7px 0", borderRadius:8, border:"none", fontSize:12, fontWeight:700, cursor:"pointer", background: mode === k ? AC : "transparent", color: mode === k ? "#fff" : "#94a3b8" }}>{label}</button>
        ))}
      </div>

      {mode === "month" && renderMonth()}
      {mode === "week" && renderWeek()}
      {mode === "year" && renderYear()}
      {mode === "day" ? renderDay(_calKey(anchor)) : (mode !== "year" && selDay ? renderDay(selDay) : null)}

      {cal.undated > 0 && (
        <p style={{ fontSize:11, color:"#64748b", marginTop:12, lineHeight:1.5 }}>
          {cal.undated.toLocaleString()} units on {cal.undatedLines.toLocaleString()} production line{cal.undatedLines === 1 ? "" : "s"} have no {etd ? "ex-factory" : "arrival"} date yet (FOB "be ready", or no ETD on the ledger), so they are not on the calendar.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// PRODUCTION AUDIT VIEW
// ═══════════════════════════════════════════
// What changed on the Style Ledger between two days (David, Nov 9 2026): "Production Audit instead of
// production ... show the changes made on the style ledger ... filter by factory ... new units, existing
// units, which Production PO", then "select one date and another date and it would show me all changes
// during that time frame" and "just the range, remove the other features please its confusing".
// The API keeps a copy of the ledger per day and answers /production-audit?from=&to= with every change in
// the range, one per production # + style per day: a new line (and a new production #), units up or down,
// a line that left the ledger, ex-factory, PO name, shipment #, port date and warehouse changes, and
// styles that moved between productions. The range is the last 7 days until a first and last day are
// picked on the calendar (or typed in From / To, or taken from the quick picks). Swatch cards come from
// David's email every Monday night (/production-swatch-cards); they sit on each production PO and under
// their own segment. The old Production Recap is the third segment (All POs).
const EMPTY_AUDIT_VIEW = { seg:"changes", factory:"", kind:"", q:"", group:"po", rangeFrom:null, rangeTo:null, cal:null, pick:null };
const AUDIT_RANGE_START = "2026-04-17";   // the first day with a ledger copy before it
const _auditCache = new Map();           // "from|to" -> { at, data, tick }: survives tab switches
let _swatchCache = null;                 // { at, data }
const AUDIT_KINDS = [
  { k:"new",   label:"New lines",  icon:"🆕", color:"#34d399" },
  { k:"units", label:"Units",      icon:"🔢", color:"#22d3ee" },
  { k:"rem",   label:"Removed",    icon:"➖", color:"#f87171" },
  { k:"etd",   label:"Ex-factory", icon:"📅", color:"#fbbf24" },
  { k:"ship",  label:"Shipped",    icon:"🚢", color:"#60a5fa" },
  { k:"other", label:"Other",      icon:"✏️", color:"#cbd5e1" },
];
function _auditIsoDate(iso) { const [yy, mm, dd] = String(iso).split("-").map(Number); return new Date(yy, mm - 1, dd); }
function _auditDay(iso, opts) { return _auditIsoDate(iso).toLocaleDateString("en-US", opts || { month:"short", day:"numeric" }); }
function _auditSigned(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString(); }
function auditDelta(e) {
  if (e.k === "new") return e.u1 || 0;
  if (e.k === "rem") return -(e.u0 || 0);
  if (e.u0 != null && e.u1 != null) return e.u1 - e.u0;
  return 0;
}
function auditShipAdded(e) { return e.k === "chg" && Array.isArray(e.sh1) && e.sh1.some(s => !(e.sh0 || []).includes(s)); }
function auditKinds(e) {
  if (e.k === "new") return ["new"];
  if (e.k === "rem") return ["rem"];
  const ks = [];
  if (e.u0 != null) ks.push("units");
  if (e.e0 !== undefined || e.e1 !== undefined) ks.push("etd");
  const shipped = auditShipAdded(e);
  if (shipped) ks.push("ship");
  if (e.po0 !== undefined || e.w0 !== undefined || e.g0 !== undefined || e.g1 !== undefined || e.b0 !== undefined || (e.sh0 !== undefined && !shipped)) ks.push("other");
  return ks;
}
function _auditEtd(list) {
  if (!list || !list.length) return "none";
  // a typo'd year on the ledger (2626, 1900) shows as typed, so the mistake is visible
  return list.map(v => /^(20[2-3]\d)-\d{2}-\d{2}$/.test(v) ? fmtDateShort(parseLedgerDate(v)) : v).join(", ");
}
function _auditShiftDays(e0, e1) {
  if (!e0 || !e1 || e0.length !== 1 || e1.length !== 1) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e0[0]) || !/^\d{4}-\d{2}-\d{2}$/.test(e1[0])) return null;
  const days = Math.round((_auditIsoDate(e1[0]) - _auditIsoDate(e0[0])) / 86400000);
  return Math.abs(days) > 400 ? null : days;   // a typo'd year is not a real move
}
function _auditFetchJson(url) {
  return fetch(url).then(r => r.json().catch(() => ({})).then(j => {
    if (!r.ok) throw new Error(j.error || `The server answered ${r.status}`);
    return j;
  }));
}

function ProductionAuditView({ productionData, openOrdersData, styleOverrides, inventory, onStyleClick, value = EMPTY_AUDIT_VIEW, onChange }) {
  const { seg, group } = value;
  const set = patch => onChange(v => ({ ...v, ...patch }));
  const AC = "#22d3ee";
  const todayKey = _calKey(new Date());
  const _today = new Date();
  const daysBack = n => _calKey(new Date(_today.getFullYear(), _today.getMonth(), _today.getDate() - n));
  // the range: the last 7 days until a first and last day are picked
  const to = value.rangeTo && value.rangeTo < todayKey ? value.rangeTo : todayKey;
  let from = value.rangeFrom || daysBack(6);
  if (from < AUDIT_RANGE_START) from = AUDIT_RANGE_START;
  if (from > to) from = to;

  const [tick, setTick] = useState(0);
  const [st, setSt] = useState(() => {
    const hit = _auditCache.get(`${from}|${to}`);
    return hit ? { status:"ok", data:hit.data, at:hit.at } : { status:"loading", data:null };
  });
  const [open, setOpen] = useState({});
  const [limit, setLimit] = useState(40);
  const [cards, setCards] = useState(() => (_swatchCache ? _swatchCache.data : null));
  const [cardsErr, setCardsErr] = useState("");
  const [sheet, setSheet] = useState(null);           // production # whose swatch cards are open
  const [cardOpen, setCardOpen] = useState({});        // Swatch Cards segment: expanded productions
  const [cardQ, setCardQ] = useState("");

  // the range's changes (cached per range; a range that ends today refreshes after 2 minutes)
  useEffect(() => {
    if (seg !== "changes") return;
    const key = `${from}|${to}`;
    const hit = _auditCache.get(key);
    const live = to >= todayKey;
    if (hit) setSt({ status:"ok", data:hit.data, at:hit.at });
    if (hit && Date.now() - hit.at < (live ? 120000 : 3600000) && (hit.tick || 0) >= tick) return;
    let cancelled = false;
    if (!hit) setSt({ status:"loading", data:null });
    _auditFetchJson(`${API_URL}/production-audit?from=${from}&to=${to}`)
      .then(j => { if (cancelled) return; const at = Date.now(); _auditCache.set(key, { at, data:j, tick }); setSt({ status:"ok", data:j, at }); })
      .catch(e => { if (!cancelled && !hit) setSt({ status:"error", data:null, err:e.message || "Could not load the changes" }); });
    return () => { cancelled = true; };
  }, [from, to, tick, seg, todayKey]);

  // today's changes keep coming in: look again every 3 minutes while the phone shows them
  useEffect(() => {
    if (seg !== "changes" || to < todayKey) return;
    const iv = setInterval(() => { if (!document.hidden) setTick(t => t + 1); }, 180000);
    return () => clearInterval(iv);
  }, [seg, to, todayKey]);

  // swatch cards (every Monday night from David's email)
  const [cardsTick, setCardsTick] = useState(0);
  useEffect(() => {
    if (_swatchCache && Date.now() - _swatchCache.at < 300000) return;
    let cancelled = false;
    _auditFetchJson(`${API_URL}/production-swatch-cards`)
      .then(j => { _swatchCache = { at:Date.now(), data:j }; if (!cancelled) { setCards(j); setCardsErr(""); } })
      .catch(e => { if (!cancelled) setCardsErr(e.message || "Swatch cards did not load"); });
    return () => { cancelled = true; };
  }, [cardsTick]);
  const cardById = useMemo(() => {
    const mp = {};
    ((cards && cards.cards) || []).forEach(c => { mp[c.id] = c; });
    return mp;
  }, [cards]);
  const cardsFor = useCallback(p => ((cards && cards.by_prod && cards.by_prod[p]) || []).map(id => cardById[id]).filter(Boolean), [cards, cardById]);

  const handleStyleClick = useCallback((baseStyle) => {
    if (!inventory?.length || !onStyleClick) return;
    const match = inventory.find(i => (i.sku || "").toUpperCase().split("-")[0] === baseStyle.toUpperCase());
    if (match) onStyleClick(match);
  }, [inventory, onStyleClick]);

  // PO names from the live ledger, for productions that left it
  const ledgerPoName = useMemo(() => {
    const mp = {};
    (productionData || []).forEach(p => { const k = String(p.production || "").trim().toUpperCase(); if (k && !mp[k] && p.poName) mp[k] = p.poName; });
    return mp;
  }, [productionData]);

  const vst = st;
  const data = vst.data;
  const allEvents = (data && data.events) || [];
  const q = value.q.trim().toUpperCase();
  const poNameOf = useCallback((p, e) => (data && data.now && data.now[p] && data.now[p].po) || ledgerPoName[p] || (e && e.po) || "", [data, ledgerPoName]);
  const matchQ = useCallback(e => !q || e.p.includes(q) || e.s.includes(q) || String(e.po || "").toUpperCase().includes(q)
    || String(poNameOf(e.p, e)).toUpperCase().includes(q), [q, poNameOf]);

  // factories in the range, biggest first ("-" = no factory code)
  const scopeEvents = allEvents;
  const factoryCounts = useMemo(() => {
    const c = {};
    scopeEvents.forEach(e => { const f = e.f || "-"; c[f] = (c[f] || 0) + 1; });
    return c;
  }, [scopeEvents]);
  const factoryList = Object.keys(factoryCounts).sort((a, b) => factoryCounts[b] - factoryCounts[a]);
  const factory = value.factory;
  if (factory && !factoryList.includes(factory)) factoryList.push(factory);
  const inFactory = e => !factory || (e.f || "-") === factory;

  // per-day counts for the calendar (factory + search applied, not the change type)
  const perDay = useMemo(() => {
    const mp = {};
    allEvents.forEach(e => {
      if (!inFactory(e) || !matchQ(e)) return;
      const dd = mp[e.d] || (mp[e.d] = { n:0, net:0 });
      dd.n++;
      dd.net += auditDelta(e);
    });
    return mp;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allEvents, factory, matchQ]);
  const baseEvents = useMemo(() => scopeEvents.filter(e => inFactory(e) && matchQ(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scopeEvents, factory, matchQ]);
  const tiles = useMemo(() => {
    const t = {};
    AUDIT_KINDS.forEach(k => { t[k.k] = { n:0, up:0, down:0 }; });
    let net = 0;
    const pos = new Set(), newPos = new Set();
    baseEvents.forEach(e => {
      const dl = auditDelta(e);
      net += dl;
      pos.add(e.p);
      if (e.np) newPos.add(e.p);
      auditKinds(e).forEach(k => {
        t[k].n++;
        if (dl > 0) t[k].up += dl; else if (dl < 0) t[k].down -= dl;
      });
    });
    return { t, net, pos:pos.size, newPos:newPos.size, n:baseEvents.length };
  }, [baseEvents]);
  const kind = value.kind;
  const listEvents = useMemo(() => (kind ? baseEvents.filter(e => auditKinds(e).includes(kind)) : baseEvents), [baseEvents, kind]);

  // group by production PO (and by day when asked)
  const buildGroups = useCallback(evs => {
    const mp = new Map();
    evs.forEach(e => {
      let g = mp.get(e.p);
      if (!g) mp.set(e.p, g = { p:e.p, f:e.f || "-", events:[], net:0, newPo:false, gone:false, days:new Set(), kinds:{} });
      g.events.push(e);
      g.net += auditDelta(e);
      if (e.np) g.newPo = true;
      if (e.gone) g.gone = true;
      g.days.add(e.d);
      auditKinds(e).forEach(k => { g.kinds[k] = (g.kinds[k] || 0) + 1; });
    });
    return [...mp.values()].sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || b.events.length - a.events.length || a.p.localeCompare(b.p));
  }, []);
  const groups = useMemo(() => buildGroups(listEvents), [listEvents, buildGroups]);
  const dayGroups = useMemo(() => {
    if (group !== "day") return null;
    const byD = {};
    listEvents.forEach(e => { (byD[e.d] || (byD[e.d] = [])).push(e); });
    return Object.keys(byD).sort().reverse().map(dk => ({ d:dk, groups:buildGroups(byD[dk]), n:byD[dk].length, net:byD[dk].reduce((s, e) => s + auditDelta(e), 0) }));
  }, [listEvents, group, buildGroups]);

  useEffect(() => { setLimit(40); }, [from, to, factory, kind, q, group]);

  const card = { background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14 };
  const navBtn = on => ({ width:36, height:36, borderRadius:10, border:"1px solid rgba(255,255,255,.12)", background:"rgba(255,255,255,.06)", color: on ? "#e2e8f0" : "#334155", fontSize:20, fontWeight:700, cursor: on ? "pointer" : "default", display:"flex", alignItems:"center", justifyContent:"center", padding:0 });
  const chip = (bg, color, extra) => ({ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, fontWeight:700, background:bg, color, padding:"2px 8px", borderRadius:6, whiteSpace:"nowrap", ...extra });
  const unitsColor = n => (n > 0 ? "#34d399" : n < 0 ? "#f87171" : "#94a3b8");

  // ── one change, as chips ──
  const renderChange = (e, showDate) => {
    const parts = [];
    const dl = auditDelta(e);
    if (e.k === "new") {
      parts.push(<span key="n" style={chip("rgba(52,211,153,.15)", "#34d399")}>🆕 New line {_auditSigned(e.u1 || 0)}</span>);
      if (e.mvf) parts.push(<span key="mvf" style={chip("rgba(167,139,250,.15)", "#c4b5fd")}>↪ from {e.mvf.join(", ")}</span>);
      if (e.e1 && e.e1.length) parts.push(<span key="e" style={chip("rgba(255,255,255,.06)", "#94a3b8")}>Ex-factory {_auditEtd(e.e1)}</span>);
    } else if (e.k === "rem") {
      parts.push(<span key="r" style={chip("rgba(248,113,113,.15)", "#f87171")}>➖ Off the ledger {_auditSigned(-(e.u0 || 0))}</span>);
      if (e.mv) parts.push(<span key="mv" style={chip("rgba(167,139,250,.15)", "#c4b5fd")}>↪ moved to {e.mv.join(", ")}</span>);
      if (e.sh0 && e.sh0.length) parts.push(<span key="sh" style={chip("rgba(96,165,250,.12)", "#93c5fd")}>had shipment {e.sh0.join(", ")}</span>);
    } else {
      if (e.u0 != null) {
        parts.push(
          <span key="u" style={chip("rgba(34,211,238,.12)", "#e2e8f0")}>
            {(e.u0 || 0).toLocaleString()} → {(e.u1 || 0).toLocaleString()} <strong style={{ color:unitsColor(dl) }}>{_auditSigned(dl)}</strong>
          </span>
        );
        if (e.mv) parts.push(<span key="mv" style={chip("rgba(167,139,250,.15)", "#c4b5fd")}>↪ to {e.mv.join(", ")}</span>);
        if (e.mvf) parts.push(<span key="mvf" style={chip("rgba(167,139,250,.15)", "#c4b5fd")}>↪ from {e.mvf.join(", ")}</span>);
      }
      if (e.e0 !== undefined || e.e1 !== undefined) {
        const sd = _auditShiftDays(e.e0, e.e1);
        parts.push(
          <span key="e" style={chip("rgba(251,191,36,.13)", "#fbbf24")}>
            📅 {_auditEtd(e.e0)} → {_auditEtd(e.e1)}{sd ? ` (${sd > 0 ? "+" : "−"}${Math.abs(sd)} d)` : ""}
          </span>
        );
      }
      if (e.sh0 !== undefined || e.sh1 !== undefined) {
        const added = (e.sh1 || []).filter(s => !(e.sh0 || []).includes(s));
        parts.push(added.length && !(e.sh0 || []).length
          ? <span key="s" style={chip("rgba(96,165,250,.15)", "#93c5fd")}>🚢 Shipped · {added.join(", ")}</span>
          : <span key="s" style={chip("rgba(96,165,250,.12)", "#93c5fd")}>🚢 Shipment {(e.sh0 || []).join(", ") || "none"} → {(e.sh1 || []).join(", ") || "none"}</span>);
      }
      if (e.g0 !== undefined || e.g1 !== undefined) {
        parts.push(<span key="g" style={chip("rgba(255,255,255,.07)", "#cbd5e1")}>⚓ Port {e.g0 ? fmtDateShort(parseLedgerDate(e.g0)) : "none"} → {e.g1 ? fmtDateShort(parseLedgerDate(e.g1)) : "none"}</span>);
      }
      if (e.w0 !== undefined) parts.push(<span key="w" style={chip("rgba(255,255,255,.07)", "#cbd5e1")}>📍 {e.w0 || "none"} → {e.w1 || "none"}</span>);
      if (e.po0 !== undefined) parts.push(<span key="po" style={chip("rgba(255,255,255,.07)", "#cbd5e1", { whiteSpace:"normal" })}>PO name {e.po0 || "none"} → {e.po1 || e.po || "none"}</span>);
      if (e.b0 !== undefined) parts.push(<span key="b" style={chip("rgba(255,255,255,.07)", "#cbd5e1")}>Brand {e.b0} → {e.b}</span>);
      if (e.u0 == null && e.u != null) parts.push(<span key="cu" style={{ fontSize:11, color:"#64748b", alignSelf:"center" }}>{(e.u || 0).toLocaleString()} units</span>);
    }
    return (
      <div style={{ display:"flex", gap:5, flexWrap:"wrap", alignItems:"center", marginTop:4 }}>
        {showDate && <span style={{ fontSize:10, fontWeight:800, color:"#64748b", minWidth:46 }}>{_auditDay(e.d, { weekday:"short", month:"short", day:"numeric" })}</span>}
        {parts}
      </div>
    );
  };

  // ── one production PO ──
  const renderPoCard = (g, scope) => {
    const ok = `${scope}|${g.p}`;
    const isOpen = !!open[ok];
    const poName = poNameOf(g.p, g.events[0]);
    const pc = cardsFor(g.p);
    const styles = {};
    g.events.forEach(e => { (styles[e.s] || (styles[e.s] = [])).push(e); });
    const styleList = Object.entries(styles).map(([s, evs]) => ({ s, evs:evs.sort((a, b) => (a.d < b.d ? 1 : -1)), net:evs.reduce((t, e) => t + auditDelta(e), 0), b:evs[0].b }))
      .sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.s.localeCompare(b.s));
    const days = [...g.days].sort();
    // the PO's total before the first change and after the last one in view
    const dp = (data && data.day_pos) || {};
    const first = dp[days[0]] && dp[days[0]][g.p];
    const last = dp[days[days.length - 1]] && dp[days[days.length - 1]][g.p];
    const now = data && data.now && data.now[g.p];
    const multiDay = group !== "day";
    const kindWord = { new:"new", units:"units changed", rem:"off the ledger", etd:"ex-factory", ship:"shipped", other:"other" };
    const kindBits = AUDIT_KINDS.filter(k => g.kinds[k.k]).map(k => ({ k:k.k, color:k.color, text:`${g.kinds[k.k]} ${kindWord[k.k]}` }));
    return (
      <div key={ok} style={{ ...card, overflow:"hidden", borderLeft:`4px solid ${g.newPo ? "#34d399" : g.gone ? "#f87171" : AC}` }}>
        <div onClick={() => setOpen(o => ({ ...o, [ok]: !o[ok] }))} style={{ padding:"12px 14px", cursor:"pointer", display:"flex", alignItems:"flex-start", gap:10 }}>
          <div style={{ fontSize:13, transition:"transform 0.2s", transform:`rotate(${isOpen ? 90 : 0}deg)`, flexShrink:0, color:"#94a3b8", marginTop:2 }}>▶</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
              <span style={{ fontWeight:800, fontSize:15, color:"#f1f5f9", fontFamily:"monospace" }}>{g.p}</span>
              <span style={chip("rgba(34,211,238,.12)", "#67e8f9", { fontSize:10 })}>🏭 {factoryName(g.f)}</span>
              {g.newPo && <span style={chip("rgba(52,211,153,.18)", "#34d399", { fontSize:10 })}>NEW PO</span>}
              {g.gone && <span style={chip("rgba(248,113,113,.15)", "#f87171", { fontSize:10 })}>OFF THE LEDGER</span>}
            </div>
            {poName && <div style={{ fontSize:12, fontWeight:600, color:"#94a3b8", marginTop:3, lineHeight:1.3 }}>{poName}</div>}
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", fontSize:11, color:"#94a3b8", marginTop:5 }}>
              <span>{styleList.length} style{styleList.length === 1 ? "" : "s"}</span>
              {kindBits.map(b => <span key={b.k} style={{ color:b.color, fontWeight:700 }}>{b.text}</span>)}
              {multiDay && <span>· {days.length === 1 ? _auditDay(days[0], { weekday:"short", month:"short", day:"numeric" }) : `${days.length} days`}</span>}
            </div>
            {(first || (now && now.n > 0)) && (
              <div style={{ fontSize:11, color:"#64748b", marginTop:4 }}>
                {first && last ? <>PO total {first.u0.toLocaleString()} → {last.u1.toLocaleString()}{group === "day" ? " that day"
                  : days.length > 1 ? ` (${_auditDay(days[0])} to ${_auditDay(days[days.length - 1])})` : ` (${_auditDay(days[0])})`}</> : null}
                {now && now.n > 0 && days[days.length - 1] !== todayKey ? <>{first ? " · " : ""}on the ledger today {now.u.toLocaleString()}</> : null}
              </div>
            )}
            {pc.length > 0 && (
              <button onClick={ev => { ev.stopPropagation(); setSheet(g.p); }} style={{ marginTop:8, padding:"6px 10px", borderRadius:8, border:"1px solid rgba(244,114,182,.35)", background:"rgba(244,114,182,.1)", color:"#f9a8d4", fontSize:12, fontWeight:800, cursor:"pointer" }}>
                🎨 {pc.length === 1 ? "Swatch card" : `${pc.length} swatch cards`}
              </button>
            )}
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:18, fontWeight:800, color:unitsColor(g.net) }}>{g.net ? _auditSigned(g.net) : "0"}</div>
            <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>units</div>
          </div>
        </div>
        {isOpen && (
          <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", padding:"6px 12px 8px", background:"rgba(0,0,0,.15)" }}>
            {styleList.map((sl, si) => {
              const imgUrl = getImageUrl({ sku: sl.s, brand_abbr: sl.b || "" }, styleOverrides);
              return (
                <div key={sl.s} style={{ display:"flex", gap:10, padding:"9px 2px", borderBottom: si < styleList.length - 1 ? "1px solid rgba(255,255,255,.06)" : "none" }}>
                  <img src={imgUrl} alt={sl.s} style={{ width:42, height:42, objectFit:"cover", borderRadius:8, border:"1px solid rgba(255,255,255,.1)", flexShrink:0 }}
                    onError={ev => { ev.target.style.visibility = "hidden"; }} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", gap:8, alignItems:"baseline" }}>
                      <span onClick={() => handleStyleClick(sl.s)} style={{ fontWeight:700, fontFamily:"monospace", color:"#818cf8", fontSize:13, cursor:"pointer", textDecoration:"underline", textDecorationStyle:"dotted", textUnderlineOffset:3, wordBreak:"break-all" }}>{sl.s}</span>
                      {sl.net !== 0 && <span style={{ fontSize:13, fontWeight:800, color:unitsColor(sl.net), flexShrink:0 }}>{_auditSigned(sl.net)}</span>}
                    </div>
                    {sl.b && <div style={{ fontSize:10, color:"#64748b" }}>{sl.b}</div>}
                    {group !== "day" && data && data.edges && data.edges[`${g.p}::${sl.s}`] && (() => {
                      // How the line stood at the start of the range and how it stands now (David, Nov 9 2026:
                      // "show the original quantity from the beginning of my range ... and the original ex
                      // factory (or the most current if it wasnt changed)").
                      const [u0, e0, u1, e1] = data.edges[`${g.p}::${sl.s}`];
                      const etdText = e => (e && e.length ? _auditEtd(e) : "not set");
                      const sameEtd = JSON.stringify(e0 || []) === JSON.stringify(e1 || []);
                      const unchanged = u0 != null && u1 != null && u0 === u1 && sameEtd;
                      const lbl = { fontWeight:800, color:"#64748b", textTransform:"uppercase", fontSize:10, whiteSpace:"nowrap", alignSelf:"center" };
                      const val = { color:"#e2e8f0", fontWeight:800 };
                      return (
                        <div style={{ marginTop:6, padding:"6px 8px", borderRadius:8, background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.07)", display:"grid", gridTemplateColumns:"auto minmax(0, 1fr)", columnGap:10, rowGap:3, fontSize:11, color:"#94a3b8", lineHeight:1.35 }}>
                          <span style={lbl}>Start {_auditDay(from)}</span>
                          <span>{u0 == null ? "not on the ledger yet" : <><span style={val}>{u0.toLocaleString()}</span> units · ex-factory <span style={val}>{etdText(e0)}</span></>}</span>
                          <span style={lbl}>{to === todayKey ? "Now" : `End ${_auditDay(to)}`}</span>
                          <span>{unchanged ? "same as the start"
                            : u1 == null ? <span style={{ color:"#f87171", fontWeight:700 }}>off the ledger</span>
                            : <><span style={{ ...val, color: u0 != null && u1 !== u0 ? unitsColor(u1 - u0) : "#e2e8f0" }}>{u1.toLocaleString()}</span> units · ex-factory <span style={{ ...val, color: u0 != null && !sameEtd ? "#fbbf24" : "#e2e8f0" }}>{etdText(e1)}</span>{u0 != null && sameEtd ? " (unchanged)" : ""}</>}</span>
                        </div>
                      );
                    })()}
                    {sl.evs.map((e, ei) => <div key={ei}>{renderChange(e, sl.evs.length > 1 || multiDay)}</div>)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ── the range: quick picks, a calendar (tap the first day, then the last day), From / To ──
  const renderCalendar = () => {
    const shown = value.cal || `${from.slice(0, 7)}-01`;
    const cm = _auditIsoDate(`${shown.slice(0, 7)}-01`);
    const cy = cm.getFullYear(), cmo = cm.getMonth();
    const firstDow = new Date(cy, cmo, 1).getDay();
    let cells = Array.from({ length:42 }, (_, i) => new Date(cy, cmo, 1 - firstDow + i));
    if (cells[35].getMonth() !== cmo) cells = cells.slice(0, 35);        // no empty sixth week
    const picking = value.pick === "end";
    const canCalPrev = _calKey(new Date(cy, cmo, 0)) >= AUDIT_RANGE_START;
    const canCalNext = _calKey(new Date(cy, cmo + 1, 1)) <= todayKey;
    const goCal = dir => set({ cal:_calKey(new Date(cy, cmo + dir, 1)) });
    // First tap: the range runs from that day until today. Second tap: the last day (either order).
    const pick = dk => {
      if (!picking) { set({ rangeFrom:dk, rangeTo:null, pick:"end" }); return; }
      const a = dk < from ? dk : from, b = dk < from ? from : dk;
      set({ rangeFrom:a, rangeTo:b >= todayKey ? null : b, pick:null });
    };
    const quick = [["Today", todayKey], ["7 days", daysBack(6)], ["30 days", daysBack(29)], ["90 days", daysBack(89)], ["All", AUDIT_RANGE_START]];
    const dateRow = (label, val, min, max, onPick) => (
      <label style={{ display:"flex", alignItems:"center", gap:10, padding:"4px 2px" }}>
        <span style={{ width:42, flexShrink:0, fontSize:11, fontWeight:800, color:"#94a3b8", textTransform:"uppercase", letterSpacing:".04em" }}>{label}</span>
        <input type="date" value={val} min={min} max={max} onChange={ev => onPick(ev.target.value)} style={{
          flex:1, minWidth:0, width:"100%", maxWidth:"100%", boxSizing:"border-box", display:"block", minHeight:44,
          WebkitAppearance:"none", MozAppearance:"none", appearance:"none", textAlign:"left",
          padding:"9px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:16, fontWeight:700,
          background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", colorScheme:"dark"
        }} />
      </label>
    );
    return (
      <div style={{ ...card, padding:10, marginBottom:12 }}>
        {/* quick picks */}
        <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:10 }}>
          {quick.map(([label, fk]) => {
            const on = from === fk && to === todayKey;
            return (
              <button key={label} onClick={() => set({ rangeFrom:fk, rangeTo:null, cal:null, pick:null })} style={{
                flex:"1 1 auto", padding:"7px 8px", borderRadius:99, fontSize:12, fontWeight:800, cursor:"pointer", whiteSpace:"nowrap",
                border: on ? `1.5px solid ${AC}` : "1.5px solid rgba(255,255,255,.12)", background: on ? "rgba(34,211,238,.18)" : "transparent", color: on ? AC : "#cbd5e1"
              }}>{label}</button>
            );
          })}
        </div>
        {/* the month */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 0 6px" }}>
          <button onClick={() => canCalPrev && goCal(-1)} style={{ ...navBtn(canCalPrev), width:34, height:34, fontSize:18 }} aria-label="Previous month">‹</button>
          <span style={{ fontSize:14, fontWeight:800, color:"#e2e8f0" }}>{cm.toLocaleDateString("en-US", { month:"long", year:"numeric" })}</span>
          <button onClick={() => canCalNext && goCal(1)} style={{ ...navBtn(canCalNext), width:34, height:34, fontSize:18 }} aria-label="Next month">›</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7, minmax(0, 1fr))", gap:2 }}>
          {["S","M","T","W","T","F","S"].map((w, i) => <div key={i} style={{ textAlign:"center", fontSize:10, fontWeight:700, color:"#64748b", padding:"4px 0" }}>{w}</div>)}
          {cells.map(d => {
            const dk = _calKey(d);
            const inMonth = d.getMonth() === cmo;
            const ok = inMonth && dk >= AUDIT_RANGE_START && dk <= todayKey;
            const inRange = dk >= from && dk <= to;
            const isEdge = dk === from || dk === to;
            const n = inRange && vst.status === "ok" && perDay[dk] ? perDay[dk].n : null;
            return (
              <div key={dk} onClick={ok ? () => pick(dk) : undefined} style={{
                aspectRatio:"1", borderRadius:8, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:1,
                border: isEdge && inMonth ? `1.5px solid ${AC}` : "1.5px solid transparent",
                background: isEdge && inMonth ? "rgba(34,211,238,.32)" : inRange && inMonth ? "rgba(34,211,238,.13)" : "transparent",
                opacity: !inMonth ? .2 : ok ? 1 : .3, cursor: ok ? "pointer" : "default"
              }}>
                <span style={{ fontSize:12, fontWeight: isEdge || dk === todayKey ? 800 : 600, color: dk === todayKey ? AC : "#e2e8f0" }}>{d.getDate()}</span>
                {n ? <span style={{ fontSize:9, fontWeight:800, color:"#bae6fd", lineHeight:1 }}>{_calUnits(n)}</span> : null}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize:11, fontWeight: picking ? 800 : 600, color: picking ? AC : "#64748b", padding:"8px 2px 6px", lineHeight:1.4 }}>
          {picking ? `Now tap the last day. Until you do, the range runs to ${to === todayKey ? "today" : _auditDay(to)}.` : "Tap the first day, then the last day. Numbers = changes that day."}
        </div>
        {/* exact dates, one per row so they always fit */}
        {dateRow("From", from, AUDIT_RANGE_START, to, v => v && set({ rangeFrom:v, cal:null, pick:null }))}
        {dateRow("To", to, from, todayKey, v => set({ rangeTo:v && v < todayKey ? v : null, pick:null }))}
      </div>
    );
  };

  // ── the swatch cards sheet for one production ──
  const renderSheet = () => {
    if (!sheet) return null;
    const list = cardsFor(sheet);
    return (
      <div onClick={() => setSheet(null)} style={{ position:"fixed", inset:0, zIndex:1200, background:"rgba(2,6,23,.72)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
        <div onClick={ev => ev.stopPropagation()} style={{ width:"100%", maxWidth:640, maxHeight:"82vh", overflowY:"auto", background:"#0f172a", borderTopLeftRadius:18, borderTopRightRadius:18, border:"1px solid rgba(255,255,255,.1)", padding:"14px 14px calc(18px + env(safe-area-inset-bottom, 0px))" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div>
              <div style={{ fontSize:11, fontWeight:800, color:"#f9a8d4", textTransform:"uppercase", letterSpacing:".05em" }}>🎨 Swatch cards</div>
              <div style={{ fontSize:17, fontWeight:800, color:"#f1f5f9", fontFamily:"monospace" }}>{sheet}</div>
              {poNameOf(sheet) && <div style={{ fontSize:12, color:"#94a3b8" }}>{poNameOf(sheet)}</div>}
            </div>
            <button onClick={() => setSheet(null)} style={{ width:36, height:36, borderRadius:10, border:"1px solid rgba(255,255,255,.15)", background:"rgba(255,255,255,.06)", color:"#e2e8f0", fontSize:18, cursor:"pointer" }} aria-label="Close">✕</button>
          </div>
          {list.map((c, i) => renderCardTile(c, i === 0 && list.length > 1))}
        </div>
      </div>
    );
  };
  const renderCardTile = (c, latest) => (
    <a key={c.id} href={c.url} target="_blank" rel="noopener noreferrer" style={{ display:"flex", gap:12, alignItems:"center", padding:10, marginBottom:8, borderRadius:12, background:"rgba(255,255,255,.05)", border:"1px solid rgba(255,255,255,.08)", textDecoration:"none" }}>
      <div style={{ width:84, height:108, flexShrink:0, borderRadius:8, overflow:"hidden", background:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
        {c.thumb ? <img src={c.thumb} alt={c.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"top" }} /> : <span style={{ fontSize:30 }}>📄</span>}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        {latest && <span style={chip("rgba(52,211,153,.15)", "#34d399", { fontSize:10, marginBottom:4 })}>LATEST</span>}
        <div style={{ fontSize:13, fontWeight:700, color:"#e2e8f0", wordBreak:"break-word", lineHeight:1.3 }}>{c.name}</div>
        <div style={{ fontSize:11, color:"#94a3b8", marginTop:4 }}>
          {c.date ? `Sent ${new Date(c.date).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" })}` : ""}
          {c.pages ? ` · ${c.pages} page${c.pages === 1 ? "" : "s"}` : ""}
        </div>
        {c.from && <div style={{ fontSize:11, color:"#64748b", marginTop:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>From {c.from}</div>}
        {(c.prods || []).length > 1 && <div style={{ fontSize:11, color:"#64748b", marginTop:2 }}>Also on {(c.prods || []).join(", ")}</div>}
        <div style={{ fontSize:12, fontWeight:800, color:"#f9a8d4", marginTop:6 }}>Open card ›</div>
      </div>
    </a>
  );

  // ── Swatch Cards segment ──
  const renderCardsSeg = () => {
    if (!cards && !cardsErr) return <LoadingSpinner text="Loading swatch cards..." />;
    if (cardsErr && !cards) {
      return (
        <div style={{ ...card, padding:"28px 16px", textAlign:"center" }}>
          <div style={{ fontSize:14, fontWeight:700, color:"#fca5a5" }}>{cardsErr}</div>
          <button onClick={() => { _swatchCache = null; setCardsErr(""); setCards(null); setCardsTick(t => t + 1); }} style={{ marginTop:12, padding:"8px 14px", borderRadius:9, border:"1px solid rgba(255,255,255,.2)", background:"transparent", color:"#e2e8f0", fontWeight:700, cursor:"pointer" }}>Try again</button>
        </div>
      );
    }
    const cq = cardQ.trim().toUpperCase();
    const byProd = (cards && cards.by_prod) || {};
    let prods = Object.keys(byProd).map(p => {
      const list = cardsFor(p);
      return { p, f:factoryOf(p) || "-", list, latest:(list[0] && list[0].date) || "", name:poNameOf(p),
        waiting:list.some(c => (c.waiting || []).includes(p)) };
    }).filter(r => r.list.length);
    const fc = {};
    prods.forEach(r => { fc[r.f] = (fc[r.f] || 0) + 1; });
    const cf = value.factory;
    prods = prods.filter(r => (!cf || r.f === cf) && (!cq || r.p.includes(cq) || String(r.name).toUpperCase().includes(cq) || r.list.some(c => String(c.name || "").toUpperCase().includes(cq))));
    prods.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : a.p.localeCompare(b.p)));
    const last = cards && cards.last_run;
    return (
      <div>
        <input value={cardQ} onChange={ev => setCardQ(ev.target.value)} placeholder="🔍 Search PO #, PO name or card name" style={{ width:"100%", boxSizing:"border-box", padding:"11px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:14, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", marginBottom:8 }} />
        <select value={cf} onChange={ev => set({ factory:ev.target.value })} style={{ width:"100%", padding:"10px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:13, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", cursor:"pointer", colorScheme:"dark", marginBottom:12 }}>
          <option value="">🏭 All factories</option>
          {Object.keys(fc).sort((a, b) => fc[b] - fc[a]).map(f => <option key={f} value={f}>{f === "-" ? "No factory code" : `${factoryName(f)} (${f})`} · {fc[f]} PO{fc[f] === 1 ? "" : "s"}</option>)}
        </select>
        {prods.length === 0 ? (
          <div style={{ ...card, padding:"28px 16px", textAlign:"center" }}>
            <div style={{ fontSize:30, marginBottom:6 }}>🎨</div>
            <div style={{ fontSize:14, fontWeight:700, color:"#94a3b8" }}>{Object.keys(byProd).length ? "No swatch cards match" : "No swatch cards yet"}</div>
          </div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {prods.map(r => {
              const isOpen = !!cardOpen[r.p];
              const top = r.list[0];
              return (
                <div key={r.p} style={{ ...card, overflow:"hidden" }}>
                  <div onClick={() => setCardOpen(o => ({ ...o, [r.p]: !o[r.p] }))} style={{ display:"flex", gap:12, alignItems:"center", padding:10, cursor:"pointer" }}>
                    <div style={{ width:54, height:70, flexShrink:0, borderRadius:6, overflow:"hidden", background:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {top.thumb ? <img src={top.thumb} alt="" style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"top" }} /> : <span style={{ fontSize:22 }}>📄</span>}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                        <span style={{ fontWeight:800, fontSize:15, color:"#f1f5f9", fontFamily:"monospace" }}>{r.p}</span>
                        <span style={chip("rgba(34,211,238,.12)", "#67e8f9", { fontSize:10 })}>🏭 {factoryName(r.f)}</span>
                        {r.waiting && <span style={chip("rgba(251,191,36,.14)", "#fbbf24", { fontSize:10 })}>NOT ON THE LEDGER YET</span>}
                      </div>
                      {r.name && <div style={{ fontSize:12, color:"#94a3b8", marginTop:2, lineHeight:1.3 }}>{r.name}</div>}
                      <div style={{ fontSize:11, color:"#64748b", marginTop:3 }}>
                        {r.list.length} card{r.list.length === 1 ? "" : "s"}{r.latest ? ` · latest ${new Date(r.latest).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" })}` : ""}
                      </div>
                    </div>
                    <span style={{ color:"#64748b", fontSize:16, transform:`rotate(${isOpen ? 90 : 0}deg)`, transition:"transform .2s" }}>›</span>
                  </div>
                  {isOpen && <div style={{ padding:"0 10px 4px" }}>{r.list.map((c, i) => renderCardTile(c, i === 0 && r.list.length > 1))}</div>}
                </div>
              );
            })}
          </div>
        )}
        <p style={{ fontSize:11, color:"#64748b", marginTop:12, lineHeight:1.5 }}>
          Swatch cards are picked up from David's email every Monday around 9 PM New York time and filed under the production POs named on them.
          {last && last.finished_at ? ` Last check: ${new Date(last.finished_at).toLocaleString("en-US", { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" })}.` : ""}
          {cards && cards.filtered ? ` A card shows while its production PO is on the Style Ledger and drops off when the PO leaves it. A card for a new PO the ledger does not have yet shows for ${cards.wait_days || 60} days, marked not on the ledger yet. Cards that dropped off are kept on file and come back if their PO returns${cards.hidden ? ` (${cards.hidden} hidden now)` : ""}.` : ""}
        </p>
      </div>
    );
  };

  // ── Changes segment: the range only ──
  const renderChanges = () => {
    const oneDay = from === to;
    const year = { month:"short", day:"numeric", year:"numeric" };
    const title = oneDay
      ? `${_auditDay(from, { weekday:"short", ...year })}${from === todayKey ? " (today)" : ""}`
      : `${_auditDay(from, year)} to ${to === todayKey ? "today" : _auditDay(to, year)}`;
    const isLive = to >= todayKey;
    const tileFor = kd => {
      const t = tiles.t[kd.k];
      const on = kind === kd.k;
      const unitsLine = kd.k === "new" ? (t.up ? `+${t.up.toLocaleString()} u` : "")
        : kd.k === "rem" ? (t.down ? `−${t.down.toLocaleString()} u` : "")
        : kd.k === "units" ? [t.up ? `+${_calUnits(t.up)}` : "", t.down ? `−${_calUnits(t.down)}` : ""].filter(Boolean).join(" / ")
        : "";
      return (
        <button key={kd.k} onClick={() => set({ kind: on ? "" : kd.k })} disabled={!t.n && !on} style={{
          textAlign:"left", padding:"9px 10px", borderRadius:12, cursor: t.n || on ? "pointer" : "default", minWidth:0,
          border: on ? `1.5px solid ${kd.color}` : "1.5px solid rgba(255,255,255,.07)",
          background: on ? `${kd.color}22` : "rgba(255,255,255,.04)", opacity: t.n || on ? 1 : .45
        }}>
          <div style={{ fontSize:10, fontWeight:700, color:"#94a3b8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{kd.icon} {kd.label}</div>
          <div style={{ fontSize:19, fontWeight:800, color: t.n ? kd.color : "#475569", lineHeight:1.2 }}>{t.n.toLocaleString()}</div>
          <div style={{ fontSize:10, fontWeight:700, color:"#64748b", minHeight:13, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{unitsLine}</div>
        </button>
      );
    };
    const srcTracker = ((data && data.days) || []).some(d => (d.src || [])[1] === "tracker" && d.n > 0);
    const hasAny = allEvents.length > 0;
    const skipped = oneDay && data && data.days && data.days[0] && data.days[0].skipped;
    const dayName = iso => _auditDay(iso, { weekday:"short", month:"short", day:"numeric" });
    const strong = t => <strong style={{ color:"#e2e8f0" }}>{t}</strong>;
    const explain = oneDay
      ? (from === todayKey
        ? <>Every change made on the Style Ledger {strong("today so far")}, against the ledger at the end of yesterday. It refreshes every 10 minutes.</>
        : <>Every change made on the Style Ledger {strong(`on ${dayName(from)}`)}.</>)
      : <>Every change made on the Style Ledger {strong(`from the start of ${dayName(from)}`)} {strong(to === todayKey ? "until now" : `until the end of ${dayName(to)}`)}, each shown on the day it was made.</>;
    const periodLabel = oneDay ? (from === todayKey ? "Today so far" : dayName(from)) : `${_auditDay(from)} to ${to === todayKey ? "today" : _auditDay(to)}`;
    const shown = (dayGroups ? dayGroups.reduce((sm, dg) => sm + dg.groups.length, 0) : groups.length);
    let budget = limit;
    return (
      <div>
        <div style={{ fontSize:16, fontWeight:800, color:"#f1f5f9", margin:"0 2px 10px" }}>{title}</div>

        {renderCalendar()}

        {/* What this covers */}
        <div style={{ display:"flex", gap:8, alignItems:"flex-start", fontSize:12, color:"#94a3b8", lineHeight:1.45, margin:"-2px 0 12px", padding:"9px 11px", borderRadius:10, background:"rgba(34,211,238,.07)", border:"1px solid rgba(34,211,238,.18)" }}>
          <span style={{ fontSize:13, lineHeight:1.3 }}>ℹ️</span>
          <span>{explain}</span>
        </div>

        {/* Factory + search */}
        <select value={factory} onChange={ev => set({ factory:ev.target.value })} style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:13, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", cursor:"pointer", colorScheme:"dark", marginBottom:8 }}>
          <option value="">🏭 All factories{hasAny ? ` · ${scopeEvents.length.toLocaleString()} changes` : ""}</option>
          {factoryList.map(f => <option key={f} value={f}>{f === "-" ? "No factory code" : `${factoryName(f)} (${f})`} · {(factoryCounts[f] || 0).toLocaleString()} change{factoryCounts[f] === 1 ? "" : "s"}</option>)}
        </select>
        <div style={{ position:"relative", marginBottom:12 }}>
          <input value={value.q} onChange={ev => set({ q:ev.target.value })} placeholder="🔍 Search PO #, style or PO name" style={{ width:"100%", boxSizing:"border-box", padding:"11px 36px 11px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:16, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none" }} />
          {value.q && <button onClick={() => set({ q:"" })} style={{ position:"absolute", right:6, top:"50%", transform:"translateY(-50%)", width:28, height:28, borderRadius:8, border:"none", background:"rgba(255,255,255,.1)", color:"#e2e8f0", cursor:"pointer" }} aria-label="Clear search">✕</button>}
        </div>

        {vst.status === "loading" && <LoadingSpinner text="Reading the Style Ledger history..." />}
        {vst.status === "error" && (
          <div style={{ ...card, padding:"28px 16px", textAlign:"center" }}>
            <div style={{ fontSize:14, fontWeight:700, color:"#fca5a5" }}>{vst.err}</div>
            <button onClick={() => setTick(t => t + 1)} style={{ marginTop:12, padding:"8px 14px", borderRadius:9, border:"1px solid rgba(255,255,255,.2)", background:"transparent", color:"#e2e8f0", fontWeight:700, cursor:"pointer" }}>Try again</button>
          </div>
        )}

        {vst.status === "ok" && (
          <>
            {/* Totals + tiles */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8, flexWrap:"wrap", margin:"0 2px 8px" }}>
              <span style={{ fontSize:12, fontWeight:700, color:"#94a3b8" }}>
                {periodLabel}: <strong style={{ color:unitsColor(tiles.net), fontSize:15 }}>{_auditSigned(tiles.net)}</strong> units net · {tiles.pos.toLocaleString()} PO{tiles.pos === 1 ? "" : "s"}
                {tiles.newPos ? ` · ${tiles.newPos} new` : ""}
              </span>
              {isLive && (
                <button onClick={() => setTick(t => t + 1)} style={{ fontSize:11, fontWeight:700, color:"#34d399", background:"transparent", border:"none", cursor:"pointer", padding:0 }}>
                  ● Live{vst.at ? ` · ${new Date(vst.at).toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" })}` : ""} ↻
                </button>
              )}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3, minmax(0, 1fr))", gap:6, marginBottom:12 }}>
              {AUDIT_KINDS.map(tileFor)}
            </div>

            {!oneDay && listEvents.length > 0 && (
              <div style={{ display:"flex", gap:3, background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.08)", padding:3, borderRadius:10, marginBottom:10 }}>
                {[["po", "By production PO"], ["day", "By day"]].map(([k, label]) => (
                  <button key={k} onClick={() => set({ group:k })} style={{ flex:1, padding:"6px 0", borderRadius:8, border:"none", fontSize:12, fontWeight:700, cursor:"pointer", background: group === k ? "rgba(34,211,238,.2)" : "transparent", color: group === k ? AC : "#94a3b8" }}>{label}</button>
                ))}
              </div>
            )}

            {kind && (
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10, fontSize:12, color:"#94a3b8" }}>
                <span>Showing {AUDIT_KINDS.find(k => k.k === kind).label.toLowerCase()} only</span>
                <button onClick={() => set({ kind:"" })} style={{ padding:"3px 10px", borderRadius:7, border:"1px solid rgba(255,255,255,.18)", background:"transparent", color:"#e2e8f0", fontSize:11, fontWeight:700, cursor:"pointer" }}>Show all</button>
              </div>
            )}

            {listEvents.length === 0 ? (
              <div style={{ ...card, padding:"30px 16px", textAlign:"center" }}>
                <div style={{ fontSize:30, marginBottom:6 }}>✅</div>
                <div style={{ fontSize:14, fontWeight:700, color:"#94a3b8" }}>
                  {hasAny ? "Nothing matches these filters" : oneDay ? "Nothing changed on the Style Ledger this day" : "Nothing changed on the Style Ledger in this range"}
                </div>
                {skipped && <div style={{ fontSize:12, color:"#64748b", marginTop:4, lineHeight:1.5 }}>{`This day is left out of the history: ${skipped}.`}</div>}
              </div>
            ) : (dayGroups && !oneDay) ? (
              dayGroups.map(dg => {
                if (budget <= 0) return null;
                const gs = dg.groups.slice(0, budget);
                budget -= gs.length;
                return (
                  <div key={dg.d} style={{ marginBottom:14 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", margin:"0 2px 6px" }}>
                      <span style={{ fontSize:13, fontWeight:800, color:"#f1f5f9" }}>{_auditDay(dg.d, { weekday:"long", month:"short", day:"numeric" })}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:"#94a3b8" }}>{dg.n} change{dg.n === 1 ? "" : "s"} · <span style={{ color:unitsColor(dg.net) }}>{_auditSigned(dg.net)}</span></span>
                    </div>
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>{gs.map(g => renderPoCard(g, dg.d))}</div>
                  </div>
                );
              })
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {groups.slice(0, limit).map(g => renderPoCard(g, `${from}|${to}`))}
              </div>
            )}
            {shown > limit && (
              <button onClick={() => setLimit(l => l + 40)} style={{ width:"100%", marginTop:10, padding:"11px 0", borderRadius:10, border:"1px solid rgba(34,211,238,.35)", background:"rgba(34,211,238,.08)", color:AC, fontSize:13, fontWeight:800, cursor:"pointer" }}>
                Show more ({(shown - limit).toLocaleString()} more PO{shown - limit === 1 ? "" : "s"})
              </button>
            )}

            <p style={{ fontSize:11, color:"#64748b", marginTop:12, lineHeight:1.5 }}>
              Each change compares the Style Ledger at the end of a day with the day before (today: with the ledger now, checked every 10 minutes). Lines are per production PO and style. History starts {_auditDay(AUDIT_RANGE_START, { month:"short", day:"numeric", year:"numeric" })}.
              {srcTracker ? ` Before ${data && data.own_since ? _auditDay(data.own_since, { month:"short", day:"numeric", year:"numeric" }) : "Nov 9, 2026"} the history compares units, ex-factory dates and brands; PO name, shipment #, port date and warehouse changes show from then on.` : ""}
            </p>
          </>
        )}
      </div>
    );
  };

  return (
    <div style={{ maxWidth:640, margin:"0 auto", paddingBottom:16 }}>
      {/* Changes / Swatch Cards / All POs */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:4, background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.08)", borderRadius:12, padding:4, marginBottom:12 }}>
        {[["changes", "📋 Changes", AC], ["cards", "🎨 Swatch Cards", "#f472b6"], ["ledger", "📦 All POs", "#a5b4fc"]].map(([k, label, c]) => {
          const on = seg === k;
          return (
            <button key={k} onClick={() => set({ seg:k })} style={{
              padding:"10px 4px", borderRadius:9, fontSize:12, fontWeight:800, cursor:"pointer", transition:"all .15s", whiteSpace:"nowrap",
              border: on ? `1.5px solid ${c}` : "1.5px solid transparent", background: on ? `${c}22` : "transparent", color: on ? c : "#94a3b8"
            }}>{label}</button>
          );
        })}
      </div>
      {seg === "changes" && renderChanges()}
      {seg === "cards" && renderCardsSeg()}
      {seg === "ledger" && (
        <ProductionRecapView productionData={productionData} openOrdersData={openOrdersData} styleOverrides={styleOverrides} inventory={inventory} onStyleClick={onStyleClick} />
      )}
      {renderSheet()}
    </div>
  );
}

// ═══════════════════════════════════════════
// OVERSEAS SUMMARY VIEW
// ═══════════════════════════════════════════
// Cross-brand overseas shipment overview. Flow expansion always on — every
// production order/delivery appears as its own row. Mirrors the desktop tool:
// search by SKU/PO/production ref, filter by brand & customer, sort by date.
// ═══════════════════════════════════════════
function OverseasSummaryView({ inventory, overseasBrands, productionData, suppressionOverrides, deductionAssignments, styleOverrides, colorMap, brands, onItemClick, dateWindow = EMPTY_DATE_WINDOW, onDateWindowChange, factories = [], onFactoriesChange }) {
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [sortBy, setSortBy] = useState("arrival-asc");
  const [searchDebounced, setSearchDebounced] = useState("");

  // Debounce the search input so each keystroke doesn't rebuild the visible list
  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  // One row per production line of every style in the Overseas view, from the same build,
  // smart routing and lot split as the Inventory tab's Overseas mode (its Flow Mode rows), so
  // the two tabs show the same numbers (David, Nov 19 2026). It used to build its own rows from
  // the raw feed with a warehouse-first split, and listed a style filed twice in the feed twice.
  const flowItems = useMemo(() => {
    const items = Object.values(overseasBrands || {}).flatMap(b => b.items || []);
    const rows = expandItemsToFlowRowsForExport(items, inventory, productionData, suppressionOverrides);
    const lots = new Map();
    rows.forEach(r => lots.set(r.sku, (lots.get(r.sku) || 0) + 1));
    return rows.map(r => {
      const brand = r.brand_abbr || r.brand || "UNKNOWN";
      return {
        ...r,
        brand,
        brand_abbr: brand,
        brand_full: r.brand_full || (BRAND_MAPPING[brand] || {}).full_name || brand,
        _flow_fob_flag: !!(r._flow_lot && r._flow_lot.fob_flag),
        _flow_fob_note: (r._flow_lot && r._flow_lot.fob_note) || "",
        // the style's own figures, counted when every one of its lots is on screen
        _os_lots: lots.get(r.sku) || 1,
        _os_incoming: r.incoming || 0,
        _os_deducted: r._overseas_deducted || 0
      };
    });
  }, [overseasBrands, inventory, productionData, suppressionOverrides]);

  // Brand dropdown options (only brands present in the flow data, sorted by full name)
  const brandOpts = useMemo(() => {
    const set = new Set();
    flowItems.forEach(i => i.brand_abbr && set.add(i.brand_abbr));
    return Array.from(set).sort((a, b) => {
      const fa = (BRAND_MAPPING[a] || {}).full_name || a;
      const fb = (BRAND_MAPPING[b] || {}).full_name || b;
      return fa.localeCompare(fb);
    });
  }, [flowItems]);

  // Customer dropdown options (first 2 chars of SKU, only known customer codes)
  const customerOpts = useMemo(() => {
    const set = new Set();
    flowItems.forEach(i => {
      const prefix = (i.sku || "").substring(0, 2).toUpperCase();
      if (prefix && CUSTOMER_CODES[prefix]) set.add(prefix);
    });
    return Array.from(set).sort((a, b) => CUSTOMER_CODES[a].localeCompare(CUSTOMER_CODES[b]));
  }, [flowItems]);

  // Apply filters + sort (the factory pick last, so the picker can count the rows before it)
  const preFactory = useMemo(() => {
    let items = flowItems;
    if (dateWindowActive(dateWindow)) {
      items = items.filter(i => prodInDateWindow({ arrival: i._flow_arrival, etd: i._flow_etd }, dateWindow));
    }
    if (brandFilter) items = items.filter(i => i.brand_abbr === brandFilter);
    if (customerFilter) items = items.filter(i => (i.sku || "").substring(0, 2).toUpperCase() === customerFilter);
    if (searchDebounced) {
      const q = searchDebounced.toLowerCase();
      items = items.filter(i =>
        (i.sku || "").toLowerCase().includes(q) ||
        (i._flow_po || "").toLowerCase().includes(q) ||
        (i._flow_production || "").toLowerCase().includes(q) ||
        (i.brand_full || "").toLowerCase().includes(q)
      );
    }
    return items;
  }, [flowItems, brandFilter, customerFilter, searchDebounced, dateWindow]);
  // SKUs per factory among those rows (each row is one production line of one factory)
  const factoryCounts = useMemo(() => {
    const per = {};
    preFactory.forEach(i => {
      const f = factoryOf(i._flow_production) || FACTORY_NONE;
      (per[f] || (per[f] = new Set())).add(i.sku);
    });
    const out = {};
    Object.keys(per).forEach(f => { out[f] = per[f].size; });
    return out;
  }, [preFactory]);
  const visible = useMemo(() => {
    let items = preFactory;
    if (factories.length) {
      const fac = new Set(factories);
      items = items.filter(i => fac.has(factoryOf(i._flow_production) || FACTORY_NONE));
    }
    const sorted = [...items];
    if (sortBy === "arrival-asc") sorted.sort((a, b) => (a._flow_arrival || new Date("2099")) - (b._flow_arrival || new Date("2099")));
    else if (sortBy === "arrival-desc") sorted.sort((a, b) => (b._flow_arrival || new Date("1970")) - (a._flow_arrival || new Date("1970")));
    else if (sortBy === "etd-asc") sorted.sort((a, b) => (a._flow_etd || new Date("2099")) - (b._flow_etd || new Date("2099")));
    else if (sortBy === "etd-desc") sorted.sort((a, b) => (b._flow_etd || new Date("1970")) - (a._flow_etd || new Date("1970")));
    return sorted;
  }, [preFactory, factories, sortBy]);

  // Stats. A style with every lot on screen counts its own figures, so an oversold style keeps
  // its negative and the totals match the Inventory tab's Overseas view; a style a filter cuts
  // counts the lots shown.
  const osTotals = (() => {
    const per = new Map();
    visible.forEach(i => {
      const e = per.get(i.sku) || { n: 0, units: 0, ded: 0, ats: 0, row: i };
      e.n++; e.units += i._flow_units || 0; e.ded += i._flow_deducted || 0; e.ats += i.total_ats || 0;
      per.set(i.sku, e);
    });
    let units = 0, ded = 0, ats = 0;
    per.forEach(e => {
      if (e.n >= (e.row._os_lots || 1)) {
        units += e.row._os_incoming; ded += e.row._os_deducted; ats += e.row._os_incoming - e.row._os_deducted;
      } else {
        units += e.units; ded += e.ded; ats += e.ats;
      }
    });
    return { units, ded, ats };
  })();
  const totalUnits = osTotals.units;
  const totalAts = osTotals.ats;
  const totalDeducted = osTotals.ded;
  const uniqueSkus = new Set(visible.map(i => i.sku)).size;
  const uniqueBrands = new Set(visible.map(i => i.brand_abbr)).size;

  if (productionData.length === 0) {
    return (
      <div style={{ textAlign:"center", padding:80, color:"#64748b" }}>
        <p style={{ fontSize:56, marginBottom:16 }}>🚢</p>
        <p style={{ fontSize:20, fontWeight:700, color:"#e2e8f0", marginBottom:8 }}>No Overseas Data</p>
        <p style={{ fontSize:14, color:"#94a3b8" }}>Production data is loading or unavailable</p>
      </div>
    );
  }

  const inputStyle = {
    background:"rgba(255,255,255,.06)",
    border:"1px solid rgba(255,255,255,.12)",
    borderRadius:8, padding:"8px 12px", fontSize:13,
    color:"#e2e8f0", outline:"none", width:"100%"
  };
  const selectStyle = { ...inputStyle, appearance:"none", WebkitAppearance:"none", paddingRight:24 };
  const statCardStyle = { background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:12, padding:"12px 8px", textAlign:"center" };

  // Group flow rows by date for date-separator headers (matches desktop summary)
  const useEtd = sortBy.startsWith("etd");
  let lastDateStr = null;

  return (
    <div style={{ paddingBottom:16 }}>
      {/* Summary stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:8, marginBottom:10 }}>
        <div style={statCardStyle}>
          <div style={{ fontSize:22, fontWeight:800, color:"#f59e0b" }}>{visible.length}</div>
          <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Production Orders</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:22, fontWeight:800, color:"#0ea5e9" }}>{uniqueSkus}</div>
          <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Unique SKUs</div>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize:22, fontWeight:800, color:"#a855f7" }}>{uniqueBrands}</div>
          <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Brands</div>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns: totalDeducted > 0 ? "repeat(3, 1fr)" : "repeat(2, 1fr)", gap:8, marginBottom:14 }}>
        <div style={statCardStyle}>
          <div style={{ fontSize:18, fontWeight:800, color:"#34d399" }}>{totalUnits.toLocaleString()}</div>
          <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Produced</div>
        </div>
        {totalDeducted > 0 && (
          <div style={statCardStyle}>
            <div style={{ fontSize:18, fontWeight:800, color:"#f87171" }}>−{totalDeducted.toLocaleString()}</div>
            <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Deducted</div>
          </div>
        )}
        <div style={statCardStyle}>
          <div style={{ fontSize:18, fontWeight:800, color:"#10b981" }}>{totalAts.toLocaleString()}</div>
          <div style={{ fontSize:9, fontWeight:700, color:"#64748b", textTransform:"uppercase" }}>Flow ATS</div>
        </div>
      </div>

      {onDateWindowChange && <DateWindowPanel value={dateWindow} onChange={onDateWindowChange} />}
      {onFactoriesChange && <FactoryPanel value={factories} onChange={onFactoriesChange} counts={factoryCounts} />}

      {/* Search */}
      <input
        type="text" placeholder="🔍 Search SKU, PO #, production ref…"
        value={search} onChange={e => setSearch(e.target.value)}
        style={{ ...inputStyle, marginBottom:8 }}
      />

      {/* Brand / Customer / Sort dropdowns */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
        <select value={brandFilter} onChange={e => setBrandFilter(e.target.value)} style={selectStyle}>
          <option value="">All Brands</option>
          {brandOpts.map(b => (
            <option key={b} value={b}>{(BRAND_MAPPING[b] || {}).full_name || b}</option>
          ))}
        </select>
        <select value={customerFilter} onChange={e => setCustomerFilter(e.target.value)} style={selectStyle}>
          <option value="">All Customers</option>
          {customerOpts.map(c => (
            <option key={c} value={c}>{CUSTOMER_CODES[c]}</option>
          ))}
        </select>
      </div>
      <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...selectStyle, marginBottom:14 }}>
        <option value="arrival-asc">Arrival ↑ (Soonest)</option>
        <option value="arrival-desc">Arrival ↓ (Latest)</option>
        <option value="etd-asc">Ex-Factory ↑ (Soonest)</option>
        <option value="etd-desc">Ex-Factory ↓ (Latest)</option>
      </select>

      {/* Flow rows with date-group separators */}
      {visible.length === 0 ? (
        <div style={{ textAlign:"center", padding:40, color:"#64748b" }}>
          <p style={{ fontSize:14 }}>No production orders match the filters</p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {visible.map((item, idx) => {
            const dateObj = useEtd ? item._flow_etd : item._flow_arrival;
            const dateStr = dateObj ? formatDateShort(dateObj) : "No Date";
            const showHeader = dateStr !== lastDateStr;
            lastDateStr = dateStr;
            const etdStr = item._flow_etd ? formatDateShort(item._flow_etd) : "—";
            const arrStr = item._flow_arrival ? formatDateShort(item._flow_arrival) : "—";
            const ci = colorMap && colorMap[item.sku] ? colorMap[item.sku] : null;
            const colorDisplay = ci ? (ci.display || "") : "";
            const imgUrl = getImageUrl(item, styleOverrides);
            const fit = getFitFromSKU(item.sku, styleOverrides);

            return (
              <Fragment key={`${item.sku}-${item._flow_production}-${idx}`}>
                {showHeader && (
                  <div style={{
                    background:"linear-gradient(90deg, rgba(245,158,11,.15), rgba(245,158,11,.05))",
                    border:"1px solid rgba(245,158,11,.3)", borderRadius:10,
                    padding:"8px 12px", marginTop: idx === 0 ? 0 : 6,
                    fontSize:12, fontWeight:800, color:"#fbbf24",
                    display:"flex", justifyContent:"space-between", alignItems:"center"
                  }}>
                    <span>📅 {useEtd ? "Ex-Factory" : "Arriving"}: {dateStr}</span>
                  </div>
                )}
                <div
                  onClick={() => onItemClick && onItemClick(item)}
                  style={{
                    background:"rgba(255,255,255,.04)",
                    border:"1px solid rgba(255,255,255,.08)",
                    borderRadius:12, padding:10,
                    display:"flex", gap:10, cursor: onItemClick ? "pointer" : "default"
                  }}
                >
                  <ImageWithFallback src={imgUrl} alt={item.sku} style={{ width:60, height:60, objectFit:"contain", borderRadius:8, background:"#f8fafc", flexShrink:0 }} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", gap:8, marginBottom:3 }}>
                      <span style={{ fontSize:13, fontWeight:800, color:"#e2e8f0", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{item.sku}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:"#a855f7", flexShrink:0 }}>{item.brand_abbr}</span>
                    </div>
                    {colorDisplay && (
                      <div style={{ fontSize:11, color:"#94a3b8", marginBottom:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{colorDisplay}</div>
                    )}
                    {fit && fit !== "N/A" && (
                      <div style={{ fontSize:10, color:"#64748b", marginBottom:4 }}>{fit}</div>
                    )}
                    <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginBottom:4 }}>
                      {item._flow_production && (
                        <span style={{ fontSize:10, background:"rgba(245,158,11,.15)", color:"#fbbf24", padding:"2px 6px", borderRadius:6, fontWeight:700 }}>
                          PO# {item._flow_production}
                        </span>
                      )}
                      {item._flow_po && (
                        <span style={{ fontSize:10, background:"rgba(99,102,241,.15)", color:"#a5b4fc", padding:"2px 6px", borderRadius:6, fontWeight:600 }}>
                          {item._flow_po}
                        </span>
                      )}
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:6 }}>
                      <div style={{ fontSize:10, color:"#64748b" }}>
                        {item._flow_fob_flag
                          ? <>Ex-Fac <strong style={{ background:"#1e3a8a",color:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong> · Arr <strong style={{ background:"#1e3a8a",color:"#dbeafe",padding:"0 5px",borderRadius:3 }}>FOB</strong></>
                          : <>Ex-Fac <strong style={{ color:"#cbd5e1" }}>{etdStr}</strong> · Arr <strong style={{ color:"#cbd5e1" }}>{arrStr}</strong></>}
                      </div>
                      <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                        <span style={{ fontSize:11, fontWeight:700, color:"#94a3b8" }}>{(item._flow_units||0).toLocaleString()}</span>
                        {item._flow_deducted > 0 && (
                          <span style={{ fontSize:11, fontWeight:700, color:"#f87171" }}>−{item._flow_deducted.toLocaleString()}</span>
                        )}
                        <span style={{ fontSize:12, fontWeight:800, color: item.total_ats > 0 ? "#10b981" : "#64748b" }}>
                          ={Math.max(0, item.total_ats).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// INVENTORY AGING TAB (David, Nov 9 2026): "on the main inventory platform we have an aging
// inventory report tool under analytics, can you please add that as a 6th button on the bottom
// of the mobile app ... all i need to see is to be able to filter by brand, and then be able to
// click on the different ranges and then scroll down to see the SKUs and the info on them ...
// show the image, brand, on hand, units age within the time frame select (or multiple time frames
// if none selected), oldest lot date, free now (ATS), and sold last 12m".
// A phone port of the desktop's Inventory Aging (index.html _ag*) with its default method, "By
// lot": every JTW / TR / DCW lot from /api/inventory-aging is aged by its own receive date
// (365-day years), and the list has one row per base style (sizes roll up, as on the desktop).
// Free now (ATS) = the base style's warehouse units available to sell now, smart routed (whAts
// in the same payload). Sold last 12m = /api/inventory-aging/sold: units invoiced net of
// returns over the 12 full months before today, per sales key (an aging base finds its key the
// desktop's way, _agSalesKey). Admins only, like the desktop's money columns.
// ─────────────────────────────────────────────────────────────────────────────
const AGING_BUCKETS = [
  { label:"Under 1 month", short:"Under 1 mo", min:0 },
  { label:"1 to 3 months", short:"1-3 mo", min:30 },
  { label:"3 to 6 months", short:"3-6 mo", min:90 },
  { label:"6 to 12 months", short:"6-12 mo", min:180 },
  { label:"1 to 2 years", short:"1-2 yrs", min:365 },
  { label:"2 to 3 years", short:"2-3 yrs", min:730 },
  { label:"3 years or more", short:"3+ yrs", min:1095 },
];
// newer = greys and greens, older = ambers and reds (the desktop's colours, a little lighter
// where text sits on the dark background)
const AGING_COLORS = ["#94a3b8", "#86efac", "#22c55e", "#fbbf24", "#f97316", "#ef4444", "#b91c1c"];
const AGING_TEXT = ["#cbd5e1", "#86efac", "#4ade80", "#fbbf24", "#fb923c", "#f87171", "#fca5a5"];
const AGING_BRAND_ALIAS = { NM:"NICOLE", KLP:"KL" };   // ATS brand names that are not brand keys
const AGING_PHOTO_STYLE_RE = /^[A-Z0-9]{2}[A-Z]{4}[A-Z0-9]{3}[A-Z]{2,4}/;
const AGING_SALES_MODERN_RE = /^[A-Z]{6}\d{3}[A-Z]{2,3}$/;
const AGING_SALES_SIZE_SEG_RE = /^(\d{1,2}(\.\d)?|\d{2}\/\d{2}|XS|S|M|L|XL|XXL|XXXL|[2-4]XL|LT|XLT|[2-3]XLT)$/;
const AGING_FLAG_NOTE = {
  restored: "Date restored from before the 3/18/2026 JTW count",
  count_date: "Dated by the 3/18/2026 physical count, so probably older",
  bad_date_fixed: "The file had an impossible date, so another lot's date is used",
  bad_date: "The file had an impossible date, so this lot is undated",
  reset: "Dated by a transfer, recount or return, so probably older",
};
const AGING_SORTS = [
  { k:"units", label:"Most units" },
  { k:"oldest", label:"Oldest lot first" },
  { k:"free", label:"Most free now (ATS)" },
  { k:"sold", label:"Most sold last 12m", sold:true },
  { k:"unsold", label:"Least sold last 12m", sold:true },
];
const EMPTY_AGING_VIEW = { brand:"", bucket:-1, sort:"units", open:"" };
const AGING_FRESH_MS = 10 * 60 * 1000;
let _agingCache = null;       // { at, idx }: the aging payload as lookups
let _agingSoldCache = null;   // { at, data } or { at, ttl, denied, err }

const _agingHas = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
function _agingDayNum(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null;
}
function _agingFmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric", timeZone:"UTC" }) : "";
}
function _agingFmtMonth(ym) {
  const m = /^(\d{4})-(\d{2})/.exec(String(ym || ""));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString("en-US", { month:"short", year:"numeric", timeZone:"UTC" }) : "";
}
function _agingAge(days) {
  if (days == null) return "";
  if (days < 60) return `${days} day${days === 1 ? "" : "s"} old`;
  const months = Math.floor(days / 30.4375);
  if (months < 12) return `${months} months old`;
  const y = Math.floor(months / 12), mo = months % 12;
  return `${y} year${y === 1 ? "" : "s"}${mo ? ` ${mo} month${mo === 1 ? "" : "s"}` : ""} old`;
}
function _agingBrandName(raw) {
  // the desktop's _agBrandName: ATS brand → platform brand name
  const b = String(raw || "").toUpperCase().trim();
  if (!b) return "Other / unknown";
  const key = AGING_BRAND_ALIAS[b] || b;
  if (BRAND_MAPPING[key]) return BRAND_MAPPING[key].full_name;
  const code = SKU_BRAND_CODE_MAP[b];
  if (code && BRAND_MAPPING[code]) return BRAND_MAPPING[code].full_name;
  for (const k of Object.keys(BRAND_MAPPING)) {
    const n = BRAND_MAPPING[k].full_name.toUpperCase();
    if (n === b || n.replace(/[.'\-]/g, "") === b) return BRAND_MAPPING[k].full_name;
  }
  return b;
}
function _agingBrandKey(raw, sku) {
  // the platform brand key, for the photo route (desktop _agBrandKey)
  const b = String(raw || "").toUpperCase().trim();
  const key = AGING_BRAND_ALIAS[b] || b;
  if (BRAND_MAPPING[key]) return key;
  return SKU_BRAND_CODE_MAP[String(sku || "").toUpperCase().substring(2, 4)] || key;
}
function _agingSalesKey(style) {
  // the key the invoices file a style under (desktop _agSalesKey)
  const tok = String(style == null ? "" : style).trim().toUpperCase().split(" ")[0];
  const first = tok.split("-")[0];
  if (AGING_SALES_MODERN_RE.test(first)) return first;
  const parts = tok.split("-");
  while (parts.length > 1 && AGING_SALES_SIZE_SEG_RE.test(parts[parts.length - 1])) parts.pop();
  return parts.join("-");
}
function _agingSoldOf(sold, base) {
  // { sold, last } for an aging base: the sales key first, then the base as written (desktop _agSalesOf)
  if (!sold || !sold.sold) return null;
  let k = _agingSalesKey(base);
  if (!_agingHas(sold.sold, k) && _agingHas(sold.sold, base)) k = base;
  return { sold: Number(sold.sold[k]) || 0, last: (sold.last && sold.last[k]) || "" };
}
async function _agingGet(url, alive) {
  // GET with the server's 202 "still building" answered by asking again every 3 s (3 minutes at most)
  const t0 = Date.now();
  for (;;) {
    const r = await fetch(url, { cache:"no-store" });
    if (r.status === 202) {
      if (Date.now() - t0 > 180000) throw new Error("The server is still building this. Try again in a few minutes.");
      await new Promise(res => setTimeout(res, 3000));
      if (alive && !alive()) { const e = new Error("cancelled"); e.cancelled = true; throw e; }
      continue;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || `The server answered ${r.status}`); e.status = r.status; throw e; }
    return j;
  }
}
function _agingIndex(d) {
  // the payload's compact arrays as lookups, once per load (desktop _agBuildIndex)
  const col = (cols, name) => { const i = (cols || []).indexOf(name); return r => (i >= 0 && r ? r[i] : undefined); };
  const S = {}, L = {}, B = {};
  for (const c of ["sku", "base", "brand"]) S[c] = col(d.skuCols, c);
  for (const c of ["sku", "wh", "units", "date", "flags"]) L[c] = col(d.lotCols, c);
  for (const c of ["base", "whAts"]) B[c] = col(d.baseCols, c);
  let today = _agingDayNum(d.today);
  if (today == null) { const t = new Date(); today = Math.round(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000); }
  const okDefs = Array.isArray(d.buckets) && d.buckets.length === 7 && d.buckets.every(x => x && typeof x.min === "number");
  const mins = (okDefs ? d.buckets : AGING_BUCKETS).map(x => x.min);
  const bucketOf = days => { let i = 0; for (let j = 0; j < mins.length; j++) if (days >= mins[j]) i = j; return i; };
  const skus = {};
  const addSku = (sku, base, raw) => (skus[sku] = { sku, base: base || sku, brand: _agingBrandName(raw), brandKey: _agingBrandKey(raw, sku) });
  for (const r of d.skus || []) {
    const sku = String(S.sku(r) || "").trim();
    if (sku && !skus[sku]) addSku(sku, String(S.base(r) || "").trim(), S.brand(r));
  }
  const lots = [];
  for (const r of d.lots || []) {
    const sku = String(L.sku(r) || "").trim();
    const units = Number(L.units(r)) || 0;
    if (!sku || units <= 0) continue;
    const s = skus[sku] || addSku(sku, sku, "");
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(L.date(r) || ""));
    const date = m ? `${m[1]}-${m[2]}-${m[3]}` : null;
    const dn = _agingDayNum(date);
    const days = dn == null ? null : today - dn;
    const fl = L.flags(r);
    // no container or lot text: the TR / DCW rows can carry another lot's (Oct 15 2026 aging audit)
    lots.push({ s, units, date, days, b: days == null ? -1 : bucketOf(days), wh: String(L.wh(r) || ""),
                flags: Array.isArray(fl) ? fl.map(String) : [] });
  }
  const free = {};
  for (const r of d.bases || []) {
    const k = String(B.base(r) || "").trim();
    const w = B.whAts(r);
    if (k) free[k] = w == null || w === "" ? null : (Number(w) || 0);
  }
  const ex = d.excluded || {};
  return { today, lots, free, asOf: d.asOf, isAdmin: !!d.isAdmin, undatedLabel: ex.nj != null || ex.abfi != null ? "QA, NJ and ABFI" : "QA" };
}
function _agingCompute(X, brand, bucket) {
  // by-lot aggregation for one brand (or all) and one age range (or all), desktop _agComputeLots
  const z = () => [0, 0, 0, 0, 0, 0, 0];
  const A = { tot: z(), dated: 0, wsum: 0, undated: 0, brands: {}, styles: z(), nStyles: 0, rows: [] };
  const rows = {};
  for (const L of X.lots) {
    const s = L.s, u = L.units;
    if (L.b >= 0) A.brands[s.brand] = (A.brands[s.brand] || 0) + u;
    if (brand && s.brand !== brand) continue;
    const r = rows[s.base] || (rows[s.base] = { base: s.base, brand: s.brand, brandKey: s.brandKey, units: z(), on: 0, wsum: 0,
                                                oldest: null, undated: 0, sel: 0, lots: [], skuSet: {}, nSku: 0 });
    r.lots.push(L);
    if (!r.skuSet[s.sku]) { r.skuSet[s.sku] = 1; r.nSku++; }
    if (L.b < 0) { A.undated += u; r.undated += u; continue; }
    A.tot[L.b] += u; A.dated += u; A.wsum += L.days * u;
    r.units[L.b] += u; r.on += u; r.wsum += L.days * u;
    if (!r.oldest || L.date < r.oldest) r.oldest = L.date;
    if (bucket < 0 || L.b === bucket) r.sel += u;
  }
  const all = Object.values(rows);
  for (const r of all) {
    for (let i = 0; i < 7; i++) if (r.units[i] > 0) A.styles[i]++;
    if (r.on > 0) A.nStyles++;
  }
  A.rows = all.filter(r => bucket < 0 || r.sel > 0);
  for (const r of A.rows) {
    const on = _agingDayNum(r.oldest);
    r.oldDays = on == null ? null : X.today - on;
    r.free = _agingHas(X.free, r.base) ? X.free[r.base] : null;
  }
  return A;
}

function InventoryAgingView({ styleOverrides, value = EMPTY_AGING_VIEW, onChange }) {
  const set = patch => onChange(v => ({ ...v, ...patch }));
  const { brand, bucket, sort, open } = value;
  const AC = "#fb7185";
  const card = { background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.08)", borderRadius:14 };
  const [tick, setTick] = useState(0);
  const [limit, setLimit] = useState(30);
  const [st, setSt] = useState(() => (_agingCache ? { status:"ok", at:_agingCache.at } : { status:"loading" }));
  const [sold, setSold] = useState(_agingSoldCache);

  // the lots (kept for 10 minutes; the API rebuilds them when the hourly inventory file changes)
  useEffect(() => {
    let alive = true;
    if (_agingCache && Date.now() - _agingCache.at < AGING_FRESH_MS && !tick) { setSt({ status:"ok", at:_agingCache.at }); return; }
    if (!_agingCache) setSt({ status:"loading" });
    _agingGet(`${API_URL}/api/inventory-aging`, () => alive)
      .then(d => {
        if (!d || !d.ready) throw new Error((d && d.error) || "The aging data came back incomplete.");
        _agingCache = { at:Date.now(), idx:_agingIndex(d) };
        if (alive) setSt({ status:"ok", at:_agingCache.at });
      })
      .catch(e => {
        if (!alive || e.cancelled || _agingCache) return;
        setSt({ status:"error", err: e.status === 401 ? "Your sign-in expired. Close and reopen the app to sign in again." : (e.message || "The aging data did not load.") });
      });
    return () => { alive = false; };
  }, [tick]);

  // units sold in the last 12 months (admins; anyone else gets a 403 and the column stays off)
  useEffect(() => {
    let alive = true;
    const c = _agingSoldCache;
    if (c && Date.now() - c.at < (c.ttl || AGING_FRESH_MS) && !tick) { setSold(c); return; }
    _agingGet(`${API_URL}/api/inventory-aging/sold`, () => alive)
      .then(d => { _agingSoldCache = { at:Date.now(), data:d }; if (alive) setSold(_agingSoldCache); })
      .catch(e => {
        if (e.cancelled) return;
        const denied = e.status === 401 || e.status === 403;
        if (denied || !(_agingSoldCache && _agingSoldCache.data)) _agingSoldCache = { at:Date.now(), ttl: denied ? AGING_FRESH_MS : 60000, denied, err:e.message };
        if (alive) setSold(_agingSoldCache);
      });
    return () => { alive = false; };
  }, [tick]);

  useEffect(() => { setLimit(30); }, [brand, bucket, sort]);

  const X = st.status === "ok" && _agingCache ? _agingCache.idx : null;
  const A = useMemo(() => (X ? _agingCompute(X, brand, bucket) : null), [X, brand, bucket]);
  const soldData = sold && sold.data ? sold.data : null;
  const soldOn = !!soldData;
  const sortKey = AGING_SORTS.some(o => o.k === sort && (!o.sold || soldOn)) ? sort : "units";
  const rows = useMemo(() => {
    if (!A) return [];
    const out = A.rows.map(r => ({ r, s: soldData ? _agingSoldOf(soldData, r.base) : null }));
    const get = {
      units: x => (bucket >= 0 ? x.r.sel : x.r.on),
      oldest: x => (x.r.oldDays == null ? -1 : x.r.oldDays),
      free: x => (x.r.free == null ? -Infinity : x.r.free),
      sold: x => (x.s ? x.s.sold : -Infinity),
      unsold: x => (x.s ? -x.s.sold : -Infinity),
    }[sortKey];
    out.sort((a, b) => (get(b) - get(a)) || (b.r.on - a.r.on) || a.r.base.localeCompare(b.r.base));
    return out;
  }, [A, soldData, sortKey, bucket]);
  const brandList = useMemo(() => {
    if (!A) return [];
    const list = Object.entries(A.brands).filter(([, u]) => u > 0).sort((a, b) => b[1] - a[1]);
    if (brand && !list.some(([b]) => b === brand)) list.push([brand, 0]);
    return list;
  }, [A, brand]);

  if (st.status === "loading") return <LoadingSpinner text="Reading the warehouse lots..." />;
  if (st.status === "error" || !A) {
    return (
      <div style={{ ...card, padding:"28px 16px", textAlign:"center", maxWidth:720, margin:"0 auto" }}>
        <div style={{ fontSize:14, fontWeight:700, color:"#fca5a5" }}>{st.err || "The aging data did not load."}</div>
        <button onClick={() => setTick(t => t + 1)} style={{ marginTop:12, padding:"8px 14px", borderRadius:9, border:"1px solid rgba(255,255,255,.2)", background:"transparent", color:"#e2e8f0", fontWeight:700, cursor:"pointer" }}>Try again</button>
      </div>
    );
  }

  const n = v => Math.round(Number(v) || 0).toLocaleString("en-US");
  const pctTxt = (part, whole) => { if (!whole || !part) return "0%"; const p = 100 * part / whole; return p < 1 ? "<1%" : `${Math.round(p)}%`; };
  const allBrands = brandList.reduce((sm, [, u]) => sm + u, 0);
  const asOfTxt = (() => { const t = new Date(X.asOf || ""); return isNaN(t.getTime()) ? "" : t.toLocaleString("en-US", { month:"short", day:"numeric", hour:"numeric", minute:"2-digit" }); })();
  const avgAge = A.dated ? Math.round(A.wsum / A.dated) : null;

  const tile = (i) => {
    const all = i < 0;
    const u = all ? A.dated : A.tot[i];
    const on = bucket === i;
    const color = all ? AC : AGING_COLORS[i];
    const usable = all || u > 0 || on;
    const nst = all ? A.nStyles : A.styles[i];
    return (
      <button key={i} onClick={() => set({ bucket: all || on ? -1 : i, open:"" })} disabled={!usable} style={{
        textAlign:"left", padding:"8px 10px 8px 13px", borderRadius:12, minWidth:0, position:"relative", overflow:"hidden",
        cursor: usable ? "pointer" : "default", opacity: usable ? 1 : .45,
        border: on ? `1.5px solid ${color}` : "1.5px solid rgba(255,255,255,.07)",
        background: on ? `${color}29` : "rgba(255,255,255,.04)"
      }}>
        <span style={{ position:"absolute", left:0, top:0, bottom:0, width:4, background:color }} />
        <div style={{ fontSize:11, fontWeight:700, color: on ? "#f1f5f9" : "#94a3b8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{all ? "All ages" : AGING_BUCKETS[i].label}</div>
        <div style={{ fontSize:18, fontWeight:800, color: u ? (all ? "#f1f5f9" : AGING_TEXT[i]) : "#475569", lineHeight:1.25 }}>{n(u)}</div>
        <div style={{ fontSize:10, fontWeight:700, color:"#64748b", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
          {all ? `${n(nst)} styles${avgAge != null ? ` · avg ${n(avgAge)} days` : ""}` : `${pctTxt(u, A.dated)} · ${n(nst)} style${nst === 1 ? "" : "s"}`}
        </div>
        {!all && <div style={{ height:3, borderRadius:2, background:"rgba(255,255,255,.07)", marginTop:5 }}><div style={{ width:`${A.dated ? Math.min(100, 100 * u / A.dated) : 0}%`, minWidth: u ? 2 : 0, height:"100%", borderRadius:2, background:color }} /></div>}
      </button>
    );
  };

  const stat = (label, val, sub, extra) => (
    <div style={{ background:"rgba(0,0,0,.2)", borderRadius:9, padding:"6px 9px", minWidth:0, ...extra }}>
      <div style={{ fontSize:10, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:".03em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{label}</div>
      <div style={{ fontSize:14.5, fontWeight:800, color:"#e2e8f0", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{val}</div>
      {sub ? <div style={{ fontSize:10, color:"#64748b", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{sub}</div> : null}
    </div>
  );

  const renderLots = r => {
    const lots = r.lots.slice().sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")) || b.units - a.units);
    return (
      <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", background:"rgba(0,0,0,.18)", padding:"6px 12px 10px" }}>
        <div style={{ fontSize:10, fontWeight:800, color:"#64748b", textTransform:"uppercase", letterSpacing:".04em", margin:"4px 0 2px" }}>Lots, oldest first</div>
        {lots.map((L, li) => {
          const dim = bucket >= 0 && L.b !== bucket;
          return (
            <div key={li} style={{ display:"flex", gap:8, padding:"7px 0", borderTop: li ? "1px solid rgba(255,255,255,.05)" : "none", opacity: dim ? .45 : 1 }}>
              <span style={{ width:8, height:8, borderRadius:2, marginTop:5, flexShrink:0, background: L.b >= 0 ? AGING_COLORS[L.b] : "#475569" }} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", justifyContent:"space-between", gap:8 }}>
                  <span style={{ fontSize:12.5, fontWeight:700, color:"#e2e8f0" }}>{L.wh} · {L.date ? _agingFmtDate(L.date) : "No date"}</span>
                  <span style={{ fontSize:13, fontWeight:800, color:"#e2e8f0", flexShrink:0 }}>{n(L.units)}</span>
                </div>
                <div style={{ fontSize:11, color:"#94a3b8", wordBreak:"break-all" }}>
                  {[L.days != null ? _agingAge(L.days) : "", r.nSku > 1 ? L.s.sku : ""].filter(Boolean).join(" · ")}
                </div>
                {L.flags.map(fl => <div key={fl} style={{ fontSize:10.5, color:"#fbbf24" }}>⚠ {AGING_FLAG_NOTE[fl] || fl}</div>)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderRow = ({ r, s }) => {
    const isOpen = open === r.base;
    const ov = getStyleOverride(r.base, styleOverrides);
    const photo = AGING_PHOTO_STYLE_RE.test(r.base) || (ov && ov.image) ? getImageUrl({ sku:r.base, brand_abbr:r.brandKey }, styleOverrides) : "";
    const mix = r.units.map((u, i) => [u, i]).filter(([u]) => u > 0).reverse();
    return (
      <div key={r.base} style={{ ...card, marginBottom:8, overflow:"hidden" }}>
        <div onClick={() => set({ open: isOpen ? "" : r.base })} style={{ padding:12, cursor:"pointer" }}>
          <div style={{ display:"flex", gap:12 }}>
            <div style={{ width:66, height:82, flexShrink:0, borderRadius:10, background:"#f8fafc", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
              {photo
                ? <img src={photo} alt={r.base} loading="lazy" style={{ width:"100%", height:"100%", objectFit:"contain" }} onError={ev => { ev.target.style.visibility = "hidden"; }} />
                : <span style={{ fontSize:24, opacity:.35 }}>👕</span>}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:"flex", justifyContent:"space-between", gap:8, alignItems:"baseline" }}>
                <span style={{ fontFamily:"monospace", fontWeight:800, fontSize:13.5, color:"#f1f5f9", wordBreak:"break-all" }}>{r.base}</span>
                <span style={{ fontSize:10, color:"#64748b", flexShrink:0 }}>{isOpen ? "▲" : "▼"}</span>
              </div>
              <div style={{ fontSize:11.5, fontWeight:600, color:"#94a3b8", marginBottom:6 }}>{r.brand}{r.nSku > 1 ? ` · ${r.nSku} SKUs` : ""}</div>
              {bucket >= 0 ? (
                <div style={{ marginBottom:6 }}>
                  <div style={{ fontSize:10.5, fontWeight:700, color:"#94a3b8" }}>{AGING_BUCKETS[bucket].label}</div>
                  <div style={{ fontSize:19, fontWeight:800, color:AGING_TEXT[bucket], lineHeight:1.2 }}>{n(r.sel)} <span style={{ fontSize:11, fontWeight:700, color:"#94a3b8" }}>units</span></div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:2, marginBottom:6 }}>
                  {mix.map(([u, i]) => (
                    <div key={i} style={{ display:"flex", alignItems:"center", gap:6, fontSize:12 }}>
                      <span style={{ width:8, height:8, borderRadius:2, background:AGING_COLORS[i], flexShrink:0 }} />
                      <span style={{ color:"#94a3b8", flex:1, minWidth:0 }}>{AGING_BUCKETS[i].label}</span>
                      <strong style={{ color:AGING_TEXT[i] }}>{n(u)}</strong>
                    </div>
                  ))}
                  {!mix.length && <span style={{ fontSize:12, color:"#94a3b8" }}>No dated units</span>}
                </div>
              )}
              {r.on > 0 && (
                <div style={{ display:"flex", height:6, borderRadius:3, overflow:"hidden", background:"rgba(255,255,255,.06)" }}>
                  {r.units.map((u, i) => (u > 0 ? <div key={i} style={{ width:`${100 * u / r.on}%`, background:AGING_COLORS[i], opacity: bucket < 0 || bucket === i ? 1 : .3 }} /> : null))}
                </div>
              )}
            </div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:6, marginTop:10 }}>
            {stat("On hand", n(r.on), r.undated ? `+${n(r.undated)} undated` : "")}
            {stat("Free now (ATS)", r.free == null ? "-" : n(r.free))}
            {stat("Oldest lot", r.oldest ? _agingFmtDate(r.oldest) : "-", r.oldDays != null ? _agingAge(r.oldDays) : "", soldOn ? null : { gridColumn:"1 / -1" })}
            {soldOn && stat("Sold last 12m", s ? n(s.sold) : "-", s && s.last ? `last sold ${_agingFmtMonth(s.last)}` : "no sales on record")}
          </div>
        </div>
        {isOpen && renderLots(r)}
      </div>
    );
  };

  const shown = rows.slice(0, limit);
  const left = rows.length - shown.length;
  const strong = t => <strong style={{ color:"#e2e8f0" }}>{t}</strong>;
  return (
    <div style={{ maxWidth:720, margin:"0 auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8, margin:"0 2px 4px" }}>
        <div style={{ fontSize:16, fontWeight:800, color:"#f1f5f9" }}>How old the warehouse stock is</div>
        <button onClick={() => setTick(t => t + 1)} style={{ fontSize:11, fontWeight:700, color:"#94a3b8", background:"transparent", border:"none", cursor:"pointer", padding:0, flexShrink:0 }} aria-label="Reload">↻</button>
      </div>
      <div style={{ fontSize:11.5, color:"#64748b", margin:"0 2px 10px" }}>JTW, TR and DCW{asOfTxt ? ` · inventory file of ${asOfTxt}` : ""}</div>

      <div style={{ display:"flex", gap:8, alignItems:"flex-start", fontSize:12, color:"#94a3b8", lineHeight:1.45, margin:"0 0 12px", padding:"9px 11px", borderRadius:10, background:"rgba(251,113,133,.07)", border:"1px solid rgba(251,113,133,.2)" }}>
        <span style={{ fontSize:13, lineHeight:1.3 }}>ℹ️</span>
        <span>Every lot is aged by the day it was received. {strong("Tap an age range")} to see only the styles with stock that old. Tap it again, or {strong("All ages")}, to see every style.</span>
      </div>

      <select value={brand} onChange={ev => set({ brand:ev.target.value, open:"" })} style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px", border:"2px solid rgba(255,255,255,.12)", borderRadius:10, fontSize:16, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", outline:"none", cursor:"pointer", colorScheme:"dark", marginBottom:10 }}>
        <option value="">🏷️ All brands · {n(allBrands)} units</option>
        {brandList.map(([b, u]) => <option key={b} value={b}>{b} · {n(u)} units</option>)}
      </select>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:6, marginBottom:14 }}>
        {tile(-1)}
        {AGING_BUCKETS.map((_, i) => tile(i))}
      </div>

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, flexWrap:"wrap", margin:"0 2px 8px" }}>
        <span style={{ fontSize:12.5, fontWeight:700, color:"#94a3b8" }}>
          {n(rows.length)} style{rows.length === 1 ? "" : "s"}{bucket >= 0 ? <> with stock {strong(AGING_BUCKETS[bucket].label.toLowerCase())} old</> : ""}{brand ? <> · {strong(brand)}</> : ""}
        </span>
        <select value={sortKey} onChange={ev => set({ sort:ev.target.value })} style={{ padding:"6px 8px", border:"1px solid rgba(255,255,255,.14)", borderRadius:8, fontSize:13, fontWeight:600, background:"rgba(255,255,255,.06)", color:"#e2e8f0", colorScheme:"dark", cursor:"pointer", maxWidth:"100%" }}>
          {AGING_SORTS.filter(o => !o.sold || soldOn).map(o => <option key={o.k} value={o.k}>{o.k === "units" && bucket >= 0 ? "Most units in this range" : o.k === "units" ? "Most units on hand" : o.label}</option>)}
        </select>
      </div>
      {sold && sold.err && !sold.denied && !soldOn && <div style={{ fontSize:11.5, color:"#fbbf24", margin:"0 2px 8px" }}>Units sold did not load ({sold.err}). <button onClick={() => setTick(t => t + 1)} style={{ fontSize:11.5, fontWeight:700, color:"#fbbf24", background:"transparent", border:"none", textDecoration:"underline", cursor:"pointer", padding:0 }}>Try again</button></div>}

      {shown.map(renderRow)}
      {!rows.length && <div style={{ ...card, padding:"24px 16px", textAlign:"center", fontSize:13, color:"#94a3b8" }}>No styles in this range.</div>}
      {left > 0 && (
        <button onClick={() => setLimit(l => l + 30)} style={{ width:"100%", padding:"11px 0", borderRadius:12, border:"1px solid rgba(255,255,255,.14)", background:"rgba(255,255,255,.05)", color:"#e2e8f0", fontSize:13, fontWeight:700, cursor:"pointer", marginTop:2 }}>
          Show more ({n(Math.min(30, left))} of {n(left)} left)
        </button>
      )}

      <div style={{ fontSize:11, color:"#64748b", lineHeight:1.5, margin:"14px 2px 0" }}>
        On hand = units in JTW, TR and DCW lots, each lot aged by its receive date. Free now (ATS) = warehouse units available to sell now for the style, smart routed.
        {soldOn ? ` Sold last 12m = units invoiced, net of returns, ${_agingFmtMonth(soldData.from)} to ${_agingFmtMonth(soldData.to)}.` : ""}
        {` ${X.undatedLabel} stock has no receive date and is not counted.`} Tap a style to see its lots.
      </div>
    </div>
  );
}

export default function VersaInventoryApp() {
  const [view, setView] = useState("loading"); // loading, brands, inventory, detail
  const [inventory, setInventory] = useState([]);
  const [brands, setBrands] = useState({});
  const [currentBrand, setCurrentBrand] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [routingItem, setRoutingItem] = useState(null);
  const [filterMode, setFilterMode] = useState("all");
  const [flowMode, setFlowMode] = useState(false);
  const [dateWindow, setDateWindowRaw] = useState(EMPTY_DATE_WINDOW);   // overseas arrival / ex-factory filter
  // The Color / Fabric drill filters are frozen SKU sets taken from the windowed list, so a
  // new window clears them first, as a new category does (David, Sep 17 2026).
  const setDateWindow = useCallback(w => {
    setColorCategoryFilter(null); setFabricCodeFilter(null);
    setDateWindowRaw(w);
  }, []);
  // overseas Factories picker ([] = every factory); shared by the Inventory tab's Overseas
  // view and the Overseas tab like the dates, and a new pick clears the drill filters the same way
  const [factoryPicks, setFactoryPicksRaw] = useState([]);
  const setFactoryPicks = useCallback(f => {
    setColorCategoryFilter(null); setFabricCodeFilter(null);
    setFactoryPicksRaw(sortFactoryPicks(f));
  }, []);
  const [calView, setCalView] = useState(EMPTY_CAL_VIEW);   // Calendar tab: date, factory, Day/Week/Month/Year, shown day
  const [agingView, setAgingView] = useState(EMPTY_AGING_VIEW);   // Aging tab: brand, age range, sort, open style
  const [auditView, setAuditView] = useState(EMPTY_AUDIT_VIEW);   // Production Audit tab: segment, Day/Week/Month, day, factory, filters
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("ats-desc");
  const [syncStatus, setSyncStatus] = useState({ text: "⏳ Connecting...", type: "loading" });
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [toast, setToast] = useState(null);
  const [fitFilter, setFitFilter] = useState([]);
  const [fabricFilter, setFabricFilter] = useState([]);
  const [productionData, setProductionData] = useState([]);
  const [colorMap, setColorMap] = useState({});
  const [allocationData, setAllocationData] = useState([]);
  const [apoData, setApoData] = useState([]);
  const [openOrdersData, setOpenOrdersData] = useState([]);
  const [suppressionOverrides, setSuppressionOverrides] = useState(new Set());
  const [bannerRules, setBannerRules] = useState([]);
  const [styleOverrides, setStyleOverrides] = useState({});
  const [, setImgVer] = useState(_imageCacheVersion);   // re-renders tiles when photo URLs move
  const [prepackDefaults, setPrepackDefaults] = useState([]);
  const [deductionAssignments, setDeductionAssignments] = useState({});
  const [showColorSummary, setShowColorSummary] = useState(false);
  const [showFabricSummary, setShowFabricSummary] = useState(false);
  const [colorCategoryFilter, setColorCategoryFilter] = useState(null); // { cat, label, skus: Set }
  const [fabricCodeFilter, setFabricCodeFilter] = useState(null);       // { code, label, skus: Set }
  const [categoryFilter, setCategoryFilter] = useState("all"); // "all", one category, or the brand page's ticked list
  const [brandCategories, setBrandCategories] = useState([]); // ticked on the brands view ([] = All Products)
  // All Brands page: the ticked brands ([] = every brand), kept in brand order. A new pick
  // clears the Color / Fabric drill filters, as a new category, date or factory does.
  const [allBrandPicks, setAllBrandPicksRaw] = useState([]);
  const setAllBrandPicks = useCallback(p => {
    setColorCategoryFilter(null); setFabricCodeFilter(null);
    setAllBrandPicksRaw(sortBrands(p.map(a => [a, BRAND_MAPPING[a] || {}])).map(e => e[0]));
  }, []);
  const [allBrandsShown, setAllBrandsShown] = useState({ key: "", n: ALL_BRANDS_PAGE });   // All Brands page: styles drawn, for which list
  const [showExport, setShowExport] = useState(false);
  const [activeTab, setActiveTab] = useState("inventory"); // "inventory" | "production" | "overseas" | "analytics" | "calendar" | "aging"
  const [poIds, setPoIds] = useState([]);           // the POs on the PO screen (buildPoIndex ids)
  const [poMissing, setPoMissing] = useState([]);   // typed or pasted POs that matched nothing
  // Customer open orders load once at start; the PO search says when they are still loading
  // or did not load, and can try again (the orders API can be slow to wake up).
  const [ordersStatus, setOrdersStatus] = useState("loading"); // loading | ok | failed
  const loadOpenOrders = useCallback(async (timeoutMs = 12000, background = false) => {
    // a background refresh keeps the screen as it is: no "loading", and the old orders stay on a failure
    if (!background) setOrdersStatus("loading");
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), timeoutMs);
    try {
      const resp = await fetch(`${ORDERS_API_URL}/api/orders`, { signal: c.signal });
      if (!resp.ok) throw new Error(`Status ${resp.status}`);
      const json = await resp.json();
      if (!_unchangedFeed("orders", json.orders || [])) setOpenOrdersData(json.orders || []);
      setOrdersStatus("ok");
      console.log("✓ Open orders loaded:", (json.orders || []).length, "rows");
    } catch (e) {
      console.warn("Open orders unavailable:", e.message);
      if (!background) setOrdersStatus("failed");
    } finally { clearTimeout(t); }
  }, []);

  // ─── Saved Transfers (view-only, sourced from web app's localStorage) ───
  // Mobile app never writes to this — it just reads `versa_saved_transfers`
  // and surfaces pending transfers on the style tile. Refreshes on mount
  // and when the tab regains focus (so newly-saved web-app transfers appear
  // without a full page reload).
  const [savedTransfers, setSavedTransfers] = useState(() => loadSavedTransfers());
  useEffect(() => {
    const refresh = () => setSavedTransfers(loadSavedTransfers());
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh); // fires when another tab/window updates the key
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  // Re-index only when the transfers list actually changes — avoids per-card scans
  const transferIndex = useMemo(() => buildTransferIndex(savedTransfers), [savedTransfers]);

  const allItems = useMemo(() => {
    return Object.values(brands).flatMap(b => b.items || []);
  }, [brands]);

  // ─── 🎵 April 19 Easter Egg ──────────────────────────────────────────
  // Plays a hidden audio track once per session on April 19 (EST timezone).
  // Uses sessionStorage so it fires once per new app-load, not on every rerender
  // within the same session. Uses localStorage (keyed by date) as a secondary
  // guard so a refresh on the same day doesn't replay.
  // Muted auto-play is required by iOS/Android — we attach a one-time user-gesture
  // listener that unmutes and plays on first tap.
  useEffect(() => {
    try {
      // Get today's date in America/New_York (EST/EDT) — the Intl API handles DST automatically
      const nowNY = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date()); // e.g. "2026-04-19"

      const parts = nowNY.split('-');
      const month = parseInt(parts[1], 10);
      const day   = parseInt(parts[2], 10);

      // Only fire on April 19
      if (month !== 4 || day !== 19) return;

      // Guard: once per session (new load), and once per calendar day
      const sessionKey = 'easterEggPlayed_session';
      const dateKey    = 'easterEggPlayed_' + nowNY;
      if (sessionStorage.getItem(sessionKey) === '1') return;
      if (localStorage.getItem(dateKey) === '1') return;

      const audioUrl = 'https://nauticaslimfit.s3.us-east-2.amazonaws.com/Easter+Eggs/videoplayback.m4a';
      const audio = new Audio(audioUrl);
      audio.preload = 'auto';

      const markPlayed = () => {
        sessionStorage.setItem(sessionKey, '1');
        localStorage.setItem(dateKey, '1');
      };

      // Attempt 1: direct play (works if browser autoplay policy allows)
      audio.play()
        .then(markPlayed)
        .catch(() => {
          // Autoplay blocked — wait for first user interaction, then play once
          const onFirstInteraction = () => {
            audio.play().then(markPlayed).catch(() => {});
            window.removeEventListener('touchstart', onFirstInteraction);
            window.removeEventListener('click', onFirstInteraction);
            window.removeEventListener('keydown', onFirstInteraction);
          };
          window.addEventListener('touchstart', onFirstInteraction, { once: true, passive: true });
          window.addEventListener('click', onFirstInteraction, { once: true });
          window.addEventListener('keydown', onFirstInteraction, { once: true });
        });
    } catch (e) {
      // Silently ignore — an easter egg should never break the app
    }
  }, []); // Empty deps — fire exactly once on mount

  // allItems filtered by the brands-view category pill — used by stats bar
  const allItemsFiltered = useMemo(() => {
    if (!brandCategories.length) return allItems;
    return allItems.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, brandCategories));
  }, [allItems, brandCategories, styleOverrides]);

  // Filter brand cards when a category is selected on the brands view
  const filteredBrands = useMemo(() => {
    const entries = sortBrands(Object.entries(brands));
    if (!brandCategories.length) return entries;
    return entries.filter(([, data]) =>
      (data.items || []).some(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, brandCategories))
    );
  }, [brands, brandCategories, styleOverrides]);

  // the All Brands tile on the brand list (BrandCard narrows it to the ticked categories)
  const allBrandsTile = useMemo(() => ({
    full_name: "All Brands", items: allItems, sku_count: allItems.length,
    total_ats: allItems.reduce((s, i) => s + (i.total_ats || 0), 0),
    total_warehouse: allItems.reduce((s, i) => s + (i.total_warehouse || 0), 0),
  }), [allItems]);

  // ─── Data Loading ──────────────────────
  useEffect(() => {
    const loadData = async () => {
      // Try localStorage first
      try {
        const cached = localStorage.getItem("versa_inventory_v2");
        if (cached) {
          const data = JSON.parse(cached);
          if (data.length > 0) {
            _lastInvJson = cached;
            setInventory(data);
            setBrands(rebuildBrands(data, "all"));
            setView("brands");
            setSyncStatus({ text: `📦 Cached · ${data.length} items`, type: "cached" });
          }
        }
      } catch (e) { /* ignore */ }

      // Fetch live data
      try {
        setSyncStatus({ text: "🔄 Syncing...", type: "loading" });
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 120000);
        const resp = await fetch(`${API_URL}/sync`, { signal: controller.signal });
        clearTimeout(timeout);
        if (!resp.ok) throw new Error(`Status ${resp.status}`);
        const result = await resp.json();
        if (result.inventory?.length > 0) {
          const s = JSON.stringify(result.inventory);
          if (s !== _lastInvJson) {   // identical to the cached copy: skip the rebuild
            _lastInvJson = s;
            setInventory(result.inventory);
            setBrands(rebuildBrands(result.inventory, "all"));
            try { localStorage.setItem("versa_inventory_v2", s); } catch (e) { /* quota */ }
          }
          setView("brands");
          const t = new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
          setSyncStatus({ text: `⚡ Live · ${result.inventory.length} items · ${t}`, type: "success" });
        }
      } catch (err) {
        console.warn("Sync failed:", err.message);
        if (inventory.length > 0) {
          setSyncStatus({ text: "📦 Offline (cached)", type: "cached" });
        } else {
          setSyncStatus({ text: "⚠️ Could not connect", type: "error" });
          setView("brands"); // Show empty state
        }
      }
    };
    loadData();

    // Load production data for shipment dates
    const loadProduction = async () => {
      try {
        const resp = await fetch(`${API_URL}/production`);
        if (!resp.ok) return;
        const json = await resp.json();
        if (_unchangedFeed("production", json.production || [])) return;
        const parsed = (json.production || []).map(p => {
          const etdDate = parseLedgerDate(p.etd);
          const brand = brandByStyleNumber(p.style, p.brand || "");   // column E unless the style number disagrees
          // ── ARRIVAL DATE SOURCE ──────────────────────────────────────
          // When David fills in column G ("Estimated Arrival to Port") on
          // the Style Ledger, the backend computes BOTH the etd and the
          // arrival from that port date and stamps `port_dated: true`. In
          // that case the backend's `arrival` field is authoritative and
          // overrides the legacy transit-days calculation.
          //
          // When column G is empty, backend sends `arrival: null` and we
          // fall back to ETD + transit (getProdArrival): 55 days, 60 for
          // pants (P##X dress pants + sportswear bottoms BC/BR/BH/BA) and
          // 60 for anything on a Pinnacle (PC) production order.
          let arrivalDate;
          if (p.port_dated && p.arrival) {
            arrivalDate = parseLedgerDate(p.arrival);
          } else if (p.fob_flag) {
            // FOB-flagged production rows have no usable ETD/arrival ("be ready"
            // / "FOB ..." in David's ledger). Leave dates null so the engine
            // skips date-based feasibility for these slots.
            arrivalDate = null;
          } else {
            arrivalDate = getProdArrival(etdDate, p.style, brand, p.production);
          }
          return {
            production: p.production || "",
            poName: p.poName || "",
            style: (p.style || "").toUpperCase(),
            units: p.units || 0,
            brand,
            etd: p.fob_flag ? null : etdDate,
            arrival: arrivalDate,
            // Surfaced for downstream display ('⚓' badge if you want to add it later)
            port_dated: !!p.port_dated,
            // FOB flag: ledger ETD column had "be ready" / "FOB ..." instead of
            // a real date. Engine treats these as dateless, preferred for FOB
            // customers, last-resort for warehouse-mode customers.
            fob_flag: !!p.fob_flag,
            fob_note: p.fob_note || "",
            // Landing warehouse from ledger column I. NJ/AE/AW-landing batches are
            // last-resort supply in routing and never appear on customer output.
            warehouse: String(p.warehouse || "").toUpperCase(),
            // Shipment # from the ledger: one style can come in on two shipments (Calendar tab)
            shipmentNo: p.shipmentNo || ""
          };
        });
        setProductionData(parsed);
      } catch (e) { console.warn("Production data unavailable:", e.message); }
    };
    loadProduction();

    // Load color map from S3 Excel
    const loadColorMap = async () => {
      try {
        // Dynamically load SheetJS
        if (!window.XLSX) {
          await new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
        }
        const resp = await fetch(COLOR_MAP_URL);
        if (!resp.ok) throw new Error("Status " + resp.status);
        const data = await resp.arrayBuffer();
        const wb = window.XLSX.read(data, { type: "array" });
        const sheet = wb.Sheets["Color Map"] || wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(sheet);
        const map = {};
        rows.forEach(row => {
          const key = (row.Key || row.Style_Number || row.Style_Num || '').toString().trim().toUpperCase();
          if (key && row.Color_Description) map[key] = row.Color_Description;
        });
        setColorMap(map);
        console.log("✓ Color map loaded:", Object.keys(map).length, "entries");
      } catch (e) { console.warn("Color map unavailable:", e.message); }
    };
    loadColorMap();

    // Load allocation data (virtual warehouse manual holds)
    const loadAllocations = async () => {
      try {
        const resp = await fetch(`${API_URL}/allocations`);
        if (!resp.ok) return;
        const json = await resp.json();
        if (_unchangedFeed("allocations", json.allocations || [])) return;
        setAllocationData(json.allocations || []);
        console.log("✓ Allocations loaded:", (json.allocations || []).length, "rows");
      } catch (e) { console.warn("Allocations unavailable:", e.message); }
    };
    loadAllocations();

    // Load APO data (virtual warehouse customer allocations)
    const loadApo = async () => {
      try {
        const resp = await fetch(`${API_URL}/apo`);
        if (!resp.ok) return;
        const json = await resp.json();
        if (_unchangedFeed("apo", json.apo || [])) return;
        setApoData(json.apo || []);
        console.log("✓ APO data loaded:", (json.apo || []).length, "rows");
      } catch (e) { console.warn("APO data unavailable:", e.message); }
    };
    loadApo();

    // Load open orders (A2000 committed PO breakdown)
    loadOpenOrders();

    // Load suppression overrides (S3-backed SKU exemptions)
    const loadSuppressionOverrides = async () => {
      try {
        const c = new AbortController(); setTimeout(() => c.abort(), 10000);
        const resp = await fetch(`${API_URL}/suppression-overrides`, { signal: c.signal });
        if (!resp.ok) return;
        const json = await resp.json();
        setSuppressionOverrides(new Set((json.overrides || []).map(s => s.toUpperCase())));
        console.log("✓ Suppression overrides loaded:", (json.overrides || []).length);
      } catch (e) { console.warn("Suppression overrides unavailable:", e.message); }
    };
    loadSuppressionOverrides();

    // Load banner rules (S3-backed custom tile banners)
    const loadBannerRules = async () => {
      try {
        const c = new AbortController(); setTimeout(() => c.abort(), 10000);
        const resp = await fetch(`${API_URL}/banner-rules`, { signal: c.signal });
        if (!resp.ok) return;
        const json = await resp.json();
        const loaded = Array.isArray(json.rules) ? json.rules : [];
        setBannerRules(ensureBuiltinBanners(loaded.length > 0 ? loaded : BANNER_RULES_SEED));
        console.log("✓ Banner rules loaded:", loaded.length);
      } catch (e) {
        console.warn("Banner rules unavailable:", e.message);
        setBannerRules(ensureBuiltinBanners(BANNER_RULES_SEED));
      }
    };
    loadBannerRules();

    // Load style overrides (color/brand overrides from S3)
    const loadStyleOverrides = async () => {
      try {
        // 30s window — the ~3k-entry overrides JSON can take >10s when the API
        // is busy building exports; a too-tight abort silently drops overrides
        const c = new AbortController(); setTimeout(() => c.abort(), 30000);
        // NOTE: no Cache-Control request header — the API's CORS config only
        // allows Content-Type, so a Cache-Control header fails the preflight and
        // style overrides silently never load. Cache-bust via query param instead.
        // lite=1: embedded photos come back as /image/ovr/<hash> links instead of
        // base64, so the feed carries no photo data (Sep 24 2026 speed fix).
        const resp = await fetch(`${API_URL}/overrides?lite=1&t=${Date.now()}`, { signal: c.signal });
        if (!resp.ok) return;
        const json = await resp.json();
        const raw = json.overrides || {};
        let map = {};
        if (Array.isArray(raw)) {
          // Array format: each entry has a .sku field
          raw.forEach(ov => { if (ov.sku) map[ov.sku.toUpperCase()] = ov; });
        } else if (typeof raw === 'object') {
          // Object format (desktop standard): keys are SKUs, values are override objects
          Object.entries(raw).forEach(([sku, ov]) => { map[sku.toUpperCase()] = ov; });
        }
        _overridesVersion = String(json.version || "");
        _imgTag = _overridesVersion ? _overridesVersion.slice(0, 8) : "0";
        _refreshImageVersion();
        try { localStorage.setItem("versa_img_tag", _imgTag); } catch (e) { /* ignore */ }
        setStyleOverrides(map);
        console.log("✓ Style overrides loaded:", Object.keys(map).length, "| cache version:", _imageCacheVersion);
      } catch (e) { console.warn("Style overrides unavailable:", e.message); }
    };
    loadStyleOverrides();

    // Load prepack defaults (dynamic size packs from S3)
    const loadPrepackDefaults = async () => {
      try {
        const c = new AbortController(); setTimeout(() => c.abort(), 10000);
        const resp = await fetch(`${API_URL}/prepack-defaults`, { signal: c.signal });
        if (!resp.ok) return;
        const json = await resp.json();
        if (_unchangedFeed("prepacks", [json.auto_packs, json.defaults])) return;
        setAutoPacks(json.auto_packs);
        setPrepackDefaults(Array.isArray(json.defaults) ? json.defaults : []);
        console.log("✓ Prepack defaults loaded:", (json.defaults || []).length);
      } catch (e) { console.warn("Prepack defaults unavailable:", e.message); }
    };
    loadPrepackDefaults();

    // Load deduction assignments (per-SKU routing rules)
    const loadDeductionAssignments = async () => {
      try {
        const c = new AbortController(); setTimeout(() => c.abort(), 10000);
        const resp = await fetch(`${API_URL}/deduction-assignments`, { signal: c.signal });
        if (!resp.ok) return;
        const json = await resp.json();
        if (_unchangedFeed("assignments", json.assignments || {})) return;
        setDeductionAssignments(json.assignments || {});
        console.log("✓ Deduction assignments loaded:", Object.keys(json.assignments || {}).length);
      } catch (e) { console.warn("Deduction assignments unavailable:", e.message); }
    };
    loadDeductionAssignments();

    // Auto-refresh inventory + style overrides every 5 minutes, skipped while the
    // app is in the background and caught up as soon as it comes back.
    let lastRefreshAt = Date.now();
    let refreshing = false;
    const bumpPhotos = () => { if (_refreshImageVersion()) setImgVer(_imageCacheVersion); };
    // Reload style overrides only when their version moved (a tiny request)
    const checkOverrides = async () => {
      try {
        const vr = await fetch(`${API_URL}/overrides/version?t=${Date.now()}`);
        if (vr.ok) {
          const v = await vr.json();
          if (!v.version || v.version !== _overridesVersion) await loadStyleOverrides();
        }
      } catch (e) { /* silent retry next interval */ }
    };
    const refreshNow = async () => {
      if (refreshing) return;   // a resume can fire the timer and the visibility handler together
      refreshing = true;
      lastRefreshAt = Date.now();
      bumpPhotos();
      const overridesDone = checkOverrides();
      try {
        const resp = await fetch(`${API_URL}/sync`);
        if (resp.ok) {
          const result = await resp.json();
          if (result.inventory?.length > 0) {
            const s = JSON.stringify(result.inventory);
            if (s !== _lastInvJson) {
              _lastInvJson = s;
              setInventory(result.inventory);
              try { localStorage.setItem("versa_inventory_v2", s); } catch (e) {}
            }
            const t = new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
            setSyncStatus({ text: `⚡ Live · ${result.inventory.length} items · ${t}`, type: "success" });
          }
        }
      } catch (e) { /* silent retry next interval */ }
      await overridesDone;
      // Production, open orders, APO, allocations and deduction assignments follow on the same
      // cycle (each re-renders only when it changed), so an open app never pairs fresh stock
      // with old orders, allocations or production (David, Nov 19 2026).
      await Promise.all([
        loadProduction(), loadAllocations(), loadApo(), loadOpenOrders(15000, true), loadDeductionAssignments(), loadPrepackDefaults()
      ]).catch(() => {});
      refreshing = false;
    };
    const refreshInterval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (Date.now() - lastRefreshAt < 240000) return;   // the visibility handler just refreshed
      refreshNow();
    }, 300000); // 5 min
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRefreshAt > 300000) refreshNow();
      else bumpPhotos();
    };
    document.addEventListener("visibilitychange", onVisible);

    // Daily refresh for the color map (production follows the 5-minute refresh above)
    const dailyRefresh = setInterval(() => {
      loadColorMap();
      console.log("🔄 Daily refresh: colors reloaded");
    }, 86400000); // 24 hours

    // Weekly refresh for allocation data (every 7 days)
    const weeklyRefresh = setInterval(() => {
      loadAllocations();
      console.log("🔄 Weekly refresh: allocations reloaded");
    }, 604800000); // 7 days

    return () => {
      clearInterval(refreshInterval); clearInterval(dailyRefresh); clearInterval(weeklyRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Rebuild brands when filterMode or suppression-relevant data changes
  // The full rebuild (smart routing included) is slow on a phone, so a date change never
  // re-runs it: the rebuild is kept, and the delivery-date window and the factory pick
  // (overseas view only) are applied to it separately, which is quick.
  // Smart routing runs once per data change and is shared by every mode, the Overseas tab and
  // Analytics, so they all read the same deductions (and switching modes no longer re-routes).
  const routingSource = useMemo(() => applyVwAllocations(inventory, allocationData), [inventory, allocationData]);
  const smartPerSku = useMemo(() => (inventory.length > 0
    ? _buildSmartRoutingMobile(routingSource, productionData, openOrdersData, apoData, allocationData, suppressionOverrides)
    : {}), [routingSource, productionData, openOrdersData, apoData, allocationData, suppressionOverrides]);
  const [builtBrands, setBuiltBrands] = useState(null);
  useEffect(() => {
    if (inventory.length > 0) {
      setBuiltBrands({ mode: filterMode, brands: rebuildBrands(inventory, filterMode, productionData, suppressionOverrides, deductionAssignments, styleOverrides, warehouseFilter, allocationData, openOrdersData, apoData, smartPerSku) });
    }
  }, [filterMode, inventory, productionData, suppressionOverrides, deductionAssignments, styleOverrides, warehouseFilter, allocationData, openOrdersData, apoData, smartPerSku]);
  // The Overseas tab lists the Overseas view's own styles (the build before any date window or
  // factory pick, which the tab applies per production line itself).
  const overseasBrands = useMemo(() => {
    if (activeTab !== "overseas" || inventory.length === 0) return null;
    if (builtBrands && builtBrands.mode === "incoming") return builtBrands.brands;
    return rebuildBrands(inventory, "incoming", productionData, suppressionOverrides, deductionAssignments, styleOverrides, "all", allocationData, openOrdersData, apoData, smartPerSku);
  }, [activeTab, builtBrands, inventory, productionData, suppressionOverrides, deductionAssignments, styleOverrides, allocationData, openOrdersData, apoData, smartPerSku]);
  useEffect(() => {
    if (!builtBrands) return;
    setBrands(builtBrands.mode === "incoming"
      ? windowBrands(builtBrands.brands, dateWindow, productionData, inventory, suppressionOverrides, factoryPicks)
      : builtBrands.brands);
    // productionData / inventory / suppressionOverrides changes arrive through a new builtBrands
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [builtBrands, dateWindow, factoryPicks]);
  // the Production tab has no date filter, so it reads the build before the window
  const recapItems = useMemo(() =>
    builtBrands ? Object.values(builtBrands.brands).flatMap(b => b.items || []) : [],
  [builtBrands]);
  // The Inventory tab's Factories picker counts the Overseas build before the pick, narrowed
  // like the screen it sits on: a brand page counts its brand and category, the brand list
  // the ticked categories (the desktop counts its main page the same way).
  const showFactoryPicker = activeTab === "inventory" && filterMode === "incoming" && (view === "brands" || view === "inventory");
  const factoryCounts = useMemo(() => {
    if (!showFactoryPicker || !builtBrands || builtBrands.mode !== "incoming") return {};
    let items;
    if (view === "inventory" && currentBrand) {
      // the All Brands page counts its ticked brands (every brand when none is ticked)
      items = currentBrand === ALL_BRANDS
        ? Object.entries(builtBrands.brands).filter(([a]) => !allBrandPicks.length || allBrandPicks.includes(a)).flatMap(([, b]) => b.items || [])
        : (builtBrands.brands[currentBrand] || {}).items || [];
      if (categoryIsActive(categoryFilter)) items = items.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, categoryFilter));
    } else {
      items = Object.values(builtBrands.brands).flatMap(b => b.items || []);
      if (brandCategories.length) items = items.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, brandCategories));
    }
    return factoryStyleCounts(items, dateWindow, productionData, inventory, suppressionOverrides);
  }, [showFactoryPicker, builtBrands, view, currentBrand, categoryFilter, brandCategories, allBrandPicks, dateWindow, productionData, inventory, suppressionOverrides, styleOverrides]);

  // ─── Navigation with Browser History ────────────────────────
  const goToBrands = useCallback(() => { 
    setView("brands"); setCurrentBrand(null); setSelectedItem(null); setSearchQuery(""); setFitFilter([]); setFabricFilter([]);
    setColorCategoryFilter(null); setFabricCodeFilter(null); setShowColorSummary(false); setShowFabricSummary(false);
    window.history.pushState({ view: "brands" }, "", "#brands");
  }, []);
  const goToInventory = useCallback((brandKey) => { 
    setCurrentBrand(brandKey); 
    setView("inventory"); 
    setSelectedItem(null); 
    setSearchQuery(""); 
    setFitFilter([]); 
    setFabricFilter([]);
    setShowColorSummary(false);
    setShowFabricSummary(false);
    setColorCategoryFilter(null);
    setFabricCodeFilter(null);
    // Pre-seed the brand's category filter from the categories ticked on the brands view
    setCategoryFilter(brandCategories.length === 0 ? "all"
      : brandCategories.length === 1 ? brandCategories[0] : [...brandCategories]);
    // the All Brands page opens on every brand, as the catalog's does
    if (brandKey === ALL_BRANDS) setAllBrandPicksRaw([]);
    window.history.pushState({ view: "inventory", brand: brandKey }, "", brandKey === ALL_BRANDS ? "#all-brands" : `#brand-${brandKey}`);
    // Preload images for this brand
    const b = brands[brandKey];
    if (b?.items) preloadImages(b.items, styleOverrides);
  }, [brands, brandCategories, styleOverrides]);
  const goToDetail = useCallback((item) => {
    setSelectedItem(item);
    window.history.pushState({ view: "detail", sku: item.sku }, "", `#sku-${item.sku}`);
  }, []);

  // ─── PO search screen ────────────────────────
  const poIndex = useMemo(() => buildPoIndex(openOrdersData, productionData), [openOrdersData, productionData]);
  // Tile numbers come from the current view's styles (the build before any date window, since
  // the PO screen has none), else from the raw feed, which is marked as not in this view.
  // A style on two feed rows under two brands shows the row filed under its style number's own
  // brand. The Jones run NB26161 booked on the DKNY knits RODKPK001SLS/002SLS gave them a JNY
  // row too, and the tiles read "Jones New York" with Jones's 001/002 colours (David, Nov 2 2026).
  const poLookup = useMemo(() => {
    const exact = new Map(), base = new Map();
    const rank = e => (e.inView ? 2 : 0) + (e.own ? 1 : 0);
    const put = (list, inView) => (list || []).forEach(i => {
      if (!i || !i.sku) return;
      const k = i.sku.toUpperCase(), b = k.split("-")[0];
      const own = styleNumberBrand(k);
      const e = { item: i, inView, own: !!own && (i.brand_abbr || i.brand) === own };
      const x = exact.get(k), y = base.get(b);
      if (!x || rank(e) >= rank(x)) exact.set(k, e);
      if (!y || rank(e) > rank(y) || (rank(e) === rank(y) && inView)) base.set(b, e);
    });
    put(inventory, false); put(allItems, true); put(recapItems, true);
    return style => { const k = String(style || "").toUpperCase(); return exact.get(k) || base.get(k.split("-")[0]) || null; };
  }, [inventory, allItems, recapItems]);
  const openPoView = useCallback((ids, missing) => {
    setPoIds(ids); setPoMissing(missing || []); setSelectedItem(null); setView("po");
    window.history.pushState({ view: "po", ids }, "", "#po");
    window.scrollTo(0, 0);
  }, []);
  const addToPoView = useCallback((ids, missing) => {
    const next = [...poIds, ...ids.filter(id => !poIds.includes(id))];
    setPoIds(next); setPoMissing(missing || []);
    window.history.replaceState({ view: "po", ids: next }, "", "#po");
  }, [poIds]);
  const removeFromPoView = useCallback(id => {
    const next = poIds.filter(x => x !== id);
    setPoIds(next); setPoMissing([]);
    window.history.replaceState({ view: "po", ids: next }, "", "#po");
  }, [poIds]);
  const openPoStyle = useCallback((style, brandAbbr) => {
    const hit = poLookup(style);
    let item = hit ? hit.item : null;
    if (!item) {   // not in the inventory feed yet: the popup still lists its production and orders
      const b = brandAbbr || "";
      item = { sku: style, brand: b, brand_abbr: b, brand_full: (BRAND_MAPPING[b] || {}).full_name || b, total_ats: 0 };
    } else if (!item.brand_full) {
      const b = item.brand_abbr || item.brand || brandAbbr || "";
      item = { ...item, brand_abbr: b, brand_full: (BRAND_MAPPING[b] || {}).full_name || b };
    }
    goToDetail(item);
  }, [poLookup, goToDetail]);

  // ─── Browser Back Button Support ────────────────────────
  useEffect(() => {
    const handlePopState = (e) => {
      const state = e.state;
      if (!state || state.view === "brands") {
        setView("brands"); setCurrentBrand(null); setSelectedItem(null); setSearchQuery(""); setFitFilter([]); setFabricFilter([]);
        setColorCategoryFilter(null); setFabricCodeFilter(null); setShowColorSummary(false); setShowFabricSummary(false);
      } else if (state.view === "inventory" && state.brand) {
        // Back-button entry into a brand mirrors goToInventory: the Color/Fabric
        // summary drill filters are per-brand SKU sets and must not carry over.
        setCurrentBrand(state.brand); setView("inventory"); setSelectedItem(null); setSearchQuery(""); setFitFilter([]); setFabricFilter([]);
        setColorCategoryFilter(null); setFabricCodeFilter(null); setShowColorSummary(false); setShowFabricSummary(false);
      } else if (state.view === "po") {
        setPoIds(Array.isArray(state.ids) ? state.ids : []); setPoMissing([]);
        setView("po"); setSelectedItem(null);
      } else if (state.view === "detail") {
        // just close the modal, stay on inventory
        setSelectedItem(null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    // Set initial state
    window.history.replaceState({ view: "brands" }, "", "#brands");
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // ─── Backspace Key Navigation ────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't interfere if user is typing in an input/textarea
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (e.key === "Backspace") {
        e.preventDefault();
        if (selectedItem) {
          setSelectedItem(null);
          window.history.back();
        } else if (showCart) {
          setShowCart(false);
        } else if (view === "inventory" || view === "po") {
          goToBrands();
        }
      }
      // Escape also closes modals
      if (e.key === "Escape") {
        if (showExport) setShowExport(false);
        else if (selectedItem) { setSelectedItem(null); window.history.back(); }
        else if (showCart) setShowCart(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem, showCart, showExport, view, goToBrands]);

  // ─── Cart Actions ──────────────────────
  const addToCart = useCallback((item) => {
    setCart(prev => {
      const existing = prev.findIndex(c => c.sku === item.sku);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { ...updated[existing], qty: updated[existing].qty + 1 };
        return updated;
      }
      return [...prev, { ...item, qty: 1 }];
    });
    setToast({ message: `Added ${item.sku} to cart`, type: "success" });
  }, []);

  // ─── Filter Mode Toggle ────────────────
  const cycleFilterMode = useCallback(() => {
    setFilterMode(prev => {
      const next = prev === "all" ? "incoming" : prev === "incoming" ? "ats" : "all";
      // Reset sort if leaving overseas mode while on arrival sort
      if (prev === "incoming" && (sortBy === "arrival-asc" || sortBy === "arrival-desc")) {
        setSortBy("ats-desc");
      }
      // Reset flow mode when leaving overseas view
      if (prev === "incoming") setFlowMode(false);
      // Reset warehouse sub-filter when leaving ATS mode
      if (prev === "ats") setWarehouseFilter("all");
      return next;
    });
  }, [sortBy]);

  // ─── Brand View Filtering ─────────────
  // The All Brands page: every brand in view in brand order (the ticked ones only, when some
  // are ticked), each style keeping its own brand. Null when no brand is in view at all.
  const isAllBrands = currentBrand === ALL_BRANDS;
  const allBrandsData = useMemo(() => {
    if (!isAllBrands) return null;
    const entries = sortBrands(Object.entries(brands));
    if (!entries.length) return null;
    const shown = allBrandPicks.length ? entries.filter(([a]) => allBrandPicks.includes(a)) : entries;
    return { full_name: allBrandsTitle(allBrandPicks, brands), logo: null, brandCount: shown.length,
      items: shown.flatMap(([, b]) => b.items || []) };
  }, [isAllBrands, brands, allBrandPicks]);
  // the brand picker's rows: styles per brand in the page's category, brand order
  const allBrandsPickList = useMemo(() => {
    if (!isAllBrands) return [];
    const rows = sortBrands(Object.entries(brands)).map(([abbr, b]) => ({
      abbr, name: b.full_name || abbr,
      n: categoryIsActive(categoryFilter)
        ? (b.items || []).filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, categoryFilter)).length
        : (b.items || []).length,
    })).filter(r => r.n > 0 || allBrandPicks.includes(r.abbr));
    // a ticked brand that left the view (another mode, dates, factories) stays, at 0
    allBrandPicks.forEach(a => { if (!rows.some(r => r.abbr === a)) rows.push({ abbr: a, name: (BRAND_MAPPING[a] || {}).full_name || a, n: 0 }); });
    return rows;
  }, [isAllBrands, brands, categoryFilter, allBrandPicks, styleOverrides]);
  const brandData = isAllBrands ? allBrandsData : currentBrand ? brands[currentBrand] : null;
  const filteredItems = useMemo(() => {
    if (!brandData) return [];
    let items = [...brandData.items];
    // Category filter — inclusive: items can match multiple categories (e.g. BC bottom matches pants+sportswear+young_men)
    if (categoryIsActive(categoryFilter)) {
      items = items.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, categoryFilter));
    }
    // Color category filter (from Color Summary panel click)
    if (colorCategoryFilter) {
      items = items.filter(i => colorCategoryFilter.skus.has(i.sku.toUpperCase()));
    }
    // Fabric code filter (from Fabric Summary panel click)
    if (fabricCodeFilter) {
      items = items.filter(i => fabricCodeFilter.skus.has(i.sku.toUpperCase()));
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i => i.sku?.toLowerCase().includes(q));
    }
    if (fitFilter.length > 0) {
      items = items.filter(i => {
        const f = getFitFromSKU(i.sku, styleOverrides);
        return fitFilter.some(ff => f.toLowerCase().includes(ff.toLowerCase()));
      });
    }
    if (fabricFilter.length > 0) {
      items = items.filter(i => {
        const f = getFabricFromSKU(i.sku, styleOverrides);
        return fabricFilter.includes(f.code);
      });
    }
    // Sort
    if (sortBy === "ats-desc") items.sort((a,b) => (b.total_ats||0)-(a.total_ats||0));
    else if (sortBy === "ats-asc") items.sort((a,b) => (a.total_ats||0)-(b.total_ats||0));
    else if (sortBy === "sku-asc") items.sort((a,b) => (a.sku||"").localeCompare(b.sku||""));
    else if (sortBy === "sku-desc") items.sort((a,b) => (b.sku||"").localeCompare(a.sku||""));
    else if (sortBy === "arrival-asc") items.sort((a,b) =>
      itemEarliestArrival(a, productionData, suppressionOverrides, new Date("2099")) - itemEarliestArrival(b, productionData, suppressionOverrides, new Date("2099")));
    else if (sortBy === "arrival-desc") items.sort((a,b) =>
      itemEarliestArrival(b, productionData, suppressionOverrides, new Date("1970")) - itemEarliestArrival(a, productionData, suppressionOverrides, new Date("1970")));

    // ── FLOW MODE: Expand overseas items by production order ──
    // Production data provides DATES and PO names; QUANTITIES come from the ATS file.
    if (flowMode && filterMode === "incoming") {
      let flowItems = [];
      items.forEach(item => {
        // Get real warehouse qty from raw inventory (incoming mode zeros jtw/tr/dcw/qa/nj)
        const rawItem = inventory.find(d => d.sku === item.sku);
        const rawWh = rawItem ? (rawItem.jtw||0)+(rawItem.tr||0)+(rawItem.dcw||0)+(rawItem.qa||0)+(rawItem.nj||0)+(rawItem.abfi||0) : 0;
        const prods = item._dateFilteredProds || getActiveProductionForSku(item.sku, productionData, rawWh, suppressionOverrides);
        if (prods.length > 0) {
          // a date-filtered style carries its lots' split from the full list; otherwise split now
          const split = item._dateLotSplit
            || splitOverseasLots([...prods].sort(_byArrival), item.incoming || 0, item._overseas_deducted || 0);
          split.forEach((r, idx) => {
            flowItems.push({
              ...item,
              total_ats: r.ats,
              _style_ats: item.total_ats || 0,
              _flow: true,
              _flow_key: `${item.sku}__flow_${idx}`,
              _flow_lot: r.lot,
              _flow_production: r.lot.production,
              _flow_po: r.lot.poName,
              _flow_units: r.share,
              _flow_deducted: r.ded,
              _flow_etd: r.lot.etd,
              _flow_arrival: r.lot.arrival
            });
          });
        } else {
          // on order with no ledger line: whole incoming + order deduction, like a lot row
          flowItems.push({
            ...item,
            _flow: true,
            _flow_key: `${item.sku}__flow_noprod`,
            _flow_production: "",
            _flow_po: "No Production Data",
            _flow_units: item.incoming || 0,
            _flow_deducted: item._overseas_deducted || 0,
            _flow_etd: null,
            _flow_arrival: null
          });
        }
      });
      items = flowItems;
      // Re-sort flow items by date
      if (sortBy === "arrival-asc" || sortBy === "ats-desc") {
        items.sort((a, b) => (a._flow_arrival || new Date("2099")) - (b._flow_arrival || new Date("2099")));
      } else if (sortBy === "arrival-desc") {
        items.sort((a, b) => (b._flow_arrival || new Date("1970")) - (a._flow_arrival || new Date("1970")));
      }
    }

    return items;
  }, [brandData, categoryFilter, colorCategoryFilter, fabricCodeFilter, searchQuery, fitFilter, fabricFilter, sortBy, productionData, suppressionOverrides, styleOverrides, flowMode, filterMode, deductionAssignments, inventory]);

  // The All Brands page draws its tiles a page at a time (a phone cannot lay out thousands
  // at once). The totals, the summaries and the export still cover the whole list. Any new
  // list (another pick, category, color, fabric, search, sort, view, dates or factories)
  // starts at the first page again; a background refresh of the same list keeps what is drawn.
  const allBrandsListKey = isAllBrands ? [allBrandPicks.join(","), JSON.stringify(categoryFilter),
    colorCategoryFilter ? colorCategoryFilter.label : "", fabricCodeFilter ? fabricCodeFilter.label : "",
    searchQuery, fitFilter.join(","), fabricFilter.join(","), sortBy, flowMode, filterMode, warehouseFilter,
    JSON.stringify(dateWindow), factoryPicks.join(",")].join("|") : "";
  const allBrandsShownN = allBrandsShown.key === allBrandsListKey ? allBrandsShown.n : ALL_BRANDS_PAGE;
  const shownItems = isAllBrands ? filteredItems.slice(0, allBrandsShownN) : filteredItems;

  // Items with only category filter applied — used by Color/Fabric summary panels
  // so their counts reflect the active category (e.g. Long Sleeve) without being
  // affected by their own click-to-filter selections (which would be circular).
  const categoryFilteredItems = useMemo(() => {
    if (!brandData) return [];
    if (!categoryIsActive(categoryFilter)) return brandData.items;
    return brandData.items.filter(i => matchesAnyCategory(i.sku, i.brand_abbr || i.brand, categoryFilter));
  }, [brandData, categoryFilter, styleOverrides]);

  // Get unique fits/fabrics for filters.
  // Built from categoryFilteredItems, NOT brandData.items, so they only ever offer values that
  // exist in the active category (David, Sep 17 2026 — on the desktop app, picking Dress Pants
  // and then a brand still listed every shirt fabric). These two lists are not rendered today,
  // so this changes nothing on screen; it means a Fabric or Fit control added later is correct
  // by default instead of shipping the same bug again.
  // styleOverrides is in the deps because both helpers read it.
  const availableFits = useMemo(() => {
    if (!brandData) return [];
    const fits = new Set(categoryFilteredItems.map(i => getFitFromSKU(i.sku, styleOverrides)));
    return [...fits].sort();
  }, [brandData, categoryFilteredItems, styleOverrides]);

  const availableFabrics = useMemo(() => {
    if (!brandData) return [];
    const fabs = {};
    categoryFilteredItems.forEach(i => { const f = getFabricFromSKU(i.sku, styleOverrides); fabs[f.code] = f.description; });
    return Object.entries(fabs).sort((a,b) => a[1].localeCompare(b[1]));
  }, [brandData, categoryFilteredItems, styleOverrides]);

  // the overseas narrowing filters on, for the "nothing here" screens
  const datesOn = filterMode === "incoming" && dateWindowActive(dateWindow);
  const facOn = filterMode === "incoming" && factoryPicks.length > 0;
  const facText = facOn ? factoriesSummary(factoryPicks) : "";

  // ─── Sync Status Colors ────────────────
  const statusColors = { loading:"#fef3c7", success:"#dcfce7", cached:"#dbeafe", error:"#fee2e2" };
  const statusTextColors = { loading:"#a16207", success:"#166534", cached:"#1e40af", error:"#dc2626" };

  // ═══════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════
  return (
    <div style={{ fontFamily:"'Outfit','DM Sans',-apple-system,BlinkMacSystemFont,sans-serif",background:"linear-gradient(140deg,#0f172a 0%,#1e293b 40%,#334155 100%)",minHeight:"100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; }
        .brand-card { background:#fff; border-radius:14px; border:2px solid #e5e7eb; cursor:pointer; transition:all .25s ease; overflow:hidden; }
        .brand-card:hover { transform:translateY(-6px); box-shadow:0 16px 40px rgba(99,102,241,.2); border-color:#818cf8; }
        .product-card { transition:all .25s ease; cursor:pointer; }
        .product-card:hover { transform:translateY(-4px); box-shadow:0 12px 28px rgba(0,0,0,.12); border-color:#818cf8 !important; }
        .spinner { width:40px;height:40px;border:3px solid #334155;border-top:3px solid #818cf8;border-radius:50%;animation:spin 1s linear infinite;margin:0 auto; }
        @keyframes spin { to { transform:rotate(360deg); } }
        @keyframes slideInRight { from { transform:translateX(300px); opacity:0; } to { transform:translateX(0); opacity:1; } }
        input:focus, select:focus { outline:none; border-color:#818cf8 !important; box-shadow:0 0 0 3px rgba(129,140,248,.15); }
        ::-webkit-scrollbar { width:6px; } ::-webkit-scrollbar-track { background:transparent; } ::-webkit-scrollbar-thumb { background:#475569; border-radius:3px; }
        .filter-pill { padding:6px 14px; border-radius:99px; font-size:12px; font-weight:600; border:2px solid #334155; cursor:pointer; transition:all .15s; background:transparent; color:#94a3b8; }
        .filter-pill:hover { border-color:#818cf8; color:#c7d2fe; }
        .filter-pill.active { background:#818cf8; border-color:#818cf8; color:#fff; }
      `}</style>

      {/* ─── HEADER ────────────────────────── */}
      <header style={{ background:"rgba(15,23,42,.85)",backdropFilter:"blur(12px)",borderBottom:"1px solid rgba(255,255,255,.06)",padding:"14px 24px",position:"sticky",top:0,zIndex:100 }}>
        <div style={{ maxWidth:1280,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap" }}>
          <div style={{ display:"flex",alignItems:"center",gap:14 }}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" style={{ width:38,height:38,flexShrink:0 }}>
              <defs>
                <linearGradient id="vl1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#818cf8"/><stop offset="50%" stopColor="#667eea"/><stop offset="100%" stopColor="#764ba2"/></linearGradient>
                <linearGradient id="vl2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#c4b5fd"/><stop offset="100%" stopColor="#a78bfa"/></linearGradient>
                <linearGradient id="vl3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#0f172a"/><stop offset="60%" stopColor="#1e293b"/><stop offset="100%" stopColor="#334155"/></linearGradient>
              </defs>
              <rect width="200" height="200" rx="42" fill="url(#vl3)"/>
              <circle cx="100" cy="95" r="64" fill="none" stroke="url(#vl1)" strokeWidth="2" opacity="0.15"/>
              <path d="M52,50 L100,130" stroke="url(#vl1)" strokeWidth="16" strokeLinecap="round" fill="none"/>
              <path d="M148,50 L100,130" stroke="url(#vl2)" strokeWidth="16" strokeLinecap="round" fill="none"/>
              <g transform="translate(100,132)" opacity="0.8"><polygon points="0,-6 5,0 0,6 -5,0" fill="#c4b5fd"/></g>
              <g transform="translate(100,168)" opacity="0.45">
                <rect x="-22" y="0" width="10" height="10" rx="2.5" fill="#818cf8"/>
                <rect x="-5" y="0" width="10" height="10" rx="2.5" fill="#667eea"/>
                <rect x="12" y="0" width="10" height="10" rx="2.5" fill="#764ba2"/>
              </g>
            </svg>
            <div>
              <h1 style={{ fontSize:20,fontWeight:800,color:"#f1f5f9",letterSpacing:"-.02em" }}>{activeTab === "production" ? "Production Audit" : activeTab === "analytics" ? "Color Analytics" : activeTab === "overseas" ? "Overseas Summary" : activeTab === "calendar" ? "Production Calendar" : activeTab === "aging" ? "Inventory Aging" : "Inventory Management"}</h1>
              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                <p style={{ fontSize:12,color:"#64748b" }}>Real-time inventory system</p>
                <span style={{ fontSize:11,fontWeight:600,padding:"2px 8px",borderRadius:99,background:statusColors[syncStatus.type],color:statusTextColors[syncStatus.type] }}>
                  {syncStatus.text}
                </span>
              </div>
            </div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:8 }}>
            {/* Filter Mode */}
            <button onClick={cycleFilterMode} style={{
              background: filterMode === "all" ? "linear-gradient(135deg,#10b981,#059669)" : filterMode === "incoming" ? "linear-gradient(135deg,#f59e0b,#d97706)" : "linear-gradient(135deg,#3b82f6,#4f46e5)",
              color:"#fff",border:"none",padding:"9px 16px",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",transition:"all .2s",whiteSpace:"nowrap"
            }}>
              {filterMode === "all" ? "📦 All Inventory" : filterMode === "incoming" ? "🚢 Overseas Only" : warehouseFilter !== "all" ? `🏭 ${warehouseFilter.toUpperCase()}` : "🏭 Warehouse ATS"}
            </button>
            {/* Export */}
            <button onClick={() => setShowExport(true)} style={{ background:"rgba(255,255,255,.08)",color:"#e2e8f0",border:"1px solid rgba(255,255,255,.1)",padding:"9px 16px",borderRadius:10,fontWeight:600,fontSize:13,cursor:"pointer" }}>
              📊 Export
            </button>
            {/* Cart */}
            <button onClick={() => setShowCart(true)} style={{ background:"rgba(255,255,255,.08)",color:"#e2e8f0",border:"1px solid rgba(255,255,255,.1)",padding:"9px 16px",borderRadius:10,fontWeight:600,fontSize:13,cursor:"pointer",position:"relative" }}>
              🛒 Cart
              {cart.length > 0 && (
                <span style={{ position:"absolute",top:-6,right:-6,background:"#ef4444",color:"#fff",fontSize:10,fontWeight:800,width:20,height:20,borderRadius:99,display:"flex",alignItems:"center",justifyContent:"center" }}>
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ─── WAREHOUSE SUB-FILTER (ATS mode only) ─── */}
      {filterMode === "ats" && (
        <div style={{
          background:"rgba(15,23,42,.92)",backdropFilter:"blur(12px)",
          borderBottom:"1px solid rgba(99,102,241,.2)",
          padding:"8px 24px",position:"sticky",top:56,zIndex:99,
          display:"flex",alignItems:"center",gap:8,justifyContent:"center",flexWrap:"wrap"
        }}>
          <span style={{ fontSize:11,color:"#94a3b8",fontWeight:600,marginRight:4 }}>Warehouse:</span>
          {[
            { key:"all", label:"All Warehouses", icon:"📦" },
            { key:"jtw", label:"JTW", icon:"🏭" },
            { key:"tr",  label:"TR",  icon:"🏭" },
            { key:"dcw", label:"DCW", icon:"🏭" },
            { key:"qa",  label:"QA",  icon:"🔍" },
            { key:"nj",  label:"NJ",  icon:"🏭" },
            { key:"abfi", label:"ABFI", icon:"🏭" },
          ].map(wf => (
            <button key={wf.key} onClick={() => setWarehouseFilter(wf.key)} style={{
              background: warehouseFilter === wf.key ? "linear-gradient(135deg,#3b82f6,#4f46e5)" : "rgba(255,255,255,.06)",
              color: warehouseFilter === wf.key ? "#fff" : "#94a3b8",
              border: warehouseFilter === wf.key ? "1.5px solid #818cf8" : "1.5px solid rgba(255,255,255,.1)",
              padding:"6px 14px",borderRadius:8,fontWeight:700,fontSize:12,cursor:"pointer",
              transition:"all .15s",whiteSpace:"nowrap"
            }}>
              {wf.icon} {wf.label}
            </button>
          ))}
        </div>
      )}

      {/* ─── FLOW MODE TOGGLE (Overseas mode only) ─── */}
      {filterMode === "incoming" && activeTab === "inventory" && view === "inventory" && (
        <div style={{
          background:"rgba(15,23,42,.92)",backdropFilter:"blur(12px)",
          borderBottom:`1px solid ${flowMode ? "rgba(245,158,11,.4)" : "rgba(245,158,11,.15)"}`,
          padding:"8px 24px",position:"sticky",top:56,zIndex:99,
          display:"flex",alignItems:"center",gap:10,justifyContent:"center",flexWrap:"wrap"
        }}>
          <button onClick={() => {
            setFlowMode(f => {
              const next = !f;
              if (next && sortBy !== "arrival-asc" && sortBy !== "arrival-desc") setSortBy("arrival-asc");
              return next;
            });
          }} style={{
            background: flowMode ? "linear-gradient(135deg,#f59e0b,#d97706)" : "linear-gradient(135deg,#fef3c7,#fde68a)",
            color: flowMode ? "#fff" : "#92400e",
            border: flowMode ? "2px solid #b45309" : "2px solid #f59e0b",
            padding:"7px 18px",borderRadius:10,fontWeight:700,fontSize:12,cursor:"pointer",
            transition:"all .2s",whiteSpace:"nowrap"
          }}>
            {flowMode ? "📊 Flow Mode ON" : "📊 Create a Flow"}
          </button>
          <span style={{ fontSize:11,color:"#94a3b8",fontWeight:500 }}>
            {flowMode ? "Styles expanded by production order" : "Expands styles by PO with delivery dates"}
          </span>
        </div>
      )}

      {/* ─── CONTENT ───────────────────────── */}
      <main style={{ maxWidth:1280,margin:"0 auto",padding:"24px 20px 100px",minHeight:"calc(100vh - 68px)" }}>
        
        {activeTab === "inventory" && <>
        {/* Delivery-date and factory filters: Overseas mode, brand list and brand screens */}
        {showFactoryPicker && (<>
          <DateWindowPanel value={dateWindow} onChange={setDateWindow} />
          <FactoryPanel value={factoryPicks} onChange={setFactoryPicks} counts={factoryCounts} loading={!productionData.length} />
        </>)}
        {/* LOADING */}
        {view === "loading" && <LoadingSpinner text="Loading Inventory..." />}

        {/* BRANDS VIEW */}
        {view === "brands" && (
          <>
            <UniversalSearch items={allItems} onSelect={item => { goToInventory(item.brand_abbr || item.brand); setTimeout(() => goToDetail(item), 100); }} placeholder="🔍 Search any SKU across all brands..." styleOverrides={styleOverrides} />
            <PoSearch index={poIndex} onOpen={openPoView} ordersStatus={ordersStatus} onRetryOrders={() => loadOpenOrders(30000)} />

            {/* Stats Bar */}
            <div style={{ display:"flex",gap:12,marginBottom:24,flexWrap:"wrap" }}>
              {[
                { label: warehouseFilter !== "all" ? `${warehouseFilter.toUpperCase()} Stock` : "WH Stock", value:allItemsFiltered.reduce((s,i) => s+(i.total_warehouse||0),0).toLocaleString(), icon:"🏭", bg:"linear-gradient(135deg,#a78bfa,#7c3aed)" },
                { label:"Incoming", value:allItemsFiltered.reduce((s,i) => s+(i.incoming||0),0).toLocaleString(), icon:"🚢", bg:"linear-gradient(135deg,#fbbf24,#d97706)" },
                { label:"Total ATS", value:allItemsFiltered.reduce((s,i) => s+(i.total_ats||0),0).toLocaleString(), icon:"✅", bg:"linear-gradient(135deg,#34d399,#10b981)" },
              ].map(s => (
                <div key={s.label} style={{ flex:1,minWidth:160,background:s.bg,padding:"14px 18px",borderRadius:14,color:"#fff",display:"flex",alignItems:"center",gap:12 }}>
                  <span style={{ fontSize:28 }}>{s.icon}</span>
                  <div>
                    <p style={{ fontSize:11,opacity:.8,fontWeight:600 }}>{s.label}</p>
                    <p style={{ fontSize:24,fontWeight:800 }}>{s.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Category Filter Pills */}
            <div style={{ display:"flex",gap:8,flexWrap:"wrap",marginBottom:20,alignItems:"center" }}>
              <span style={{ fontSize:12,fontWeight:700,color:"#64748b",whiteSpace:"nowrap" }}>Filter:</span>
              {[
                { value:"all",       label:"All Products" },
                { value:"long_sleeve", label:"👔 Long Sleeve" },
                { value:"short_sleeve", label:"👕 Short Sleeve" },
                { value:"big_tall",   label:"🧢 Big & Tall" },
                { value:"pants",      label:"👖 Dress Pants" },
                { value:"sportswear", label:"🏋️ Sportswear" },
                { value:"blazers",    label:"🤵 Blazers/Vests" },
                { value:"young_men",  label:"🧒 Young Men" },
                { value:"accessories",label:"🎀 Accessories" },
              ].map(({ value, label }) => {
                // "All Products" clears; every other box toggles on its own (tick several at once)
                const on = value === "all" ? brandCategories.length === 0 : brandCategories.includes(value);
                return (
                  <button key={value}
                    role="checkbox" aria-checked={on}
                    onClick={() => setBrandCategories(prev => value === "all" ? []
                      : prev.includes(value) ? prev.filter(c => c !== value) : [...prev, value])}
                    className={`filter-pill${on ? " active" : ""}`}
                    style={{ display:"inline-flex",alignItems:"center",gap:6 }}
                  >
                    <span aria-hidden="true" style={{ width:14,height:14,borderRadius:4,flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:900,lineHeight:1,border:on ? "2px solid #818cf8" : "2px solid #64748b",background:on ? "#6366f1" : "transparent",color:"#fff" }}>{on ? "✓" : ""}</span>
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Brand Grid */}
            <div style={{ background:"rgba(255,255,255,.04)",borderRadius:20,border:"1px solid rgba(255,255,255,.06)",padding:24 }}>
              <h2 style={{ fontSize:18,fontWeight:700,color:"#e2e8f0",marginBottom:20 }}>
                Select a Brand
                <span style={{ fontSize:13,fontWeight:500,color:"#64748b",marginLeft:8 }}>
                  {filterMode === "incoming" ? "🚢 Overseas" : filterMode === "ats" ? (warehouseFilter !== "all" ? `🏭 ${warehouseFilter.toUpperCase()} Only` : "🏭 Warehouse ATS") : "📦 All"}
                </span>
                {brandCategories.length > 0 && (
                  <span style={{ fontSize:12,fontWeight:700,color:"#818cf8",marginLeft:8,background:"rgba(99,102,241,.15)",padding:"3px 10px",borderRadius:20,border:"1px solid rgba(99,102,241,.3)" }}>
                    {filteredBrands.length} brand{filteredBrands.length !== 1 ? "s" : ""}
                  </span>
                )}
              </h2>
              {filteredBrands.length === 0 ? (
                <div style={{ textAlign:"center",padding:60,color:"#64748b" }}>
                  <p style={{ fontSize:48,marginBottom:12 }}>🔍</p>
                  <p style={{ fontSize:16 }}>
                    {facOn && datesOn ? `Nothing overseas from ${facText} arrives in these delivery dates`
                      : datesOn ? "Nothing overseas arrives in these delivery dates"
                      : facOn ? `Nothing overseas from ${facText}${brandCategories.length ? ` in ${brandCategories.length > 1 ? "these categories" : "this category"}` : ""}`
                      : `No brands found for ${brandCategories.length > 1 ? "these categories" : "this category"}`}
                  </p>
                  <div style={{ display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:16 }}>
                    {datesOn && (
                      <button onClick={() => setDateWindow(EMPTY_DATE_WINDOW)} style={{ background:"linear-gradient(135deg,#f59e0b,#d97706)",color:"#fff",border:"none",padding:"10px 24px",borderRadius:10,fontWeight:700,cursor:"pointer",fontSize:14 }}>
                        Clear dates
                      </button>
                    )}
                    {facOn && (
                      <button onClick={() => setFactoryPicks([])} style={{ background:"linear-gradient(135deg,#a78bfa,#7c3aed)",color:"#fff",border:"none",padding:"10px 24px",borderRadius:10,fontWeight:700,cursor:"pointer",fontSize:14 }}>
                        Clear factories
                      </button>
                    )}
                    {brandCategories.length > 0 && (
                      <button onClick={() => setBrandCategories([])} style={{ background:"linear-gradient(135deg,#818cf8,#6366f1)",color:"#fff",border:"none",padding:"10px 24px",borderRadius:10,fontWeight:700,cursor:"pointer",fontSize:14 }}>
                        Show All Brands
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:16 }}>
                  {/* every brand's styles on one page, like the online catalog's All Brands tile */}
                  <BrandCard abbr={ALL_BRANDS} data={allBrandsTile} icon="🏷️"
                    subtitle={`${filteredBrands.length} brand${filteredBrands.length === 1 ? "" : "s"} combined`}
                    onClick={() => goToInventory(ALL_BRANDS)} filterMode={filterMode} brandCategories={brandCategories} styleOverrides={styleOverrides} warehouseFilter={warehouseFilter} />
                  {filteredBrands.map(([abbr, data]) => (
                    <BrandCard key={abbr} abbr={abbr} data={data} onClick={() => goToInventory(abbr)} filterMode={filterMode} brandCategories={brandCategories} styleOverrides={styleOverrides} warehouseFilter={warehouseFilter} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* PO SEARCH VIEW */}
        {view === "po" && (
          <PoResultsView ids={poIds} missing={poMissing} index={poIndex} lookup={poLookup}
            ordersStatus={ordersStatus} onRetryOrders={() => loadOpenOrders(30000)}
            onAdd={addToPoView} onRemove={removeFromPoView} onBack={goToBrands} onTile={openPoStyle}
            filterMode={filterMode} warehouseFilter={warehouseFilter} colorMap={colorMap} styleOverrides={styleOverrides} />
        )}

        {/* INVENTORY VIEW */}
        {/* the open brand dropped out of the view (e.g. nothing arrives in the date window) */}
        {view === "inventory" && currentBrand && !brandData && (
          <div style={{ textAlign:"center",padding:60,color:"#64748b" }}>
            <p style={{ fontSize:48,marginBottom:12 }}>🔍</p>
            <p style={{ fontSize:16,color:"#cbd5e1" }}>
              {(() => {
                if (isAllBrands) {   // no brand at all in view
                  return facOn && datesOn ? `Nothing overseas from ${facText} arrives in these delivery dates`
                    : datesOn ? "Nothing overseas arrives in these delivery dates"
                    : facOn ? `Nothing overseas from ${facText}`
                    : "No styles in this view";
                }
                const name = (BRAND_MAPPING[currentBrand] || {}).full_name || currentBrand;
                return facOn && datesOn ? `${name} has nothing from ${facText} arriving in these delivery dates`
                  : datesOn ? `${name} has nothing arriving in these delivery dates`
                  : facOn ? `${name} has no production from ${facText}`
                  : `${name} has no styles in this view`;
              })()}
            </p>
            <div style={{ display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:16 }}>
              {datesOn && (
                <button onClick={() => setDateWindow(EMPTY_DATE_WINDOW)} className="filter-pill active">Clear dates</button>
              )}
              {facOn && (
                <button onClick={() => setFactoryPicks([])} className="filter-pill active">Clear factories</button>
              )}
              <button onClick={goToBrands} className="filter-pill">← Brands</button>
            </div>
          </div>
        )}

        {view === "inventory" && brandData && (
          <>
            {/* Header */}
            <div style={{ display:"flex",alignItems:"center",gap:16,marginBottom:20,flexWrap:"wrap" }}>
              <button onClick={goToBrands} style={{ background:"rgba(255,255,255,.08)",color:"#e2e8f0",border:"1px solid rgba(255,255,255,.1)",padding:"9px 16px",borderRadius:10,fontWeight:600,fontSize:13,cursor:"pointer" }}>
                ← Brands
              </button>
              <div style={{ display:"flex",alignItems:"center",gap:12,flex:1 }}>
                {isAllBrands ? (
                  <div style={{ width:40,height:40,borderRadius:"50%",background:"linear-gradient(135deg,#7c3aed,#4f46e5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0 }}>🏷️</div>
                ) : (
                  <img src={brandData.logo || DEFAULT_LOGO} alt={brandData.full_name} style={{ height:40,maxWidth:120,objectFit:"contain",borderRadius:6 }} onError={e => e.target.style.display="none"} />
                )}
                <div>
                  <h2 style={{ fontSize:22,fontWeight:800,color:"#f1f5f9" }}>{isAllBrands ? "All Brands" : brandData.full_name}</h2>
                  <p style={{ fontSize:13,color:"#64748b" }}>
                    {isAllBrands
                      ? `${brandData.brandCount} brand${brandData.brandCount === 1 ? "" : "s"} · ${brandData.items.length.toLocaleString()} styles`
                      : `${currentBrand} · ${brandData.items.length} styles`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowColorSummary(p => !p); if (showFabricSummary) setShowFabricSummary(false); }}
                style={{
                  background: showColorSummary ? "linear-gradient(135deg,#0ea5e9,#0284c7)" : "rgba(255,255,255,.08)",
                  color: showColorSummary ? "#fff" : "#c7d2fe",
                  border: showColorSummary ? "1px solid #0284c7" : "1px solid rgba(255,255,255,.1)",
                  padding:"9px 18px",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",
                  transition:"all .2s",whiteSpace:"nowrap",flexShrink:0
                }}
              >
                🎨 {showColorSummary ? "✕ Hide Summary (Colors)" : "Show Summary (Colors)"}
              </button>
              <button
                onClick={() => { setShowFabricSummary(p => !p); if (showColorSummary) setShowColorSummary(false); }}
                style={{
                  background: showFabricSummary ? "linear-gradient(135deg,#10b981,#059669)" : "rgba(255,255,255,.08)",
                  color: showFabricSummary ? "#fff" : "#c7d2fe",
                  border: showFabricSummary ? "1px solid #059669" : "1px solid rgba(255,255,255,.1)",
                  padding:"9px 18px",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer",
                  transition:"all .2s",whiteSpace:"nowrap",flexShrink:0
                }}
              >
                🧵 {showFabricSummary ? "✕ Hide Summary (Fabrics)" : "Show Summary (Fabrics)"}
              </button>
            </div>

            {/* All Brands page: tick the brands to show (the catalog's Show Brands) */}
            {isAllBrands && <BrandPickPanel value={allBrandPicks} onChange={setAllBrandPicks} list={allBrandsPickList} />}

            {/* Brand Stats Bar */}
            {(() => {
              const { wh, inc, ats } = listTotals(filteredItems);
              return (
                <div style={{ display:"flex",gap:10,marginBottom:20,flexWrap:"wrap" }}>
                  <div style={{ flex:1,minWidth:100,background:"linear-gradient(135deg,#a78bfa,#7c3aed)",padding:"12px 16px",borderRadius:12,color:"#fff" }}>
                    <p style={{ fontSize:10,opacity:.8,fontWeight:600 }}>{warehouseFilter !== "all" ? `🏭 ${warehouseFilter.toUpperCase()} Stock` : "🏭 WH Stock"}</p>
                    <p style={{ fontSize:22,fontWeight:800 }}>{wh.toLocaleString()}</p>
                  </div>
                  <div style={{ flex:1,minWidth:100,background:"linear-gradient(135deg,#fbbf24,#d97706)",padding:"12px 16px",borderRadius:12,color:"#fff" }}>
                    <p style={{ fontSize:10,opacity:.8,fontWeight:600 }}>🚢 Incoming</p>
                    <p style={{ fontSize:22,fontWeight:800 }}>{inc.toLocaleString()}</p>
                  </div>
                  <div style={{ flex:1,minWidth:100,background:"linear-gradient(135deg,#34d399,#059669)",padding:"12px 16px",borderRadius:12,color:"#fff" }}>
                    <p style={{ fontSize:10,opacity:.8,fontWeight:600 }}>📦 ATS</p>
                    <p style={{ fontSize:22,fontWeight:800 }}>{ats.toLocaleString()}</p>
                  </div>
                </div>
              );
            })()}

            {/* Search & Filters */}
            <div style={{ background:"rgba(255,255,255,.04)",borderRadius:16,border:"1px solid rgba(255,255,255,.06)",padding:18,marginBottom:20 }}>
              <div style={{ display:"flex",gap:12,flexWrap:"wrap",alignItems:"center",marginBottom:14 }}>
                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder={`🔍 Search ${brandData.full_name} styles...`}
                  style={{ flex:1,minWidth:200,padding:"10px 16px",borderRadius:10,border:"2px solid #334155",background:"rgba(255,255,255,.04)",color:"#e2e8f0",fontSize:14 }}
                />
                <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                  style={{ padding:"10px 14px",borderRadius:10,border:"2px solid #334155",background:"#1e293b",color:"#e2e8f0",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  <option value="ats-desc">ATS: High → Low</option>
                  <option value="ats-asc">ATS: Low → High</option>
                  <option value="sku-asc">SKU: A → Z</option>
                  <option value="sku-desc">SKU: Z → A</option>
                  {filterMode === "incoming" && <option value="arrival-asc">📅 Arriving Earliest</option>}
                  {filterMode === "incoming" && <option value="arrival-desc">📅 Arriving Latest</option>}
                </select>
                <select value={Array.isArray(categoryFilter) ? "__multi__" : categoryFilter} onChange={e => {
                    if (e.target.value === "__multi__") return;
                    // Changing the category drops the Color / Fabric drill selections first.
                    // Those are FROZEN SKU SETS captured when the summary row was tapped, so
                    // "shirt fabric" + "Dress Pants" intersects to zero: the grid shows
                    // "No products match your filters" while a stale chip still renders, and
                    // the panel row you'd tap to undo it has already vanished from the
                    // recomputed list (David, Sep 17 2026).
                    setColorCategoryFilter(null); setFabricCodeFilter(null);
                    setCategoryFilter(e.target.value);
                  }}
                  style={{ padding:"10px 14px",borderRadius:10,border:"2px solid #334155",background:"#1e293b",color:"#e2e8f0",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  {Array.isArray(categoryFilter) && <option value="__multi__">✓ {categoryFilter.length} categories</option>}
                  <option value="all">All Products</option>
                  <option value="long_sleeve">👔 Long Sleeve Shirts</option>
                  <option value="short_sleeve">👕 Short Sleeve Shirts</option>
                  <option value="big_tall">🧢 Big &amp; Tall</option>
                  <option value="pants">👖 Dress Pants</option>
                  <option value="sportswear">🏋️ Sportswear</option>
                  <option value="blazers">🤵 Blazers/Vests</option>
                  <option value="young_men">🧒 Young Men</option>
                  <option value="accessories">🎀 Ties &amp; Accessories</option>
                </select>
              </div>



              <p style={{ fontSize:12,color:"#64748b",marginTop:10,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                Showing <strong style={{ color:"#e2e8f0" }}>{filteredItems.length}</strong> {flowMode && filterMode === "incoming" ? "flow rows" : `of ${brandData.items.length} styles`}
                <span style={{ display:"inline-flex",gap:6,alignItems:"center",marginLeft:4 }}>
                  <span style={{ fontSize:11,color:"#c4b5fd",background:"rgba(124,58,237,.15)",padding:"2px 8px",borderRadius:12,fontWeight:700,border:"1px solid rgba(124,58,237,.25)" }}>
                    🏭 {listTotals(filteredItems).wh.toLocaleString()} {warehouseFilter !== "all" ? warehouseFilter.toUpperCase() : "WH"}
                  </span>
                  {listTotals(filteredItems).inc > 0 && (
                    <span style={{ fontSize:11,color:"#fbbf24",background:"rgba(245,158,11,.12)",padding:"2px 8px",borderRadius:12,fontWeight:700,border:"1px solid rgba(245,158,11,.25)" }}>
                      🚢 {listTotals(filteredItems).inc.toLocaleString()} Inc
                    </span>
                  )}
                  <span style={{ fontSize:11,color:"#93c5fd",background:"rgba(99,102,241,.12)",padding:"2px 8px",borderRadius:12,fontWeight:700,border:"1px solid rgba(99,102,241,.25)" }}>
                    {listTotals(filteredItems).ats.toLocaleString()} ATS
                  </span>
                </span>
                {categoryIsActive(categoryFilter) && (
                  <span style={{ display:"inline-flex",alignItems:"center",gap:4,background:"rgba(99,102,241,.15)",color:"#818cf8",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,border:"1px solid rgba(99,102,241,.3)" }}>
                    {categoryFilterLabel(categoryFilter)}
                    <button onClick={() => setCategoryFilter("all")} style={{ background:"none",border:"none",color:"#818cf8",cursor:"pointer",fontSize:12,padding:0,lineHeight:1,marginLeft:2 }}>✕</button>
                  </span>
                )}
                {isAllBrands && allBrandPicks.length > 0 && (
                  <span style={{ display:"inline-flex",alignItems:"center",gap:4,background:"rgba(99,102,241,.15)",color:"#a5b4fc",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,border:"1px solid rgba(99,102,241,.3)" }}>
                    🏷️ {allBrandsTitle(allBrandPicks, brands)}
                    <button onClick={() => setAllBrandPicks([])} aria-label="Show every brand" style={{ background:"none",border:"none",color:"#a5b4fc",cursor:"pointer",fontSize:12,padding:0,lineHeight:1,marginLeft:2 }}>✕</button>
                  </span>
                )}
                {colorCategoryFilter && (
                  <span style={{ display:"inline-flex",alignItems:"center",gap:4,background:"rgba(14,165,233,.15)",color:"#38bdf8",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,border:"1px solid rgba(14,165,233,.3)" }}>
                    🎨 {colorCategoryFilter.label}
                    <button onClick={() => setColorCategoryFilter(null)} style={{ background:"none",border:"none",color:"#38bdf8",cursor:"pointer",fontSize:12,padding:0,lineHeight:1,marginLeft:2 }}>✕</button>
                  </span>
                )}
                {fabricCodeFilter && (
                  <span style={{ display:"inline-flex",alignItems:"center",gap:4,background:"rgba(16,185,129,.15)",color:"#34d399",padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,border:"1px solid rgba(16,185,129,.3)" }}>
                    🧵 {fabricCodeFilter.label}
                    <button onClick={() => setFabricCodeFilter(null)} style={{ background:"none",border:"none",color:"#34d399",cursor:"pointer",fontSize:12,padding:0,lineHeight:1,marginLeft:2 }}>✕</button>
                  </span>
                )}
                {filterMode !== "all" && (
                  <span style={{
                    display:"inline-flex",alignItems:"center",gap:4,
                    background: filterMode === "incoming" ? "rgba(245,158,11,.15)" : "rgba(59,130,246,.15)",
                    color: filterMode === "incoming" ? "#f59e0b" : "#60a5fa",
                    padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,
                    border: `1px solid ${filterMode === "incoming" ? "rgba(245,158,11,.3)" : "rgba(59,130,246,.3)"}`
                  }}>
                    {filterMode === "incoming" ? "🚢 Overseas Only" : warehouseFilter !== "all" ? `🏭 ${warehouseFilter.toUpperCase()} Only` : "🏭 Warehouse ATS"}
                  </span>
                )}
                {flowMode && filterMode === "incoming" && (
                  <span style={{
                    display:"inline-flex",alignItems:"center",gap:4,
                    background:"rgba(180,83,9,.15)",color:"#f59e0b",
                    padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,
                    border:"1px solid rgba(245,158,11,.4)"
                  }}>
                    📊 Flow Mode
                    <button onClick={() => setFlowMode(false)} style={{ background:"none",border:"none",color:"#f59e0b",cursor:"pointer",fontSize:12,padding:0,lineHeight:1,marginLeft:2 }}>✕</button>
                  </span>
                )}
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")}
                    style={{ fontSize:11,color:"#818cf8",background:"none",border:"none",cursor:"pointer",fontWeight:600 }}>Clear search</button>
                )}
              </p>
            </div>

            {/* Color Summary Panel */}
            {showColorSummary && (
              <ColorSummaryPanel
                items={categoryFilteredItems}
                colorMap={colorMap}
                brandAbbr={isAllBrands ? null : currentBrand}
                filterMode={filterMode}
                activeColorFilter={colorCategoryFilter}
                onColorFilter={setColorCategoryFilter}
                styleOverrides={styleOverrides}
                warehouseFilter={warehouseFilter}
              />
            )}

            {/* Fabric Summary Panel */}
            {showFabricSummary && (
              <FabricSummaryPanel
                items={categoryFilteredItems}
                filterMode={filterMode}
                activeFabricFilter={fabricCodeFilter}
                onFabricFilter={setFabricCodeFilter}
                styleOverrides={styleOverrides}
                warehouseFilter={warehouseFilter}
              />
            )}

            {/* Product Grid */}
            {filteredItems.length === 0 ? (
              <div style={{ textAlign:"center",padding:60,color:"#64748b" }}>
                <p style={{ fontSize:48,marginBottom:12 }}>🔍</p>
                <p style={{ fontSize:16 }}>No products match your filters</p>
              </div>
            ) : flowMode && filterMode === "incoming" ? (
              /* ── Flow Mode Grid: grouped by delivery date ── */
              <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:16 }}>
                {(() => {
                  let lastDateStr = null;
                  const useEtd = sortBy.startsWith("etd");
                  return shownItems.map((item, idx) => {
                    const dateObj = useEtd ? item._flow_etd : item._flow_arrival;
                    const dateStr = dateObj ? formatDateShort(dateObj) : "No Date";
                    const etdStr = item._flow_etd ? formatDateShort(item._flow_etd) : "—";
                    const arrStr = item._flow_arrival ? formatDateShort(item._flow_arrival) : "—";
                    const showSep = dateStr !== lastDateStr;
                    if (showSep) lastDateStr = dateStr;
                    return (
                      <Fragment key={(isAllBrands ? `${item.brand_abbr || item.brand}|` : "") + (item._flow_key || `flow_${idx}`)}>
                        {showSep && (
                          <div style={{ gridColumn:"1 / -1",margin:"12px 0 4px" }}>
                            <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                              <div style={{ flex:1,height:2,background:"linear-gradient(90deg,#f59e0b,#fbbf24,transparent)" }} />
                              <span style={{ fontWeight:700,fontSize:13,color:"#92400e",whiteSpace:"nowrap",padding:"6px 16px",background:"linear-gradient(135deg,#fef3c7,#fde68a)",borderRadius:99,border:"1px solid #f59e0b" }}>
                                {item._flow_fob_flag
                                  ? <>🚢 Ex-Factory: <span style={{ background:"#dbeafe",color:"#1d4ed8",padding:"0 6px",borderRadius:4 }}>FOB</span> → Arrival: <span style={{ background:"#dbeafe",color:"#1d4ed8",padding:"0 6px",borderRadius:4 }}>FOB</span></>
                                  : <>📅 Ex-Factory: {etdStr} → Arrival: {arrStr}</>}
                              </span>
                              <div style={{ flex:1,height:2,background:"linear-gradient(90deg,transparent,#fbbf24,#f59e0b)" }} />
                            </div>
                          </div>
                        )}
                        <ProductCard key={item._flow_key || `${item.sku}_${idx}`} item={item} onClick={() => goToDetail(item)} onRoutingClick={(it) => setRoutingItem(it)} filterMode={filterMode} prodData={productionData} colorMap={colorMap} bannerRules={bannerRules} suppressionOverrides={suppressionOverrides} styleOverrides={styleOverrides} warehouseFilter={warehouseFilter} deductionAssignments={deductionAssignments} transferIndex={transferIndex} />
                      </Fragment>
                    );
                  });
                })()}
              </div>
            ) : (
              <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:16 }}>
                {shownItems.map(item => (
                  <ProductCard key={isAllBrands ? `${item.brand_abbr || item.brand}|${item.sku}` : item.sku} item={item} onClick={() => goToDetail(item)} onRoutingClick={(it) => setRoutingItem(it)} filterMode={filterMode} prodData={productionData} colorMap={colorMap} bannerRules={bannerRules} suppressionOverrides={suppressionOverrides} styleOverrides={styleOverrides} warehouseFilter={warehouseFilter} deductionAssignments={deductionAssignments} transferIndex={transferIndex} />
                ))}
              </div>
            )}
            {/* All Brands page: the next page of tiles */}
            {shownItems.length < filteredItems.length && (() => {
              const left = filteredItems.length - shownItems.length;
              const rowWord = flowMode && filterMode === "incoming" ? "rows" : "styles";
              return (
                <button onClick={() => setAllBrandsShown({ key: allBrandsListKey, n: allBrandsShownN + ALL_BRANDS_PAGE })}
                  style={{ width:"100%", padding:"13px 0", borderRadius:12, border:"1px solid rgba(255,255,255,.14)", background:"rgba(255,255,255,.05)", color:"#e2e8f0", fontSize:14, fontWeight:700, cursor:"pointer", marginTop:16 }}>
                  Show {Math.min(ALL_BRANDS_PAGE, left).toLocaleString()} more {rowWord} ({left.toLocaleString()} left)
                </button>
              );
            })()}
          </>
        )}
        </>}

        {/* PRODUCTION TAB */}
        {activeTab === "production" && (
          <ProductionAuditView productionData={productionData} openOrdersData={openOrdersData} styleOverrides={styleOverrides} inventory={recapItems.length ? recapItems : allItems} onStyleClick={(item) => setSelectedItem(item)} value={auditView} onChange={setAuditView} />
        )}

        {/* OVERSEAS SUMMARY TAB */}
        {activeTab === "overseas" && (
          <OverseasSummaryView
            inventory={inventory}
            overseasBrands={overseasBrands}
            productionData={productionData}
            suppressionOverrides={suppressionOverrides}
            deductionAssignments={deductionAssignments}
            styleOverrides={styleOverrides}
            colorMap={colorMap}
            brands={brands}
            onItemClick={(item) => setSelectedItem(item)}
            dateWindow={dateWindow}
            onDateWindowChange={setDateWindow}
            factories={factoryPicks}
            onFactoriesChange={setFactoryPicks}
          />
        )}

        {/* ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <AnalyticsView inventory={routingSource} colorMap={colorMap} styleOverrides={styleOverrides} deductionAssignments={deductionAssignments} smartPerSku={smartPerSku} />
        )}

        {/* CALENDAR TAB */}
        {activeTab === "calendar" && (
          <ProductionCalendarView productionData={productionData} openOrdersData={openOrdersData} styleOverrides={styleOverrides} inventory={recapItems.length ? recapItems : allItems} onStyleClick={(item) => setSelectedItem(item)} value={calView} onChange={setCalView} />
        )}

        {/* AGING TAB */}
        {activeTab === "aging" && (
          <InventoryAgingView styleOverrides={styleOverrides} value={agingView} onChange={setAgingView} />
        )}
      </main>

      {/* ─── FLOATING BACK BUTTON (inventory view) ─── */}
      {activeTab === "inventory" && (view === "inventory" || view === "po") && (
        <button onClick={goToBrands} style={{
          position:"fixed", bottom:88, left:24, zIndex:900,
          background:"linear-gradient(135deg,#334155,#1e293b)", color:"#e2e8f0",
          border:"1px solid rgba(255,255,255,.15)", padding:"12px 20px", borderRadius:14,
          fontWeight:700, fontSize:14, cursor:"pointer",
          boxShadow:"0 8px 24px rgba(0,0,0,.4)", display:"flex", alignItems:"center", gap:8,
          transition:"all .2s"
        }}
        onMouseEnter={e => { e.currentTarget.style.background = "linear-gradient(135deg,#667eea,#764ba2)"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "linear-gradient(135deg,#334155,#1e293b)"; }}
        >
          ← Brands
        </button>
      )}

      {/* ─── BOTTOM TAB BAR ─── */}
      <div style={{
        position:"fixed", bottom:0, left:0, right:0, zIndex:950,
        background:"rgba(15,23,42,.95)", backdropFilter:"blur(16px)",
        borderTop:"1px solid rgba(255,255,255,.08)",
        display:"flex", justifyContent:"center", gap:0,
        paddingBottom:"env(safe-area-inset-bottom, 0px)"
      }}>
        {[
          { key:"inventory", label:"Inventory", icon:"📦", activeColor:"#818cf8" },
          { key:"production", label:"Production Audit", icon:"🏭", activeColor:"#0891b2" },
          { key:"overseas", label:"Overseas", icon:"🚢", activeColor:"#f59e0b" },
          { key:"analytics", label:"Analytics", icon:"📊", activeColor:"#10b981" },
          { key:"calendar", label:"Calendar", icon:"📅", activeColor:"#a78bfa" },
          { key:"aging", label:"Aging", icon:"⏳", activeColor:"#fb7185" },
        ].map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
              flex:1, maxWidth:200, display:"flex", flexDirection:"column", alignItems:"center", gap:3,
              padding:"10px 0 12px", background:"transparent", border:"none", cursor:"pointer",
              position:"relative", transition:"all .2s"
            }}>
              {isActive && <div style={{ position:"absolute", top:0, left:"20%", right:"20%", height:3, borderRadius:"0 0 3px 3px", background:tab.activeColor }} />}
              <span style={{ fontSize:22, filter: isActive ? "none" : "grayscale(0.7)", transition:"filter .2s" }}>{tab.icon}</span>
              <span style={{ fontSize: tab.label.length > 12 ? 10 : 11, fontWeight: isActive ? 800 : 600, color: isActive ? tab.activeColor : "#64748b", transition:"color .2s", letterSpacing: tab.label.length > 12 ? 0 : ".02em", lineHeight:1.15, textAlign:"center", maxWidth:78, minHeight:23, display:"flex", alignItems:"flex-start", justifyContent:"center" }}>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ─── MODALS ────────────────────────── */}
      {selectedItem && (
        <ProductDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} onAddToCart={addToCart} filterMode={filterMode} prodData={productionData} colorMap={colorMap} allocationData={allocationData} apoData={apoData} openOrdersData={openOrdersData} suppressionOverrides={suppressionOverrides} styleOverrides={styleOverrides} prepackDefaults={prepackDefaults} deductionAssignments={deductionAssignments} />
      )}
      {routingItem && (
        <RoutingModal
          baseStyle={(routingItem.sku || "").toUpperCase()}
          onClose={() => setRoutingItem(null)}
          inventory={inventory}
          productionData={productionData}
          openOrdersData={openOrdersData}
          apoData={apoData}
          allocationData={allocationData}
        />
      )}
      {showCart && (
        <CartModal cart={cart} onClose={() => setShowCart(false)}
          onRemove={i => setCart(prev => prev.filter((_,idx) => idx !== i))}
          onClear={() => { setCart([]); setShowCart(false); }}
          onUpdateQty={(i, qty) => setCart(prev => { const u = [...prev]; u[i] = {...u[i], qty}; return u; })}
          styleOverrides={styleOverrides}
        />
      )}
      {showExport && (
        <ExportPanel onClose={() => setShowExport(false)} brands={brands} currentBrand={currentBrand} currentLabel={isAllBrands ? allBrandsTitle(allBrandPicks, brands) : undefined} filterMode={filterMode} API_URL={API_URL} filteredItems={filteredItems} productionData={productionData} viewMode={view} suppressionOverrides={suppressionOverrides} styleOverrides={styleOverrides} colorMap={colorMap} prepackDefaults={prepackDefaults} inventory={inventory} flowMode={flowMode} warehouseFilter={warehouseFilter} factoryPicks={factoryPicks} />
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
