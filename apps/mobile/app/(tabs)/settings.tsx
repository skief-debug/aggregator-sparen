// Menü: Darstellung (2/3 Spalten), Pro simulieren (nur Test, keine Zahlung), Info, Rechtliches (Platzhalter bis Woche 2).
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useSparGatorStore, FREE_LIMITS } from '@/lib/store';
import { T } from '@/lib/stores';
import { standLabel } from '@/lib/pricing';

export default function MenuScreen() {
  const { columns, setColumns, proSimulated, setProSimulated, resetFilters, userZipCode, deals, lastLoadedAt, fetchDeals } = useSparGatorStore();
  const version = Constants.expoConfig?.version || '';
  const newest = deals.reduce<string | null>((m, d) => (!m || (d.scraped_at && d.scraped_at > m) ? d.scraped_at : m), null);
  const soon = () => Alert.alert('Kommt mit dem Launch', 'Impressum, Datenschutz, AGB, Konto und Abo werden in Woche 2 gebaut.');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}><Text style={styles.title}>Menü</Text></View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={styles.group}>Darstellung</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Kacheln pro Reihe</Text>
            <View style={styles.segment}>
              {([2, 3] as const).map((c) => (
                <TouchableOpacity key={c} style={[styles.segItem, columns === c && styles.segOn]} onPress={() => setColumns(c)}>
                  <Text style={[styles.segText, columns === c && { color: T.text, fontWeight: '900' }]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={resetFilters}>
            <Text style={styles.label}>Filter zurücksetzen</Text>
            <Ionicons name="refresh" size={18} color={T.sub} />
          </TouchableOpacity>
        </View>

        <Text style={styles.group}>Pro (Test)</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.label}>Pro simulieren</Text>
              <Text style={styles.help}>
                Nur zum Testen, keine Zahlung. Gratis: {FREE_LIMITS.listItems} Listen-Artikel, {FREE_LIMITS.savedSearches} gespeicherte Suchen.
              </Text>
            </View>
            <Switch value={proSimulated} onValueChange={setProSimulated} trackColor={{ true: T.accent }} />
          </View>
        </View>

        <Text style={styles.group}>Daten</Text>
        <View style={styles.card}>
          <Info label="Angebote geladen" value={`${deals.length}`} />
          <View style={styles.divider} />
          <Info label="Datenstand" value={standLabel(newest) || '–'} />
          <View style={styles.divider} />
          <Info label="Region (PLZ)" value={`${userZipCode} Wadersloh`} />
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={fetchDeals}>
            <Text style={styles.label}>Jetzt neu laden</Text>
            <Text style={styles.value}>{lastLoadedAt ? standLabel(lastLoadedAt).replace('Stand ', '') : ''}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <View style={[styles.row, { alignItems: 'flex-start' }]}>
            <Text style={[styles.help, { flex: 1 }]}>
              ⚠️ Testversion: Lidl und Netto kommen vorübergehend aus einer Test-Quelle. Alle Angaben ohne Gewähr,
              keine Partnerschaft mit den Händlern.
            </Text>
          </View>
        </View>

        <Text style={styles.group}>Konto & Rechtliches</Text>
        <View style={styles.card}>
          {['Konto', 'Abo verwalten / kündigen', 'Impressum', 'Datenschutz', 'AGB'].map((l, i) => (
            <View key={l}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity style={styles.row} onPress={soon}>
                <Text style={styles.label}>{l}</Text>
                <Text style={styles.soon}>bald</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={styles.version}>SparGator v{version} · Auto-Update über GitHub</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { padding: 16, backgroundColor: T.card, borderBottomWidth: 1, borderBottomColor: T.border },
  title: { fontSize: 22, fontWeight: '900', color: T.text },
  group: { fontSize: 12, fontWeight: '800', color: T.sub, textTransform: 'uppercase', marginTop: 18, marginBottom: 6, marginLeft: 4 },
  card: { backgroundColor: T.card, borderRadius: 14, borderWidth: 1, borderColor: T.border },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 13 },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 14 },
  label: { fontSize: 15, color: T.text, fontWeight: '600' },
  value: { fontSize: 14, color: T.sub },
  help: { fontSize: 12, color: T.sub, marginTop: 2, lineHeight: 17 },
  soon: { fontSize: 11, color: T.muted, fontWeight: '700' },
  segment: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 8, padding: 2 },
  segItem: { width: 40, alignItems: 'center', paddingVertical: 5, borderRadius: 6 },
  segOn: { backgroundColor: T.card },
  segText: { fontSize: 14, color: T.sub, fontWeight: '700' },
  version: { textAlign: 'center', color: T.muted, fontSize: 12, marginTop: 24 },
});
