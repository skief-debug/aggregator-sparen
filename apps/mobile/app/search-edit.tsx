// Editor für "Meine Suchen": Name, Läden (optional), Unterkategorien/Kategorien anklicken, eigene Begriffe.
// Nur Positivfilter: Was nicht gewählt ist, erscheint nicht.
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSparGatorStore, applySavedSearch, subKey, SavedSearch, StoreSlug } from '@/lib/store';
import { STORES, CATEGORY_ICONS, CATEGORY_ORDER, T } from '@/lib/stores';

export default function SearchEditScreen() {
  const router = useRouter();
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const { deals, filters, savedSearches, upsertSavedSearch } = useSparGatorStore();
  const existing = savedSearches.find((s) => s.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [stores, setStores] = useState<StoreSlug[]>(existing?.stores ?? []);
  const [cats, setCats] = useState<string[]>(existing?.categories ?? (from === 'current' ? filters.categories : []));
  const [subs, setSubs] = useState<string[]>(existing?.subcategories ?? (from === 'current' ? filters.subcategories : []));
  const [termsText, setTermsText] = useState(
    (existing?.terms ?? (from === 'current' ? filters.searchQuery.split(',').map((t) => t.trim()).filter(Boolean) : [])).join(', '),
  );
  const [openCat, setOpenCat] = useState<string | null>(null);

  // Which subcategories exist (from all loaded offers of both weeks)
  const tree = useMemo(() => {
    const m = new Map<string, Map<string, number>>();
    deals.forEach((d) => {
      const c = d.category || 'Sonstiges';
      if (!m.has(c)) m.set(c, new Map());
      if (d.subcategory) m.get(c)!.set(d.subcategory, (m.get(c)!.get(d.subcategory) || 0) + 1);
    });
    return CATEGORY_ORDER.filter((c) => m.has(c)).map((c) => ({
      cat: c,
      subs: [...m.get(c)!.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s),
    }));
  }, [deals]);

  const draft: SavedSearch = {
    id: existing?.id ?? `s_${Date.now()}`,
    name: name.trim(),
    stores,
    categories: cats,
    subcategories: subs,
    terms: termsText.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const preview = useMemo(
    () => ({
      thisW: applySavedSearch(deals, draft, filters.activeStores, 'this').length,
      nextW: applySavedSearch(deals, draft, filters.activeStores, 'next').length,
    }),
    [deals, stores, cats, subs, termsText, filters.activeStores],
  );
  const empty = !cats.length && !subs.length && !draft.terms.length;

  const toggleCat = (c: string) => {
    const on = cats.includes(c);
    setCats(on ? cats.filter((x) => x !== c) : [...cats, c]);
    if (on) setSubs(subs.filter((k) => !k.startsWith(`${c}|`)));
  };
  const toggleSub = (c: string, s: string) => {
    const k = subKey(c, s);
    setSubs(subs.includes(k) ? subs.filter((x) => x !== k) : [...subs, k]);
    if (!cats.includes(c)) setCats([...cats, c]);
  };

  const save = () => {
    if (!draft.name) return Alert.alert('Name fehlt', 'Gib der Suche einen Namen, z. B. „Wocheneinkauf“.');
    if (empty) return Alert.alert('Nichts ausgewählt', 'Wähle mindestens eine Kategorie, Unterkategorie oder einen Begriff.');
    upsertSavedSearch(draft);
    router.back();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: existing ? 'Suche bearbeiten' : 'Neue Suche', headerStyle: { backgroundColor: T.card }, headerTintColor: T.text, headerTitleStyle: { color: T.text, fontWeight: '800' } }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="z. B. Wocheneinkauf" placeholderTextColor={T.muted} />

        <Text style={styles.label}>Was interessiert dich?</Text>
        <Text style={styles.help}>Kategorie antippen = alles daraus. Pfeil öffnet Unterkategorien – dann nur die gewählten.</Text>
        {tree.map(({ cat, subs: list }) => {
          const on = cats.includes(cat);
          const picked = subs.filter((k) => k.startsWith(`${cat}|`)).length;
          const expanded = openCat === cat;
          return (
            <View key={cat} style={styles.catBlock}>
              <View style={styles.catRow}>
                <TouchableOpacity style={styles.catMain} onPress={() => toggleCat(cat)}>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? T.accent : T.muted} />
                  <Text style={styles.catText}>{CATEGORY_ICONS[cat]} {cat}</Text>
                  {picked > 0 && <Text style={styles.picked}>{picked} gewählt</Text>}
                </TouchableOpacity>
                {list.length > 0 && (
                  <TouchableOpacity hitSlop={10} onPress={() => setOpenCat(expanded ? null : cat)} style={{ padding: 4 }}>
                    <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={T.sub} />
                  </TouchableOpacity>
                )}
              </View>
              {expanded && (
                <View style={styles.subWrap}>
                  {list.map((s) => {
                    const k = subKey(cat, s);
                    const sel = subs.includes(k);
                    return (
                      <TouchableOpacity key={k} style={[styles.sub, sel && styles.subOn]} onPress={() => toggleSub(cat, s)}>
                        <Text style={[styles.subText, sel && { color: '#fff' }]}>{s}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}

        <Text style={styles.label}>Eigene Begriffe (optional)</Text>
        <Text style={styles.help}>Mit Komma trennen. Ein Angebot passt, wenn einer der Begriffe im Namen vorkommt.</Text>
        <TextInput
          style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
          value={termsText}
          onChangeText={setTermsText}
          multiline
          placeholder="z. B. Rinderhack, Paprika, Gouda, Skyr"
          placeholderTextColor={T.muted}
        />

        <Text style={styles.label}>Läden</Text>
        <Text style={styles.help}>Keiner gewählt = die Läden, die in Entdecken gerade ausgewählt sind.</Text>
        <View style={styles.subWrap}>
          {STORES.map((s) => {
            const sel = stores.includes(s.slug);
            return (
              <TouchableOpacity
                key={s.slug}
                style={[styles.sub, sel && { backgroundColor: s.color, borderColor: s.color }]}
                onPress={() => setStores(sel ? stores.filter((x) => x !== s.slug) : [...stores, s.slug])}
              >
                <Text style={[styles.subText, sel && { color: s.text }]}>{s.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.preview}>
          {empty ? 'Noch nichts gewählt' : <>Passt auf <Text style={styles.bold}>{preview.thisW}</Text> diese · <Text style={[styles.bold, { color: T.next }]}>{preview.nextW}</Text> nächste Woche</>}
        </Text>
        <TouchableOpacity style={styles.saveBtn} onPress={save}>
          <Text style={styles.saveText}>Speichern</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  label: { fontSize: 14, fontWeight: '800', color: T.text, marginTop: 18, marginBottom: 4 },
  help: { fontSize: 12, color: T.sub, marginBottom: 8 },
  input: { backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: T.text },
  catBlock: { backgroundColor: T.card, borderRadius: 12, borderWidth: 1, borderColor: T.border, marginBottom: 6, paddingHorizontal: 10 },
  catRow: { flexDirection: 'row', alignItems: 'center' },
  catMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  catText: { fontSize: 15, fontWeight: '700', color: T.text },
  picked: { fontSize: 11, color: T.accent, fontWeight: '700' },
  subWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 10 },
  sub: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: T.border },
  subOn: { backgroundColor: T.accent, borderColor: T.accent },
  subText: { fontSize: 12, fontWeight: '600', color: T.text },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: T.card, borderTopWidth: 1, borderTopColor: T.border, padding: 14, paddingBottom: 26,
  },
  preview: { flex: 1, fontSize: 13, color: T.sub },
  bold: { fontWeight: '900', color: T.text },
  saveBtn: { backgroundColor: T.accent, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  saveText: { color: '#fff', fontWeight: '900' },
});
