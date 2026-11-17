// Supabase Edge Function: scrape-aldi (ALDI NORD, direct from aldi-nord.de)
// aldi-nord.de is a Next.js site. Each offers page embeds the offer data as JSON:
//   <script id="__NEXT_DATA__"> props.pageProps.apiData = '[["OFFER_GET",{req:{week},res:{algoliaDataMap:{...}}}]]'
// One entry per product with brand, name, sales unit, price, strike price, base price, dates, images.
// ?dry=1 -> parse only, return stats + samples, no DB writes.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36";
const BASE = "https://www.aldi-nord.de";
// Current week page; next-week page is discovered from links / tried from candidates.
const CURRENT = `${BASE}/angebote.html`;
const NEXT_CANDIDATES = [
  `${BASE}/angebote/naechste-woche.html`,
  `${BASE}/angebote/angebote-naechste-woche.html`,
  `${BASE}/angebote/vorschau.html`,
];

const KEYWORDS: [RegExp, string][] = [
  [/bier|(?<!sch)wein|sekt|wodka|whisk|\bgin\b|\brum\b|likör|prosecco|spirituos|beerenauslese|riesling|merlot/i, "Getränke"],
  [/wasser|saft|cola|limo|kaffee|espresso|\btee\b|energy|drink|schorle/i, "Getränke"],
  [/tiefkühl|\btk\b|tk-|pizza|pommes|\beis\b|eiscreme/i, "Tiefkühl"],
  [/hähnchen|pute|rind|schwein|hack|steak|schnitzel|wurst|schinken|salami|fleisch|lachs|fisch|garnele|filet|gulasch|leberkäse/i, "Fleisch & Fisch"],
  [/milch|käse|joghurt|quark|butter|sahne|skyr|mozzarella|gouda|eier\b|frischkäse|pudding|buko/i, "Milch & Käse"],
  [/apfel|äpfel|banane|tomate|gurke|paprika|kartoffel|zwiebel|salat|möhre|karotte|beere|traube|orange|mandarine|clementine|zitrone|birne|brokkoli|broccoli|kohl|pilz|champignon|avocado|obst|gemüse/i, "Obst & Gemüse"],
  [/brot|brötchen|toast|baguette|croissant|kuchen|nudel|pasta|spaghetti|\breis\b|mehl|müsli|cornflakes|haferflocken|blätterteig/i, "Brot & Backwaren"],
  [/schoko|keks|chips|gummi|bonbon|praline|riegel|snack|nüsse|erdnuss|lebkuchen|stollen|marzipan|waffel/i, "Süßes & Snacks"],
  [/wasch|spül|reiniger|toilettenpapier|küchenrolle|taschentuch|shampoo|dusch|deo|zahn|creme|windel|rasier|pflege/i, "Haushalt & Pflege"],
  [/boots|schuh|jacke|hose|shirt|pullover|socken|lampe|leuchte|werkzeug|akku|bohr|decke|kissen|bettwäsche|papier|geschenk|deko|spielzeug|kerze|topf|pfanne|messer|kabel|batterie/i, "Non-Food"],
];
function categorize(text: string): string {
  for (const [re, cat] of KEYWORDS) if (re.test(text)) return cat;
  return "Sonstiges";
}

async function fetchPage(url: string): Promise<{ week: string | null; items: Record<string, any> } | null> {
  const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "de-DE" }, redirect: "follow" });
  if (!res.ok) return null;
  const html = await res.text();
  const i = html.indexOf('id="__NEXT_DATA__"');
  if (i < 0) return null;
  const start = html.indexOf(">", i) + 1;
  const end = html.indexOf("</script>", start);
  const next = JSON.parse(html.slice(start, end));
  let api = next?.props?.pageProps?.apiData;
  if (typeof api === "string") api = JSON.parse(api);
  const entry = (api || []).find((e: any) => e?.[0] === "OFFER_GET");
  if (!entry) return null;
  return { week: entry[1]?.req?.week ?? null, items: entry[1]?.res?.algoliaDataMap ?? {} };
}

const euro = (n: number) => n.toFixed(2).replace(".", ",");

function mapItem(it: any, storeId: string): any[] {
  const promos: any[] = it.promotionPrices?.length ? it.promotionPrices : [it.currentPrice];
  const brand = it.brandName ? String(it.brandName) : null;
  const title = [brand, it.name].filter(Boolean).join(" ");
  const img = (it.assets || []).find((a: any) => a.type === "primary")?.url ?? it.assets?.[0]?.url ?? null;
  const text = `${title} ${it.shortDescription || ""}`;
  const out: any[] = [];
  for (const p of promos) {
    if (!p || p.priceValue == null) continue;
    const from = p.validFromLocalDate ?? (p.validFrom ? new Date(p.validFrom * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }) : null);
    const to = p.validUntilLocalDate ?? (p.validUntil ? new Date(p.validUntil * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }) : null);
    if (!from || !to) continue;
    const price = Number(p.priceValue);
    let old = p.strikePrice?.strikePriceValue ?? it.currentPrice?.strikePrice?.strikePriceValue ?? null;
    if (old != null && (old <= price || old > price * 5)) old = null;
    const bp = (p.basePrice || it.currentPrice?.basePrice || [])[0];
    out.push({
      store_id: storeId,
      title: title.substring(0, 255),
      brand: brand ? brand.substring(0, 100) : null,
      subtitle: it.salesUnit ?? null,
      price,
      original_price: old,
      price_per_unit_label: bp?.basePriceValue != null ? `${euro(bp.basePriceValue)} € / ${bp.basePriceScale}` : null,
      discount_pct: old ? Math.round(((old - price) / old) * 100) : 0,
      image_url: img,
      valid_from: from,
      valid_to: to,
      category: categorize(text),
      is_non_food: categorize(text) === "Non-Food",
      is_alcohol: /bier|(?<!sch)wein|sekt|wodka|whisk|\bgin\b|\brum\b|likör|prosecco|spirituos|beerenauslese/i.test(text),
      is_app_exclusive: false,
      scraped_at: new Date().toISOString(),
    });
  }
  return out;
}

Deno.serve(async (req) => {
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const { data: store, error } = await supabase.from("stores").select("id").eq("slug", "aldi").single();
  if (error || !store) return new Response(JSON.stringify({ error: "aldi not in stores" }), { status: 500 });

  const pages: any[] = [];
  const all = new Map<string, any>();
  const cur = await fetchPage(CURRENT);
  pages.push({ url: CURRENT, week: cur?.week, items: cur ? Object.keys(cur.items).length : 0 });
  const sources = cur ? [cur] : [];
  for (const url of NEXT_CANDIDATES) {
    const p = await fetchPage(url).catch(() => null);
    pages.push({ url, week: p?.week ?? null, items: p ? Object.keys(p.items).length : 0 });
    if (p && p.week === "next") { sources.push(p); break; }
  }
  for (const src of sources) {
    for (const [id, it] of Object.entries(src.items)) {
      for (const d of mapItem(it, store.id)) all.set(`${id}|${d.valid_from}|${d.price}`, d);
    }
  }
  const deals = [...all.values()];
  const summary = { ok: true, store: "aldi-nord", unique: deals.length, pages,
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
