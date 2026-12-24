import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Deal, supabase } from './supabase';
export type { Deal }; // re-export so consumers only import from store

// ─── Types ────────────────────────────────────────────────────────────────
export type StoreSlug = 'lidl' | 'aldi' | 'penny' | 'kaufland' | 'netto';
export const ALL_STORES: StoreSlug[] = ['lidl', 'aldi', 'penny', 'kaufland', 'netto'];

export type Week = 'this' | 'next' | 'both';

// A subcategory is addressed as "Kategorie|Unterkategorie" so equal names in two categories never collide.
export const subKey = (category: string | null, sub: string | null) => `${category ?? ''}|${sub ?? ''}`;

export type FilterState = {
  activeStores: StoreSlug[];   // stores currently shown (checkmark in the dropdown)
  week: Week;
  categories: string[];        // main categories, multi-select ([] = all)
  subcategories: string[];     // subKey(...) values, multi-select ([] = all within categories)
  searchQuery: string;
  hideNonFood: boolean;
};

// "Meine Suchen": a named, saved set of positive filters, re-evaluated against each week's deals.
export type SavedSearch = {
  id: string;
  name: string;
  stores: StoreSlug[];      // [] = use the stores currently selected in Entdecken
  categories: string[];
  subcategories: string[];
  terms: string[];          // free words, e.g. "Rinderhack", "Paprika" (any match counts)
  createdAt: string;
};

export type ShoppingListEntry = {
  id: string;
  deal: Deal;
  quantity: number;
  checked: boolean;
  addedAt: string;
};

export const DEFAULT_FILTERS: FilterState = {
  activeStores: [...ALL_STORES],
  week: 'this',
  categories: [],
  subcategories: [],
  searchQuery: '',
  hideNonFood: true,
};

// Free tier limits (simulated until RevenueCat is wired in, see docs/roadmap.md)
export const FREE_LIMITS = { listItems: 20, savedSearches: 3 };

// ─── Data loading ─────────────────────────────────────────────────────────
// ~2-3k offers for this + next week: small enough to load once and filter on the device.
// That makes multi-select, saved searches and counts instant and identical everywhere.
const DEAL_COLUMNS = [
  'id', 'store_id', 'title', 'brand', 'subtitle', 'price', 'original_price', 'app_price',
  'discount_pct', 'image_url', 'valid_from', 'valid_to', 'timing_tag',
  'category', 'subcategory', 'tags', 'price_per_unit_label', 'is_app_exclusive', 'is_non_food',
  'is_alcohol', 'scraped_at', 'source_url', 'reference_price_type', 'app_price_condition', 'data_source',
  'category_order', 'store_name', 'store_slug', 'store_color', 'store_text_color',
].join(', ');
const PAGE = 1000; // Supabase returns at most 1000 rows per request

function mapRow(row: any): Deal {
  return {
    ...row,
    store: {
      id: row.store_id,
      name: row.store_name,
      slug: row.store_slug,
      logo_url: null,
      primary_color: row.store_color,
      text_color: row.store_text_color,
    },
  };
}

async function loadAllDeals(): Promise<Deal[]> {
  const out: any[] = [];
  for (let from = 0; from < 20000; from += PAGE) {
    const { data, error } = await supabase
      .from('deals_with_store')
      .select(DEAL_COLUMNS)
      .in('timing_tag', ['current_week', 'next_week'])
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < PAGE) break;
  }
  return out.map(mapRow);
}

// ─── Filtering (pure, used by Entdecken, Meine Suchen and counts) ─────────
const norm = (s: string | null | undefined) => (s || '').toLowerCase();

function matchesTerms(d: Deal, terms: string[]) {
  if (terms.length === 0) return true;
  const hay = `${norm(d.title)} ${norm(d.brand)} ${norm(d.category)} ${norm(d.subcategory)} ${(d.tags || []).join(' ').toLowerCase()}`;
  return terms.some((t) => hay.includes(t));
}

export const splitTerms = (q: string) =>
  q.toLowerCase().split(/[,;]+|\s+/).map((t) => t.trim()).filter((t) => t.length >= 2);

function inWeek(d: Deal, week: Week) {
  if (week === 'both') return true;
  return week === 'this' ? d.timing_tag === 'current_week' : d.timing_tag === 'next_week';
}

