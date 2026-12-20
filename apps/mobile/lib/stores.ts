// Store display config: name as text + brand-like color, no logos (docs/datenquellen.md, rule 5).
import type { StoreSlug } from './store';

export const STORES: { slug: StoreSlug; name: string; color: string; text: string }[] = [
  { slug: 'aldi', name: 'ALDI Nord', color: '#00559F', text: '#FFFFFF' },
  { slug: 'kaufland', name: 'Kaufland', color: '#E10915', text: '#FFFFFF' },
  { slug: 'lidl', name: 'Lidl', color: '#0050AA', text: '#FFF000' },
  { slug: 'netto', name: 'Netto', color: '#FFD400', text: '#1F2937' },
  { slug: 'penny', name: 'Penny', color: '#CD1414', text: '#FFFFFF' },
];

export const storeBySlug = (slug: string | null | undefined) => STORES.find((s) => s.slug === slug);

export const CATEGORY_ICONS: Record<string, string> = {
  'Obst & Gemüse': '🥦',
  'Fleisch & Fisch': '🥩',
  'Milch & Käse': '🧀',
  'Brot & Backwaren': '🍞',
  'Süßes & Snacks': '🍫',
  'Tiefkühl': '❄️',
  'Getränke': '🥤',
  'Haushalt & Pflege': '🧴',
  'Non-Food': '📦',
  'Sonstiges': '🛒',
};
export const CATEGORY_ORDER = Object.keys(CATEGORY_ICONS);

// Light theme tokens for the redesigned screens
export const T = {
  bg: '#F4F5F7',
  card: '#FFFFFF',
  border: '#E5E7EB',
  text: '#111827',
  sub: '#6B7280',
  muted: '#9CA3AF',
  accent: '#16A34A',      // SparGator green
  accentSoft: '#DCFCE7',
  red: '#DC2626',
  next: '#7C3AED',
};
