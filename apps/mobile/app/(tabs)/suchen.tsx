// Meine Suchen: gespeicherte Positiv-Filter ("Wocheneinkauf": Nudeln, Rinderhack, TK-Pizza …),
// jede Woche neu gegen die aktuellen Angebote ausgewertet. Öffnen = Entdecken mit diesen Filtern.
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSparGatorStore, applySavedSearch, SavedSearch, FREE_LIMITS } from '@/lib/store';
import { T } from '@/lib/stores';

export function describeSearch(s: SavedSearch) {
  const parts = [
    ...s.subcategories.map((k) => k.split('|')[1]),
    ...s.categories.filter((c) => !s.subcategories.some((k) => k.startsWith(`${c}|`))),
    ...s.terms,
  ];
  return parts.length ? parts.join(' · ') : 'Alle Angebote';
}

export default function SavedSearchesScreen() {
  const router = useRouter();
  const { savedSearches, deals, filters, openSavedSearch, deleteSavedSearch, proSimulated } = useSparGatorStore();

  const counts = useMemo(
    () => new Map(savedSearches.map((s) => [s.id, {
      thisW: applySavedSearch(deals, s, filters.activeStores, 'this').length,
      nextW: applySavedSearch(deals, s, filters.activeStores, 'next').length,
    }])),
    [savedSearches, deals, filters.activeStores],
  );

  const createNew = () => {
    if (!proSimulated && savedSearches.length >= FREE_LIMITS.savedSearches) {
      Alert.alert('Limit erreicht', `Gratis: ${FREE_LIMITS.savedSearches} gespeicherte Suchen. Mit Pro unbegrenzt (Test: Menü → Pro simulieren).`);
      return;
    }
    router.push('/search-edit');
  };

  const open = (s: SavedSearch) => {
    openSavedSearch(s);
    router.navigate('/');
  };

  const remove = (s: SavedSearch) =>
    Alert.alert('Suche löschen?', `„${s.name}“ wird entfernt.`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => deleteSavedSearch(s.id) },
    ]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Meine Suchen</Text>
        <TouchableOpacity style={styles.newBtn} onPress={createNew}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.newText}>Neue Suche</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={savedSearches}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 40 }}
        renderItem={({ item }) => {
          const c = counts.get(item.id);
          return (
            <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={() => open(item)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.desc} numberOfLines={2}>{describeSearch(item)}</Text>
                <View style={styles.countRow}>
                  <Text style={styles.count}><Text style={styles.countNum}>{c?.thisW ?? 0}</Text> diese Woche</Text>
                  <Text style={[styles.count, { color: T.next }]}><Text style={[styles.countNum, { color: T.next }]}>{c?.nextW ?? 0}</Text> nächste Woche</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity hitSlop={8} onPress={() => router.push(`/search-edit?id=${item.id}`)}>
                  <Ionicons name="create-outline" size={20} color={T.sub} />
                </TouchableOpacity>
                <TouchableOpacity hitSlop={8} onPress={() => remove(item)}>
                  <Ionicons name="trash-outline" size={20} color={T.sub} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="bookmarks-outline" size={56} color={T.border} />
            <Text style={styles.emptyTitle}>Noch keine Suchen</Text>
            <Text style={styles.emptyText}>
              Leg z. B. „Wocheneinkauf“ an und wähle aus, was dich interessiert: Nudeln, Rinderhack, TK-Pizza …
              Jede Woche siehst du hier sofort, wie viele passende Angebote es gibt.
            </Text>
            <TouchableOpacity style={[styles.newBtn, { marginTop: 8 }]} onPress={createNew}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.newText}>Erste Suche anlegen</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: T.card, borderBottomWidth: 1, borderBottomColor: T.border },
  title: { fontSize: 22, fontWeight: '900', color: T.text },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: T.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  newText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card: { flexDirection: 'row', backgroundColor: T.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: T.border },
  name: { fontSize: 16, fontWeight: '800', color: T.text },
  desc: { fontSize: 12, color: T.sub, marginTop: 3 },
  countRow: { flexDirection: 'row', gap: 14, marginTop: 8 },
  count: { fontSize: 12, color: T.sub },
  countNum: { fontSize: 15, fontWeight: '900', color: T.text },
  actions: { justifyContent: 'space-between', paddingLeft: 10 },
  empty: { alignItems: 'center', padding: 32, gap: 8, marginTop: 30 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: T.text },
  emptyText: { fontSize: 13, color: T.sub, textAlign: 'center', lineHeight: 19 },
});
