// Einkaufsliste: gruppiert nach Markt, darin nach Woche. Abhaken beim Einkaufen, Menge, Löschen.
// Abgelaufene Angebote verschwinden automatisch (pruneExpired beim Laden).
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSparGatorStore, ShoppingListEntry, FREE_LIMITS } from '@/lib/store';
import { euro, basePrice } from '@/lib/pricing';
import { STORES, storeBySlug, CATEGORY_ICONS, T } from '@/lib/stores';
import { validityLabel } from '@/components/DealCard';

// Monday of the current week in Berlin time, as YYYY-MM-DD
function weekStart() {
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Berlin' }));
  const diff = (today.getDay() + 6) % 7;
  today.setDate(today.getDate() - diff);
  return today.toLocaleDateString('sv-SE');
}
function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('sv-SE');
}

export default function ListScreen() {
  const router = useRouter();
  const { shoppingList: fullList, toggleChecked, updateQuantity, removeFromList, clearList, proSimulated, listStores, setListStores } = useSparGatorStore();

  // Markt-Filter: z. B. nur Lidl, wenn man gerade im Lidl steht. Leer = alle Märkte.
  const slugOf = (e: ShoppingListEntry) => (e.deal.store?.slug || (e.deal as any).store_slug) as string;
  const listStoreSlugs = useMemo(() => {
    const present = new Set(fullList.map(slugOf));
    return STORES.filter((st) => present.has(st.slug));
  }, [fullList]);
  const activeStores = listStores.filter((x) => listStoreSlugs.some((st) => st.slug === x));
  const shoppingList = activeStores.length ? fullList.filter((e) => activeStores.includes(slugOf(e))) : fullList;
  const toggleListStore = (slug: string) => {
    Haptics.selectionAsync();
    if (activeStores.includes(slug)) setListStores(activeStores.filter((x) => x !== slug));
    else setListStores([...activeStores, slug]);
  };

  const sections = useMemo(() => {
    const nextMonday = addDays(weekStart(), 7);
    const groups = new Map<string, { title: string; color: string; week: string; data: ShoppingListEntry[] }>();
    shoppingList.forEach((e) => {
      const slug = e.deal.store?.slug || (e.deal as any).store_slug;
      const next = (e.deal.valid_from || '') >= nextMonday;
      const key = `${slug}|${next ? 'b' : 'a'}`;
      const store = storeBySlug(slug);
      if (!groups.has(key)) groups.set(key, { title: store?.name ?? slug, color: store?.color ?? '#334155', week: next ? 'Nächste Woche' : 'Diese Woche', data: [] });
      groups.get(key)!.data.push(e);
    });
    const order = STORES.map((s) => s.slug);
    return [...groups.entries()]
      .sort(([a], [b]) => order.indexOf(a.split('|')[0] as any) - order.indexOf(b.split('|')[0] as any) || a.localeCompare(b))
      .map(([key, g]) => ({ key, ...g, data: [...g.data].sort((x, y) => Number(x.checked) - Number(y.checked)) }));
  }, [shoppingList]);

  const total = shoppingList.reduce((sum, e) => sum + (e.deal.price || 0) * e.quantity, 0);
  const open = shoppingList.filter((e) => !e.checked).length;
  const doneCount = shoppingList.length - open;

  const confirmClear = () =>
    Alert.alert('Liste leeren?', 'Alle Einträge werden entfernt.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Leeren', style: 'destructive', onPress: clearList },
    ]);
  const removeDone = () => shoppingList.filter((e) => e.checked).forEach((e) => removeFromList(e.id));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Einkaufsliste</Text>
          <Text style={styles.subtitle}>
            {open} offen · ca. {euro(total)}{!proSimulated ? ` · ${fullList.length}/${FREE_LIMITS.listItems}` : ''}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {doneCount > 0 && (
            <TouchableOpacity style={styles.headerBtn} onPress={removeDone}>
              <Text style={styles.headerBtnText}>Erledigte weg</Text>
            </TouchableOpacity>
          )}
          {fullList.length > 0 && (
            <TouchableOpacity style={[styles.headerBtn, { backgroundColor: '#FEF2F2' }]} onPress={confirmClear}>
              <Ionicons name="trash-outline" size={16} color={T.red} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {listStoreSlugs.length > 1 && (
        <View style={styles.filterBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.chip, activeStores.length === 0 && styles.chipOn]}
              onPress={() => { Haptics.selectionAsync(); setListStores([]); }}
            >
              <Text style={[styles.chipText, activeStores.length === 0 && styles.chipTextOn]}>Alle ({fullList.filter((e) => !e.checked).length})</Text>
            </TouchableOpacity>
            {listStoreSlugs.map((st) => {
              const on = activeStores.includes(st.slug);
              const n = fullList.filter((e) => slugOf(e) === st.slug && !e.checked).length;
              return (
                <TouchableOpacity key={st.slug} style={[styles.chip, on && { backgroundColor: st.color, borderColor: st.color }]} onPress={() => toggleListStore(st.slug)}>
                  {!on && <View style={[styles.storeDot, { backgroundColor: st.color }]} />}
                  <Text style={[styles.chipText, on && { color: st.text }]}>{st.name} ({n})</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingBottom: 40 }}
        renderSectionHeader={({ section }) => (
          <View style={styles.section}>
            <View style={[styles.storeDot, { backgroundColor: section.color }]} />
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={[styles.sectionWeek, section.week === 'Nächste Woche' && { color: T.next }]}>{section.week}</Text>
            <Text style={styles.sectionSum}>
              {euro(section.data.reduce((s, e) => s + (e.deal.price || 0) * e.quantity, 0))}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          const bp = basePrice(item.deal);
          return (
            <View style={[styles.item, item.checked && { opacity: 0.5 }]}>
              <TouchableOpacity
                hitSlop={8}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); toggleChecked(item.id); }}
              >
                <Ionicons name={item.checked ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={item.checked ? T.accent : T.muted} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.open} activeOpacity={0.7} onPress={() => router.push(`/deal/${item.deal.id}`)} accessibilityLabel={`${item.deal.title} öffnen`}>
              <View style={styles.thumb}>
                {item.deal.image_url
                  ? <ExpoImage source={{ uri: item.deal.image_url }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                  : <Text style={{ fontSize: 22 }}>{CATEGORY_ICONS[item.deal.category || 'Sonstiges'] || '🛒'}</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, item.checked && styles.strike]} numberOfLines={2}>{item.deal.title}</Text>
                <Text style={styles.itemMeta} numberOfLines={1}>
                  <Text style={styles.itemPrice}>{euro(item.deal.price)}</Text>
                  {bp ? ` (${bp})` : ''} · {validityLabel(item.deal)}
                </Text>
              </View>
              </TouchableOpacity>
              <View style={styles.qty}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => (item.quantity <= 1 ? removeFromList(item.id) : updateQuantity(item.id, item.quantity - 1))}
                >
                  <Ionicons name={item.quantity <= 1 ? 'trash-outline' : 'remove'} size={16} color={T.text} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, item.quantity + 1)}>
                  <Ionicons name="add" size={16} color={T.text} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={fullList.length > 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Für diesen Markt ist nichts auf der Liste.</Text>
          </View>
        ) : (
          <View style={styles.empty}>
            <Ionicons name="cart-outline" size={56} color={T.border} />
            <Text style={styles.emptyTitle}>Deine Liste ist leer</Text>
            <Text style={styles.emptyText}>Tippe in Entdecken auf das + einer Kachel. Die Liste sortiert sich nach Markt und Woche.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: T.card, borderBottomWidth: 1, borderBottomColor: T.border },
  title: { fontSize: 22, fontWeight: '900', color: T.text },
  subtitle: { fontSize: 12, color: T.sub, marginTop: 2 },
  headerBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: T.bg, justifyContent: 'center' },
  headerBtnText: { fontSize: 12, fontWeight: '700', color: T.text },
  filterBar: { backgroundColor: T.card, borderBottomWidth: 1, borderBottomColor: T.border },
  filterRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: T.border, backgroundColor: T.card },
  chipOn: { backgroundColor: T.text, borderColor: T.text },
  chipText: { fontSize: 13, fontWeight: '700', color: T.text },
  chipTextOn: { color: '#fff' },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: T.bg },
  storeDot: { width: 10, height: 10, borderRadius: 5 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: T.text },
  sectionWeek: { fontSize: 12, fontWeight: '700', color: T.sub },
  sectionSum: { marginLeft: 'auto', fontSize: 12, fontWeight: '700', color: T.sub },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.card, marginHorizontal: 12, marginBottom: 6, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: T.border },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: T.text },
  strike: { textDecorationLine: 'line-through' },
  itemMeta: { fontSize: 11, color: T.sub, marginTop: 2 },
  itemPrice: { fontWeight: '900', color: T.text, fontSize: 13 },
  qty: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.bg, borderRadius: 8 },
  qtyBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  qtyText: { width: 20, textAlign: 'center', fontWeight: '800', color: T.text },
  empty: { alignItems: 'center', padding: 32, gap: 8, marginTop: 40 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: T.text },
  emptyText: { fontSize: 13, color: T.sub, textAlign: 'center', lineHeight: 19 },
});