// Positive filter: categories / subcategories / terms are OR-ed together ("show me any of these"),
// stores and week always restrict. A subcategory pick narrows its own category only.
function matchesSelection(d: Deal, categories: string[], subcategories: string[], terms: string[]) {
  if (categories.length === 0 && subcategories.length === 0 && terms.length === 0) return true;
  const ownSubs = subcategories.filter((k) => k.startsWith(`${d.category}|`));
  if (ownSubs.length > 0 && ownSubs.includes(subKey(d.category, d.subcategory ?? null))) return true;
  if (ownSubs.length === 0 && d.category && categories.includes(d.category)) return true;
  return terms.length > 0 && matchesTerms(d, terms);
}

export function applyFilters(deals: Deal[], f: FilterState): Deal[] {
  const terms = splitTerms(f.searchQuery);
  return deals.filter((d) => {
    const slug = (d.store?.slug || (d as any).store_slug) as StoreSlug;
    if (!f.activeStores.includes(slug)) return false;
    if (!inWeek(d, f.week)) return false;
    if (f.hideNonFood && d.is_non_food && !f.categories.includes('Non-Food')) return false;
    if (!matchesSelection(d, f.categories, f.subcategories, [])) return false;
    return matchesTerms(d, terms);
  });
}

export function applySavedSearch(deals: Deal[], s: SavedSearch, fallbackStores: StoreSlug[], week: Week): Deal[] {
  const stores = s.stores.length ? s.stores : fallbackStores;
  const terms = s.terms.map((t) => t.toLowerCase().trim()).filter(Boolean);
  return deals.filter((d) => {
    const slug = (d.store?.slug || (d as any).store_slug) as StoreSlug;
    if (!stores.includes(slug)) return false;
    if (!inWeek(d, week)) return false;
    return matchesSelection(d, s.categories, s.subcategories, terms);
  });
}

// Sort: category order, then real discount, then price
export function sortDeals(deals: Deal[]): Deal[] {
  return [...deals].sort((a: any, b: any) =>
    (a.category_order ?? 99999) - (b.category_order ?? 99999) ||
    (b.discount_pct ?? 0) - (a.discount_pct ?? 0) ||
    (a.price ?? 0) - (b.price ?? 0));
}

// ─── Store ────────────────────────────────────────────────────────────────
type SparGatorStore = {
  deals: Deal[];
  isLoadingDeals: boolean;
  loadError: string | null;
  lastLoadedAt: string | null;
  fetchDeals: () => Promise<void>;

  filters: FilterState;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  toggleCategory: (c: string) => void;
  toggleSubcategory: (key: string) => void;
  resetFilters: () => void;

  savedSearches: SavedSearch[];
  upsertSavedSearch: (s: SavedSearch) => void;
  deleteSavedSearch: (id: string) => void;
  openSavedSearch: (s: SavedSearch) => void;

  shoppingList: ShoppingListEntry[];
  addToList: (deal: Deal) => boolean; // false = free limit reached
  removeFromList: (id: string) => void;
  toggleChecked: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearList: () => void;
  pruneExpired: () => void;

  favoriteStores: string[];
  toggleFavoriteStore: (slug: string) => void;

  columns: 2 | 3;
  setColumns: (c: 2 | 3) => void;

  // Einkaufsliste: Markt-Filter (leer = alle Märkte)
  listStores: string[];
  setListStores: (slugs: string[]) => void;

  proSimulated: boolean; // test switch only, no billing
  setProSimulated: (v: boolean) => void;

  userZipCode: string;
  setUserZipCode: (zip: string) => void;
};

const todayBerlin = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

