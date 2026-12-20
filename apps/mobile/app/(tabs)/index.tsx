// Entdecken: Läden-Dropdown (Haken = sichtbar, Herz = Favorit), Woche, Kategorien + Unterkategorien
// mit Mehrfachauswahl, Suche, Kacheln (2/3 Spalten aus dem Menü), "Als Meine Suche speichern".
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, ActivityIndicator, Modal, Pressable,
  TextInput, AppState, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  useSparGatorStore, applyFilters, sortDeals, subKey, ALL_STORES, Week, StoreSlug, Deal, DEFAULT_FILTERS,
} from '@/lib/store';
import { STORES, storeBySlug, CATEGORY_ICONS, CATEGORY_ORDER, T } from '@/lib/stores';
import { DealCard } from '@/components/DealCard';
import { useListToggle } from '@/lib/useListToggle';

const WEEKS: { value: Week; label: string }[] = [
  { value: 'this', label: 'Diese Woche' },
  { value: 'next', label: 'Nächste Woche' },
  { value: 'both', label: 'Beide' },
];
const GAP = 8;
const PAD = 12;

type Row = { type: 'header'; id: string; title: string; count: number } | { type: 'row'; id: string; items: Deal[] };

export default function DiscoverScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const {
    deals, isLoadingDeals, loadError, fetchDeals, filters, setFilter, toggleCategory, toggleSubcategory,
    resetFilters, favoriteStores, toggleFavoriteStore, columns,
  } = useSparGatorStore();
  const { savedIds, toggle } = useListToggle();
  const [storesOpen, setStoresOpen] = useState(false);
  const [query, setQuery] = useState(filters.searchQuery);

  useEffect(() => {
    fetchDeals();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') fetchDeals(); });
    return () => sub.remove();
  }, []);

  // keep the input in sync when a saved search is opened from another tab
  useEffect(() => { setQuery(filters.searchQuery); }, [filters.searchQuery]);
  useEffect(() => {
    const t = setTimeout(() => { if (query !== filters.searchQuery) setFilter('searchQuery', query); }, 250);
    return () => clearTimeout(t);
  }, [query]);

  // Base set for chips/counts: store + week only, so the chips show what exists
  const base = useMemo(
    () => applyFilters(deals, { ...DEFAULT_FILTERS, activeStores: filters.activeStores, week: filters.week, hideNonFood: false }),
    [deals, filters.activeStores, filters.week],
  );
  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    base.forEach((d) => { if (!(filters.hideNonFood && d.is_non_food && d.category !== 'Non-Food')) m.set(d.category || 'Sonstiges', (m.get(d.category || 'Sonstiges') || 0) + 1); });
    return m;
  }, [base, filters.hideNonFood]);
  const subChips = useMemo(() => {
    const m = new Map<string, { key: string; label: string; n: number }>();
    base.forEach((d) => {
      if (!d.subcategory || !filters.categories.includes(d.category || '')) return;
      const key = subKey(d.category, d.subcategory);
      const e = m.get(key) || { key, label: d.subcategory, n: 0 };
      e.n++; m.set(key, e);
    });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [base, filters.categories]);

  const visible = useMemo(() => sortDeals(applyFilters(deals, filters)), [deals, filters]);

  const cardW = Math.floor((width - PAD * 2 - GAP * (columns - 1)) / columns);
  const rows = useMemo(() => {
    const out: Row[] = [];
    let cat: string | null = null;
    let row: Deal[] = [];
    const counts = new Map<string, number>();
    visible.forEach((d) => counts.set(d.category || 'Sonstiges', (counts.get(d.category || 'Sonstiges') || 0) + 1));
    const flush = () => { if (row.length) { out.push({ type: 'row', id: `r-${row[0].id}`, items: row }); row = []; } };
    visible.forEach((d) => {
      const c = d.category || 'Sonstiges';
      if (c !== cat) { flush(); cat = c; out.push({ type: 'header', id: `h-${c}`, title: c, count: counts.get(c) || 0 }); }
      row.push(d);
      if (row.length === columns) flush();
    });
    flush();
    return out;
  }, [visible, columns]);

  // Stores without offers for next week yet -> placeholder hint
  const missingNext = useMemo(() => {
    if (filters.week === 'this') return [];
    const have = new Set(deals.filter((d) => d.timing_tag === 'next_week').map((d) => d.store?.slug));
    return filters.activeStores.filter((s) => !have.has(s));
  }, [deals, filters.week, filters.activeStores]);

  const storeCounts = useMemo(() => {
    const m = new Map<string, number>();
    deals.forEach((d) => {
      const ok = filters.week === 'both' || (filters.week === 'this' ? d.timing_tag === 'current_week' : d.timing_tag === 'next_week');
      if (ok) m.set(d.store?.slug || '', (m.get(d.store?.slug || '') || 0) + 1);
    });
    return m;
  }, [deals, filters.week]);

  const hasSelection = filters.categories.length > 0 || filters.subcategories.length > 0 || filters.searchQuery.trim().length > 0;

  const storeLabel = filters.activeStores.length === ALL_STORES.length
    ? 'Alle Läden'
    : filters.activeStores.length === 1
      ? storeBySlug(filters.activeStores[0])?.name
      : `${filters.activeStores.length} Läden`;

  const renderItem = useCallback(({ item }: { item: Row }) => {
    if (item.type === 'header') {
      return (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{CATEGORY_ICONS[item.title] || '🛒'} {item.title}</Text>
          <Text style={styles.sectionCount}>{item.count}</Text>
        </View>
      );
    }
    return (
      <View style={[styles.row, { gap: GAP }]}>
        {item.items.map((d) => (
          <DealCard key={d.id} deal={d} width={cardW} compact={columns === 3} isSaved={savedIds.has(d.id)} onToggleSave={toggle} />
        ))}
      </View>
    );
  }, [cardW, columns, savedIds, toggle]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header: search + stores + week */}
      <View style={styles.top}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={T.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Suchen, z. B. Brokkoli, Steak, Paprika …"
            placeholderTextColor={T.muted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={T.muted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.controls}>
          <TouchableOpacity style={styles.storeBtn} onPress={() => setStoresOpen(true)}>
            <Ionicons name="storefront-outline" size={16} color={T.text} />
            <Text style={styles.storeBtnText} numberOfLines={1}>{storeLabel}</Text>
            <Ionicons name="chevron-down" size={14} color={T.sub} />
          </TouchableOpacity>
          <View style={styles.segment}>
            {WEEKS.map((w) => (
              <TouchableOpacity
                key={w.value}
                style={[styles.segItem, filters.week === w.value && styles.segItemActive]}
                onPress={() => { Haptics.selectionAsync(); setFilter('week', w.value); }}
              >
                <Text style={[styles.segText, filters.week === w.value && styles.segTextActive]}>{w.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Categories (multi-select) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Alle" active={filters.categories.length === 0} onPress={() => { setFilter('categories', []); setFilter('subcategories', []); }} />
          {CATEGORY_ORDER.filter((c) => (catCounts.get(c) || 0) > 0 || c === 'Non-Food').map((c) => (
            <Chip
              key={c}
              label={`${CATEGORY_ICONS[c]} ${c}`}
              count={catCounts.get(c) || 0}
              active={filters.categories.includes(c)}
              onPress={() => { Haptics.selectionAsync(); toggleCategory(c); }}
            />
          ))}
        </ScrollView>
        {subChips.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {subChips.map((s) => (
              <Chip key={s.key} small label={s.label} count={s.n} active={filters.subcategories.includes(s.key)}
                onPress={() => { Haptics.selectionAsync(); toggleSubcategory(s.key); }} />
            ))}
          </ScrollView>
        )}

        {hasSelection && (
          <View style={styles.selectionBar}>
            <Text style={styles.resultCount}>{visible.length} Angebote</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={resetFilters} style={styles.linkBtn}>
                <Text style={styles.linkText}>Zurücksetzen</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/search-edit?from=current')} style={[styles.linkBtn, styles.saveBtn]}>
                <Ionicons name="bookmark-outline" size={13} color="#fff" />
                <Text style={[styles.linkText, { color: '#fff' }]}>Als Meine Suche</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {missingNext.length > 0 && (
        <View style={styles.hint}>
          <Ionicons name="time-outline" size={14} color={T.next} />
          <Text style={styles.hintText}>
            Nächste Woche noch nicht da: {missingNext.map((s) => storeBySlug(s)?.name).join(', ')} – erscheint, sobald der Prospekt online ist.
          </Text>
        </View>
      )}

      {isLoadingDeals && deals.length === 0 ? (
        <View style={styles.center}><ActivityIndicator size="large" color={T.accent} /><Text style={styles.muted}>Angebote werden geladen …</Text></View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 40 }}
          onRefresh={fetchDeals}
          refreshing={isLoadingDeals}
          initialNumToRender={8}
          windowSize={9}
          removeClippedSubviews
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ fontSize: 36 }}>🔍</Text>
              <Text style={styles.muted}>{loadError || 'Keine Angebote für diese Auswahl.'}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={loadError ? fetchDeals : resetFilters}>
                <Text style={styles.primaryBtnText}>{loadError ? 'Erneut laden' : 'Filter zurücksetzen'}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <StorePicker
        open={storesOpen}
        onClose={() => setStoresOpen(false)}
        active={filters.activeStores}
        favorites={favoriteStores}
        onChange={(next) => setFilter('activeStores', next)}
        onToggleFavorite={toggleFavoriteStore}
        counts={storeCounts}
      />
    </SafeAreaView>
  );
}

function Chip({ label, active, onPress, count, small }: { label: string; active: boolean; onPress: () => void; count?: number; small?: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, small && styles.chipSmall, active && styles.chipActive]} activeOpacity={0.8}>
      <Text style={[styles.chipText, small && { fontSize: 12 }, active && styles.chipTextActive]}>
        {label}{count != null ? <Text style={[styles.chipCount, active && { color: '#D1FAE5' }]}>{`  ${count}`}</Text> : null}
      </Text>
    </TouchableOpacity>
  );
}

function StorePicker({
  open, onClose, active, favorites, onChange, onToggleFavorite, counts,
}: {
  open: boolean; onClose: () => void; active: StoreSlug[]; favorites: string[];
  onChange: (s: StoreSlug[]) => void; onToggleFavorite: (s: string) => void; counts: Map<string, number>;
}) {
  const ordered = [...STORES].sort((a, b) => Number(favorites.includes(b.slug)) - Number(favorites.includes(a.slug)));
  const toggle = (s: StoreSlug) => {
    Haptics.selectionAsync();
    const next = active.includes(s) ? active.filter((x) => x !== s) : [...active, s];
    onChange(next.length ? next : [s]); // never empty
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Läden</Text>
        <Text style={styles.sheetSub}>Haken = wird angezeigt · Herz = Favorit (steht oben, auch bei Prospekte)</Text>
        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickBtn} onPress={() => onChange([...ALL_STORES])}><Text style={styles.quickText}>Alle</Text></TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickBtn, favorites.length === 0 && { opacity: 0.4 }]}
            disabled={favorites.length === 0}
            onPress={() => onChange(favorites.filter((f) => ALL_STORES.includes(f as StoreSlug)) as StoreSlug[])}
          >
            <Text style={styles.quickText}>Nur Favoriten</Text>
          </TouchableOpacity>
        </View>
        {ordered.map((s) => {
          const on = active.includes(s.slug);
          const fav = favorites.includes(s.slug);
          return (
            <View key={s.slug} style={styles.storeRow}>
              <TouchableOpacity style={styles.storeRowMain} onPress={() => toggle(s.slug)}>
                <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? T.accent : T.muted} />
                <View style={[styles.storeDot, { backgroundColor: s.color }]} />
                <Text style={styles.storeName}>{s.name}</Text>
                {(s.slug === 'lidl' || s.slug === 'netto') && <Text style={styles.testTag}>Test</Text>}
                <Text style={styles.storeCount}>{counts.get(s.slug) || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { Haptics.selectionAsync(); onToggleFavorite(s.slug); }} hitSlop={10} style={{ padding: 6 }}>
                <Ionicons name={fav ? 'heart' : 'heart-outline'} size={22} color={fav ? T.red : T.muted} />
              </TouchableOpacity>
            </View>
          );
        })}
        <TouchableOpacity style={[styles.primaryBtn, { alignSelf: 'stretch', alignItems: 'center', marginTop: 12 }]} onPress={onClose}>
          <Text style={styles.primaryBtnText}>Fertig</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  top: { backgroundColor: T.card, paddingTop: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: T.border },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: PAD, backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, fontSize: 15, color: T.text },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: PAD, marginTop: 8 },
  storeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: T.border, borderRadius: 10, paddingHorizontal: 10, height: 34, maxWidth: 140 },
  storeBtnText: { fontSize: 13, fontWeight: '700', color: T.text, flexShrink: 1 },
  segment: { flex: 1, flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 10, padding: 2, height: 34 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  segItemActive: { backgroundColor: T.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, elevation: 1 },
  segText: { fontSize: 12, color: T.sub, fontWeight: '600' },
  segTextActive: { color: T.text, fontWeight: '800' },
  chips: { paddingHorizontal: PAD, gap: 6, paddingTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: T.border },
  chipSmall: { paddingHorizontal: 10, paddingVertical: 5 },
  chipActive: { backgroundColor: T.accent, borderColor: T.accent },
  chipText: { fontSize: 13, color: T.text, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  chipCount: { fontSize: 11, color: T.muted, fontWeight: '500' },
  selectionBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: PAD, marginTop: 8 },
  resultCount: { fontSize: 12, color: T.sub, fontWeight: '600' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F3F4F6' },
  saveBtn: { backgroundColor: T.accent },
  linkText: { fontSize: 12, fontWeight: '700', color: T.text },
  hint: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', backgroundColor: '#F5F3FF', paddingHorizontal: PAD, paddingVertical: 7 },
  hintText: { flex: 1, fontSize: 12, color: '#5B21B6' },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 14, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: T.text },
  sectionCount: { fontSize: 12, color: T.muted },
  row: { flexDirection: 'row', marginBottom: GAP },
  center: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 10 },
  muted: { color: T.sub, fontSize: 14, textAlign: 'center', paddingHorizontal: 32 },
  primaryBtn: { backgroundColor: T.accent, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: T.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 28 },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: T.border, marginBottom: 10 },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: T.text },
  sheetSub: { fontSize: 12, color: T.sub, marginTop: 2, marginBottom: 10 },
  quickRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  quickBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F3F4F6' },
  quickText: { fontSize: 13, fontWeight: '700', color: T.text },
  storeRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  storeRowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  storeDot: { width: 12, height: 12, borderRadius: 6 },
  storeName: { fontSize: 16, fontWeight: '700', color: T.text },
  testTag: { fontSize: 10, fontWeight: '800', color: '#92400E', backgroundColor: '#FEF3C7', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, overflow: 'hidden' },
  storeCount: { marginLeft: 'auto', fontSize: 12, color: T.muted, marginRight: 6 },
});
