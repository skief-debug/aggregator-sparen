// ⚠️ TEST-QUELLE – NICHT FÜR DEN STORE-ROLLOUT ⚠️
// Lidl + Netto via Marktguru (nicht-öffentliche API = rechtlich rote Zone, siehe docs/datenquellen.md).
// Nur für private Tests des MVP, bis eine saubere Quelle (Lizenz/Freigabe) existiert.
// Jedes Angebot trägt data_source = 'marktguru'. Vor dem Launch: Funktion abschalten +
//   delete from deals where data_source = 'marktguru';
// Streichpreise: Marktguru sagt nicht, ob es eine 30-Tage-Referenz ist -> reference_price_type = null (App zeigt keinen).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { categorize } from "../_shared/categorize.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const H = {
  "x-apikey": "8Kk+pmbf7TgJ9nVj2cXeA7P5zBGv8iuutVVMRfOfvNE=",
  "x-clientkey": "FtBfWwvvo8TcBpzGO5lHmTGi68ayFC/DTT4YPQuXcTA=",
  origin: "https://www.marktguru.de",
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
  accept: "application/json",
};
const ZIP = "59329";
const STORES = [
  { slug: "lidl", mg: 126679 },
  { slug: "netto", mg: 126735 },
];
const berlin = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

async function offers(adv: number): Promise<any[]> {
  const url = (limit: number, offset: number) => `https://api.marktguru.de/api/v1/offers?advertiserId=${adv}&limit=${limit}&offset=${offset}&zipCode=${ZIP}`;
  const c = await fetch(url(1, 0), { headers: H });
  if (!c.ok) throw new Error(`MG count ${c.status}`);
  const total = (await c.json()).totalResults || 0;
  let all: any[] = [];
  for (let o = 0; o < total; o += 200) {
    const r = await fetch(url(200, o), { headers: H });
    if (!r.ok) throw new Error(`MG page ${r.status}`);
    all = all.concat((await r.json()).results || []);
    await new Promise((x) => setTimeout(x, 300));
  }
  return all;
}

function map(o: any, storeId: string) {
  const from = berlin(o.validityDates?.[0]?.from || new Date().toISOString());
  const to = berlin(o.validityDates?.[0]?.to || new Date(Date.now() + 6 * 864e5).toISOString());
  const brand = o.brand ? (typeof o.brand === "string" ? o.brand : o.brand.name) : null;
  const product = o.product?.name || null;
  const title = product && brand ? `${brand} ${product}` : product || String(o.description || "Angebot").replace(/^HINWEIS:\s*/i, "").trim();
  const rawCat = o.categories?.[0]?.name || null;
  const cat = categorize(title, rawCat);
  let base: string | null = null;
  if (o.referencePrice != null && o.unit?.shortName) {
    const u = String(o.unit.shortName).toLowerCase() === "kg" ? "kg" : String(o.unit.shortName).toLowerCase() === "l" ? "l" : o.unit.shortName;
    base = `${Number(o.referencePrice).toFixed(2).replace(".", ",")} € / ${u}`;
  }
  return {
    store_id: storeId, title: title.substring(0, 255), brand: brand ? String(brand).substring(0, 100) : null,
    subtitle: null, price: o.price, original_price: null, reference_price_type: null,
    app_price: null, app_price_condition: null, is_app_exclusive: false,
    price_per_unit_label: base, discount_pct: 0,
    image_url: `https://cdn.marktguru.de/api/v1/offers/${o.id}/images/default/0/medium.webp`,
    valid_from: from, valid_to: to,
    category: cat.category, subcategory: cat.subcategory, is_alcohol: cat.is_alcohol, is_non_food: cat.is_non_food,
    source_url: null, data_source: "marktguru", scraped_at: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  const only = new URL(req.url).searchParams.get("store");
  const results: any[] = [];
  for (const s of STORES) {
    if (only && s.slug !== only) continue;
    try {
      const { data: st, error } = await supabase.from("stores").select("id").eq("slug", s.slug).single();
      if (error || !st) throw new Error(`store lookup: ${error?.message ?? "missing"}`);
      const seen = new Map<string, any>();
      for (const o of await offers(s.mg)) if (o.price != null && o.id) seen.set(String(o.id), map(o, st.id));
      const deals = [...seen.values()];
      if (deals.length < 30) { results.push({ store: s.slug, skipped: "too few deals, kept old data", n: deals.length }); continue; }
      const del = await supabase.from("deals").delete().eq("store_id", st.id);
      if (del.error) throw new Error(del.error.message);
      for (let i = 0; i < deals.length; i += 200) {
        const { error: e } = await supabase.from("deals").insert(deals.slice(i, i + 200));
        if (e) throw new Error(e.message);
      }
      results.push({ store: s.slug, inserted: deals.length, sonstiges: deals.filter((d) => d.category === "Sonstiges").length });
    } catch (e) { results.push({ store: s.slug, error: String(e) }); }
  }
  return new Response(JSON.stringify({ ok: true, testSource: "marktguru", results }), { headers: { "content-type": "application/json" } });
});
