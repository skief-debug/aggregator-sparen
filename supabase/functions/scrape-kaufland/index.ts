// Supabase Edge Function: scrape-kaufland
// Reads offers directly from filiale.kaufland.de (server-rendered tiles), this week + next week.
// Marktguru stopped carrying Kaufland leaflets (last one: KW44), so this is the primary Kaufland source.
// ?dry=1 -> parse only, return stats + samples, no DB writes.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { categorize } from "../_shared/categorize.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36";
const PAGES = [
  "https://filiale.kaufland.de/angebote/aktuelle-woche.html",
  "https://filiale.kaufland.de/angebote/naechste-woche.html",
];


const decode = (s: string) =>
  s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
   .replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const cls = (html: string, c: string) => {
  const m = html.match(new RegExp(`class="[^"]*\\b${c}\\b[^"]*"[^>]*>([\\s\\S]*?)</div>`));
  return m ? decode(m[1]) : null;
};
const num = (s: string | null) => {
  if (!s) return null;
  const m = s.replace(",", ".").match(/\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
};

// "09.11." -> "2026-11-09", choosing the year closest to today.
function toIso(dm: string, today: Date): string {
  const [d, m] = dm.split(".").map(Number);
  let y = today.getFullYear();
  const month = today.getMonth() + 1;
  if (m < month - 6) y++;
  else if (m > month + 6) y--;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parsePage(html: string, storeId: string, today: Date, pageUrl: string) {
  // Validity markers in document order; each tile takes the last one before it.
  const markers = [...html.matchAll(/G(?:ü|&uuml;)ltig (?:vom (\d{1,2}\.\d{1,2}\.) bis (\d{1,2}\.\d{1,2}\.)|am (\d{1,2}\.\d{1,2}\.))/gi)]
    .map((m) => ({ pos: m.index!, from: m[1] ?? m[3], to: m[2] ?? m[3] }));
  const deals: any[] = [];
  const re = /<a class="k-product-tile"/g;
  const starts = [...html.matchAll(re)].map((m) => m.index!);
  for (let i = 0; i < starts.length; i++) {
    const tile = html.slice(starts[i], starts[i + 1] ?? starts[i] + 8000).split("</a>")[0];
    const mk = [...markers].reverse().find((m) => m.pos < starts[i]);
    if (!mk) continue;
    const brand = cls(tile, "k-product-tile__title");
    const sub = cls(tile, "k-product-tile__subtitle");
    const normal = tile.split("k-product-tile__pricetags-loyalty")[0];
    const loyalty = tile.includes("k-product-tile__pricetags-loyalty") ? tile.split("k-product-tile__pricetags-loyalty")[1] : "";
    const price = num(cls(normal, "k-price-tag__price"));
    if (price == null || !(brand || sub)) continue;
    let oldPrice = num(cls(normal, "k-price-tag__old-price"));
    if (oldPrice != null && (oldPrice <= price || oldPrice > price * 5)) oldPrice = null;
    // Kaufland: crossed-out price = retailer's reference (§11 PAngV lowest 30 days) unless labelled UVP
    const refType = oldPrice == null ? null : /UVP/i.test(normal) ? "uvp" : "lowest_30d";
    const cardCond = cls(loyalty, "k-price-tag__with-card")?.replace(/\*+/g, "").trim() || null;
    const cardPrice = num(cls(loyalty, "k-price-tag__price"));
    const img = tile.match(/<img[^>]+src="([^"]+)"/)?.[1] ?? null;
    const title = [brand, sub].filter(Boolean).join(" ");
    const unit = cls(tile, "k-product-tile__unit-price");
    const base = cls(tile, "k-product-tile__base-price");
    deals.push({
      store_id: storeId,
      title: title.substring(0, 255),
      brand: brand ? brand.substring(0, 100) : null,
      subtitle: unit,
      price,
      original_price: oldPrice,
      app_price: cardPrice,
      is_app_exclusive: false,
      price_per_unit_label: base,
      discount_pct: oldPrice ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0,
      image_url: img,
      valid_from: toIso(mk.from, today),
      valid_to: toIso(mk.to, today),
      ...(({ category, subcategory, is_alcohol, is_non_food }) => ({ category, subcategory, is_alcohol, is_non_food }))(categorize(title, unit)),
      reference_price_type: refType,
      app_price_condition: cardPrice != null ? cardCond : null,
      source_url: pageUrl,
      scraped_at: new Date().toISOString(),
    });
  }
  return { tiles: starts.length, markers: markers.length, deals };
}

Deno.serve(async (req) => {
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const { data: store, error } = await supabase.from("stores").select("id").eq("slug", "kaufland").single();
  if (error || !store) return new Response(JSON.stringify({ error: "kaufland not in stores" }), { status: 500 });
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Berlin" }));
  const stats: any[] = [];
  const all = new Map<string, any>();
  for (const url of PAGES) {
    const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "de-DE" } });
    if (!res.ok) { stats.push({ url, status: res.status }); continue; }
    const p = parsePage(await res.text(), store.id, today, url);
    stats.push({ url, tiles: p.tiles, markers: p.markers, parsed: p.deals.length });
    for (const d of p.deals) all.set(`${d.title}|${d.price}|${d.valid_from}|${d.valid_to}`, d);
  }
  const deals = [...all.values()];
  const summary = { ok: true, store: "kaufland", unique: deals.length, stats,
    byWeek: deals.reduce((a: any, d) => ((a[d.valid_from] = (a[d.valid_from] || 0) + 1), a), {}),
    sonstiges: deals.filter((d) => d.category === "Sonstiges").length };
  if (dry) return new Response(JSON.stringify({ ...summary, sample: deals.slice(0, 4) }), { headers: { "content-type": "application/json" } });
  if (deals.length < 50) return new Response(JSON.stringify({ ...summary, skipped: "too few deals, kept old data" }), { headers: { "content-type": "application/json" } });
  const del = await supabase.from("deals").delete().eq("store_id", store.id);
  if (del.error) return new Response(JSON.stringify({ error: del.error.message }), { status: 500 });
  for (let i = 0; i < deals.length; i += 200) {
    const { error: e } = await supabase.from("deals").insert(deals.slice(i, i + 200));
    if (e) return new Response(JSON.stringify({ error: e.message, insertedBefore: i }), { status: 500 });
  }
  return new Response(JSON.stringify({ ...summary, inserted: deals.length }), { headers: { "content-type": "application/json" } });
});
