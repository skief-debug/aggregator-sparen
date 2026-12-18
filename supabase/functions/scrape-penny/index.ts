// Supabase Edge Function: scrape-penny (direct from penny.de, public pages only)
// 1) Public market list /.rest/market -> selling region of our market (Wadersloh, 230430).
// 2) Public regional offers page /angebote/<region> embeds all offers as schema.org JSON-LD (OfferCatalog):
//    name, description ("je 500 g (1 kg = 9.54)"), price, validFrom/validThrough, image URL, product URL.
//    Sections: ab-montag / ab-donnerstag / ab-freitag / ab-naechsten-montag (= next week).
// robots.txt: "Allow: /". 2 requests per run. No strike price on the page -> only the current price is stored.
// ?dry=1 -> parse only, no DB writes.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { categorize } from "../_shared/categorize.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36";
const BASE = "https://www.penny.de";
const MARKET_ID = "230430"; // PENNY Wadersloh (PLZ 59329)
const FALLBACK_REGION = "15A-10-31";

// Penny's own section names as a fallback hint when our rules find nothing.
const SECTION_HINT: [RegExp, string][] = [
  [/obst|gem(ü|ue)se/i, "Obst & Gemüse"],
  [/fleisch|wurst/i, "Fleisch & Fisch"],
  [/getr(ä|ae)nke/i, "Getränke"],
  [/s(ü|ue)(ß|ss)igkeiten|snacks/i, "Süßes & Snacks"],
  [/k(ü|ue)hlregal/i, "Milch & Käse"],
  [/drogerie/i, "Haushalt & Pflege"],
  [/haushalt-und-wohnen|sport|kinderwelt|multimedia|elektronik|pflanzen/i, "Non-Food"],
  [/kochen-und-backen/i, "Non-Food"],
];

async function getText(url: string) {
  const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "de-DE", accept: "text/html,application/json" } });
  return { ok: r.ok, status: r.status, text: await r.text() };
}

async function region(): Promise<string> {
  try {
    const r = await getText(`${BASE}/.rest/market`);
    const m = JSON.parse(r.text).find((x: any) => x.wwIdent === MARKET_ID);
    return m?.sellingRegion || FALLBACK_REGION;
  } catch (_) { return FALLBACK_REGION; }
}

const euro = (s: string) => Number(s).toFixed(2).replace(".", ",");

function splitDescription(desc: string) {
  // "je 500 g (1 kg = 9.54)" -> unit "je 500 g", base "9,54 € / 1 kg"
  const m = desc.match(/\(\s*([\d.,]+\s*\w+)\s*=\s*([\d.,]+)\s*\)/);
  const unit = desc.replace(/\([^)]*\)/g, "").trim() || null;
  const base = m ? `${euro(m[2].replace(",", "."))} € / ${m[1].replace(/\s+/g, " ")}` : null;
  return { unit, base };
}

Deno.serve(async (req) => {
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  let { data: store, error } = await supabase.from("stores").select("id").eq("slug", "penny").single();
  if (error) { await new Promise((r) => setTimeout(r, 3000)); ({ data: store, error } = await supabase.from("stores").select("id").eq("slug", "penny").single()); }
  if (error || !store) return new Response(JSON.stringify({ error: `store lookup failed: ${error?.message ?? "penny not in stores"}` }), { status: 500 });

  const reg = await region();
  const pageUrl = `${BASE}/angebote/${reg}`;
  const page = await getText(pageUrl);
  if (!page.ok) return new Response(JSON.stringify({ error: `penny page ${page.status}`, region: reg }), { status: 502 });

  const blocks = [...page.text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const all = new Map<string, any>();
  const sections: Record<string, number> = {};
  for (const b of blocks) {
    let j: any; try { j = JSON.parse(b); } catch (_) { continue; }
    for (const g of j["@graph"] || []) {
      if (g["@type"] !== "OfferCatalog") continue;
      const section = String(g["@id"] || "").split("#")[1] || "";
      sections[section] = (g.itemListElement || []).length;
      for (const li of g.itemListElement || []) {
        const it = li.item, o = it?.offers;
        if (!it?.name || !o?.price || !o.validFrom) continue;
        const price = Number(o.price);
        if (!(price > 0)) continue;
        const { unit, base } = splitDescription(String(it.description || ""));
        let cat = categorize(it.name, unit);
        if (cat.category === "Sonstiges") {
          const hint = SECTION_HINT.find(([re]) => re.test(section))?.[1];
          if (hint) cat = { ...cat, category: hint, is_non_food: hint === "Non-Food" };
        }
        const key = `${it.url || it.name}|${o.validFrom}|${price}`;
        all.set(key, {
          store_id: store.id,
          title: String(it.name).substring(0, 255),
          brand: null,
          subtitle: unit,
          price,
          original_price: null,
          reference_price_type: null,
          app_price: null,
          app_price_condition: null,
          is_app_exclusive: false,
          price_per_unit_label: base,
          discount_pct: 0,
          image_url: it.image || null,
          valid_from: o.validFrom,
          valid_to: o.validThrough || o.priceValidUntil || o.validFrom,
          category: cat.category,
          subcategory: cat.subcategory,
          is_alcohol: cat.is_alcohol,
          is_non_food: cat.is_non_food,
          source_url: it.url || pageUrl,
          scraped_at: new Date().toISOString(),
        });
      }
    }
  }
  const deals = [...all.values()];
  const summary = { ok: true, store: "penny", region: reg, unique: deals.length, sections: Object.keys(sections).length,
    byStart: deals.reduce((a: any, d) => ((a[d.valid_from] = (a[d.valid_from] || 0) + 1), a), {}),
    sonstiges: deals.filter((d) => d.category === "Sonstiges").length };
  if (dry) return new Response(JSON.stringify({ ...summary, sample: deals.slice(0, 3) }), { headers: { "content-type": "application/json" } });
  if (deals.length < 50) return new Response(JSON.stringify({ ...summary, skipped: "too few deals, kept old data" }), { headers: { "content-type": "application/json" } });
  const del = await supabase.from("deals").delete().eq("store_id", store.id);
  if (del.error) return new Response(JSON.stringify({ error: del.error.message }), { status: 500 });
  for (let i = 0; i < deals.length; i += 200) {
    const { error: e } = await supabase.from("deals").insert(deals.slice(i, i + 200));
    if (e) return new Response(JSON.stringify({ error: e.message, insertedBefore: i }), { status: 500 });
  }
  return new Response(JSON.stringify({ ...summary, inserted: deals.length }), { headers: { "content-type": "application/json" } });
});
