// Prospekte: links to the retailers' OFFICIAL leaflet pages (opened in the browser).
// We do not copy, host or embed leaflet pages/images (legal, see docs/datenquellen.md).
// Favorites (heart) are grouped on top, the rest below a divider (docs/ux-plan.md).
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSparGatorStore } from '@/lib/store';

type Retailer = { slug: string; name: string; color: string; url: string; note?: string };

const RETAILERS: Retailer[] = [
  { slug: 'aldi', name: 'ALDI Nord', color: '#00005f', url: 'https://www.aldi-nord.de/prospekte.html' },
  { slug: 'kaufland', name: 'Kaufland', color: '#e10915', url: 'https://filiale.kaufland.de/prospekte.html' },
  { slug: 'lidl', name: 'Lidl', color: '#0050aa', url: 'https://www.lidl.de/c/online-prospekte/s10005610' },
  { slug: 'netto', name: 'Netto', color: '#d4b000', url: 'https://www.netto-online.de/' },
  { slug: 'penny', name: 'Penny', color: '#cd1414', url: 'https://www.penny.de/angebote' },
];

export default function ProspekteScreen() {
  const { favoriteStores, toggleFavoriteStore } = useSparGatorStore();
  const favs = RETAILERS.filter((r) => favoriteStores.includes(r.slug));
  const rest = RETAILERS.filter((r) => !favoriteStores.includes(r.slug));

  const Row = ({ r }: { r: Retailer }) => {
    const isFav = favoriteStores.includes(r.slug);
    return (
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: r.color }]} />
        <TouchableOpacity style={styles.rowMain} onPress={() => Linking.openURL(r.url)} accessibilityRole="link">
          <Text style={styles.name}>{r.name}</Text>
          <Text style={styles.sub}>Prospekt auf der {r.name}-Website öffnen</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => toggleFavoriteStore(r.slug)}
          style={styles.heart}
          accessibilityLabel={isFav ? `${r.name} aus Favoriten entfernen` : `${r.name} favorisieren`}
        >
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={22} color={isFav ? '#E11D48' : '#94A3B8'} />
        </TouchableOpacity>
        <Ionicons name="open-outline" size={18} color="#94A3B8" />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.h1}>Prospekte</Text>
        <Text style={styles.lead}>Die aktuellen Prospekte direkt beim Händler. Mit dem Herz markierst du deine Läden.</Text>
        {favs.length > 0 && (
          <>
            <Text style={styles.section}>Deine Läden</Text>
            {favs.map((r) => <Row key={r.slug} r={r} />)}
            <View style={styles.divider} />
          </>
        )}
        <Text style={styles.section}>{favs.length > 0 ? 'Weitere Läden' : 'Alle Läden'}</Text>
        {rest.map((r) => <Row key={r.slug} r={r} />)}
        <Text style={styles.note}>
          Händlernamen dienen nur der Zuordnung. Keine Partnerschaft oder offizielle Verbindung mit den genannten Händlern.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B132B' },
  scroll: { padding: 16, paddingBottom: 40 },
  h1: { color: '#F8FAFC', fontSize: 28, fontWeight: '900', marginBottom: 6 },
  lead: { color: '#94A3B8', fontSize: 15, marginBottom: 16 },
  section: { color: '#CBD5E1', fontSize: 13, fontWeight: '700', marginTop: 8, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#1C2541', borderRadius: 14, paddingHorizontal: 14, minHeight: 64, marginBottom: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowMain: { flex: 1, paddingVertical: 12 },
  name: { color: '#F8FAFC', fontSize: 16, fontWeight: '800' },
  sub: { color: '#94A3B8', fontSize: 13, marginTop: 2 },
  heart: { padding: 10 },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 12 },
  note: { color: '#64748B', fontSize: 12, marginTop: 20, lineHeight: 17 },
});