export const useSparGatorStore = create<SparGatorStore>()(
  persist(
    (set, get) => ({
      deals: [],
      isLoadingDeals: false,
      loadError: null,
      lastLoadedAt: null,

      fetchDeals: async () => {
        if (get().isLoadingDeals) return;
        set({ isLoadingDeals: true, loadError: null });
        try {
          const deals = await loadAllDeals();
          set({ deals, lastLoadedAt: new Date().toISOString() });
          get().pruneExpired();
        } catch (e: any) {
          console.error('fetchDeals failed', e);
          set({ loadError: 'Angebote konnten nicht geladen werden. Bitte Internetverbindung prüfen.' });
        } finally {
          set({ isLoadingDeals: false });
        }
      },

      filters: DEFAULT_FILTERS,
      setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
      toggleCategory: (c) =>
        set((s) => {
          const on = s.filters.categories.includes(c);
          return {
            filters: {
              ...s.filters,
              categories: on ? s.filters.categories.filter((x) => x !== c) : [...s.filters.categories, c],
              // removing a category also removes its subcategory picks
              subcategories: on ? s.filters.subcategories.filter((k) => !k.startsWith(`${c}|`)) : s.filters.subcategories,
            },
          };
        }),
      toggleSubcategory: (key) =>
        set((s) => {
          const subs = s.filters.subcategories;
          return { filters: { ...s.filters, subcategories: subs.includes(key) ? subs.filter((k) => k !== key) : [...subs, key] } };
        }),
      resetFilters: () => set((s) => ({ filters: { ...DEFAULT_FILTERS, activeStores: s.filters.activeStores, week: s.filters.week } })),

      savedSearches: [],
      upsertSavedSearch: (search) =>
        set((s) => ({
          savedSearches: s.savedSearches.some((x) => x.id === search.id)
            ? s.savedSearches.map((x) => (x.id === search.id ? search : x))
            : [...s.savedSearches, search],
        })),
      deleteSavedSearch: (id) => set((s) => ({ savedSearches: s.savedSearches.filter((x) => x.id !== id) })),
      openSavedSearch: (search) =>
        set((s) => ({
          filters: {
            ...s.filters,
            activeStores: search.stores.length ? search.stores : s.filters.activeStores,
            categories: search.categories,
            subcategories: search.subcategories,
            searchQuery: search.terms.join(', '),
          },
        })),

      shoppingList: [],
      addToList: (deal) => {
        const { shoppingList, proSimulated } = get();
        const existing = shoppingList.find((e) => e.deal.id === deal.id);
        if (existing) {
          set({ shoppingList: shoppingList.map((e) => (e.deal.id === deal.id ? { ...e, quantity: e.quantity + 1 } : e)) });
          return true;
        }
        if (!proSimulated && shoppingList.length >= FREE_LIMITS.listItems) return false;
        set({
          shoppingList: [
            ...shoppingList,
            { id: `${deal.id}_${Date.now()}`, deal, quantity: 1, checked: false, addedAt: new Date().toISOString() },
          ],
        });
        return true;
      },
      removeFromList: (id) => set((s) => ({ shoppingList: s.shoppingList.filter((e) => e.id !== id) })),
      toggleChecked: (id) =>
        set((s) => ({ shoppingList: s.shoppingList.map((e) => (e.id === id ? { ...e, checked: !e.checked } : e)) })),
      updateQuantity: (id, quantity) =>
        set((s) => ({ shoppingList: s.shoppingList.map((e) => (e.id === id ? { ...e, quantity } : e)) })),
      clearList: () => set({ shoppingList: [] }),
      // Expired offers disappear from the list (decided in docs/ux-plan.md)
      pruneExpired: () => {
        const today = todayBerlin();
        set((s) => ({ shoppingList: s.shoppingList.filter((e) => !e.deal.valid_to || e.deal.valid_to >= today) }));
      },

      favoriteStores: [],
      toggleFavoriteStore: (slug) =>
        set((s) => ({
          favoriteStores: s.favoriteStores.includes(slug)
            ? s.favoriteStores.filter((x) => x !== slug)
            : [...s.favoriteStores, slug],
        })),

      columns: 3,
      setColumns: (c) => set({ columns: c }),

      listStores: [],
      setListStores: (slugs) => set({ listStores: slugs }),

      proSimulated: false,
      setProSimulated: (v) => set({ proSimulated: v }),

      userZipCode: '59329',
      setUserZipCode: (zip) => set({ userZipCode: zip }),
    }),
    {
      name: 'spargator-store',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // deals are always reloaded; everything else (filters, list, searches, settings) survives app restarts
      partialize: (s) => ({
        filters: s.filters,
        savedSearches: s.savedSearches,
        shoppingList: s.shoppingList,
        favoriteStores: s.favoriteStores,
        columns: s.columns,
        listStores: s.listStores,
        proSimulated: s.proSimulated,
        userZipCode: s.userZipCode,
      }),
      // v1 stored a different filter shape -> start with clean filters, keep the list and favorites
      migrate: (old: any, version) => {
        if (version < 2) {
          return {
            filters: DEFAULT_FILTERS,
            savedSearches: [],
            shoppingList: old?.shoppingList ?? [],
            favoriteStores: (old?.favoriteStores ?? []).map((x: string) => x.toLowerCase()),
            columns: 3,
            proSimulated: false,
            userZipCode: old?.userZipCode ?? '59329',
          } as any;
        }
        return old as any;
      },
    }
  )
);
