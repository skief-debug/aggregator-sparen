// Price display rules (legal, see docs/datenquellen.md):
// - Strike price + discount only when the retailer marks it as its 30-day reference (reference_price_type = 'lowest_30d').
//   UVP or unknown -> show the current price only.
// - Base price (Grundpreis) always directly next to the price.
// - Card/app price only together with its condition.
import type { Deal } from './supabase';

export const euro = (n: number | null | undefined) =>
  n == null ? '' : `${n.toFixed(2).replace('.', ',')} €`;

export function hasReferencePrice(d: Pick<Deal, 'price' | 'original_price' | 'reference_price_type'>): boolean {
  return d.reference_price_type === 'lowest_30d' && !!d.original_price && d.original_price > d.price;
}

export function discountPct(d: Pick<Deal, 'price' | 'original_price' | 'reference_price_type'>): number {
  return hasReferencePrice(d) ? Math.round(((d.original_price! - d.price) / d.original_price!) * 100) : 0;
}

// "(1 kg = 4.03 - 5.78)" / "4,03 € / kg" -> "4,03 €/kg" style, short enough to sit next to the price
export function basePrice(d: Pick<Deal, 'price_per_unit_label'>): string | null {
  const raw = (d.price_per_unit_label || '').trim();
  if (!raw) return null;
  const m = raw.match(/\(?\s*1?\s*([\d.,]*\s*[a-zA-Zä]+)\s*=\s*([\d.,]+(?:\s*-\s*[\d.,]+)?)\s*\)?/);
  if (m) return `${m[2].replace(/\./g, ',')} €/${m[1].replace(/^1\s*/, '').trim()}`;
  return raw.replace(/\s*€\s*\/\s*/, ' €/').replace(/\/\s*1\s+/, '/').replace(/\*+/g, '').trim();
}

export function priceWithBase(d: Pick<Deal, 'price' | 'price_per_unit_label'>): string {
  const b = basePrice(d);
  return b ? `${euro(d.price)} (${b})` : euro(d.price);
}

export function cardPrice(d: Pick<Deal, 'app_price' | 'app_price_condition'>): string | null {
  return d.app_price != null && d.app_price_condition ? `${d.app_price_condition}: ${euro(d.app_price)}` : null;
}

export function standLabel(scrapedAt: string | null | undefined): string {
  if (!scrapedAt) return '';
  const t = new Date(scrapedAt);
  if (isNaN(t.getTime())) return '';
  return `Stand ${t.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}, ${t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
}
