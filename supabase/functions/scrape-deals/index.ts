// Disabled 2026-12-18: Marktguru (non-public API) is out of scope for legal reasons ("rote Zone").
// Offers come only from public retailer pages (scrape-kaufland, scrape-aldi, ...). See docs/datenquellen.md.
Deno.serve(() => new Response(JSON.stringify({ ok: false, disabled: "marktguru removed" }), { status: 410, headers: { "content-type": "application/json" } }));
