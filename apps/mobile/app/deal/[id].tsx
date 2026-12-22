import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { supabase } from '@/lib/supabase';
import { euro, hasReferencePrice, discountPct, basePrice, cardPrice, standLabel } from '@/lib/pricing';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSparGatorStore } from '@/lib/store';
import { storeBySlug, CATEGORY_ICONS, T } from '@/lib/stores';

export default function DealDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToList, shoppingList, deals } = useSparGatorStore();
  const [imageError, setImageError] = useState(false);
  const [reported, setReported] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // Fallback to the list entry, so items on the list stay openable even if they are no longer in the loaded feed
  const deal = deals.find((d) => d.id === id) ?? shoppingList.find((e) => e.deal.id === id)?.deal;
  const isInList = shoppingList.some((e) => e.deal.id === id);

  if (!deal) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>Deal nicht gefunden.</Text>
      </View>
    );
  }

  // Savings only against the retailer's own 30-day reference price (never against UVP)
  const savedAmount = hasReferencePrice(deal) ? euro(deal.original_price! - deal.price) : null;
  const storeSlug = deal.store?.slug || (deal as any).store_slug;
  const report = async () => {
    setReported('sending');
    const { error } = await supabase.from('price_reports').insert({
      deal_id: deal.id, store_slug: storeSlug, title: deal.title, shown_price: deal.price,
    });
    setReported(error ? 'error' : 'sent');
  };
    
  const validUrl = deal.image_url && deal.image_url.startsWith('http') ? deal.image_url : null;
  const store = storeBySlug(storeSlug);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Product Image Section */}
        <View style={styles.imageContainer}>
          {validUrl && !imageError ? (
            <Image source={{ uri: validUrl }} style={styles.image} resizeMode="contain" onError={() => setImageError(true)} />
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <Text style={{ fontSize: 96 }}>{CATEGORY_ICONS[deal.category || 'Sonstiges'] || '🛒'}</Text>
            </View>
          )}
          {/* Badges Overlay */}
          <View style={styles.imageBadges}>
            <View style={[styles.storeBadge, { backgroundColor: store?.color || deal.store?.primary_color || T.text }]}>
              <Text style={[styles.storeBadgeText, { color: store?.text || deal.store?.text_color || '#fff' }]}>
                {store?.name || deal.store?.name}
              </Text>
            </View>
            {discountPct(deal) > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>-{discountPct(deal)}%</Text>
              </View>
            )}
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoContainer}>
          <Text style={styles.title}>{deal.title}</Text>
          {deal.subtitle && <Text style={styles.subtitle}>{deal.subtitle}</Text>}

          {/* Price Block */}
          <View style={styles.priceBlock}>
            <View style={styles.priceDetails}>
              <Text style={styles.price}>{euro(deal.price)}</Text>
              {basePrice(deal) && <Text style={styles.grundpreis}>({basePrice(deal)})</Text>}
            </View>
            {hasReferencePrice(deal) && (
              <Text style={styles.originalPrice}>
                Niedrigster Preis der letzten 30 Tage: {euro(deal.original_price)}
              </Text>
            )}
            {cardPrice(deal) && <Text style={styles.grundpreis}>{cardPrice(deal)}</Text>}
            {savedAmount && (
              <View style={styles.savingsBadge}>
                <Text style={styles.savingsText}>Du sparst {savedAmount}</Text>
              </View>
            )}
          </View>

          {/* Tags */}
          {deal.tags && deal.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {deal.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Details List */}
          <View style={styles.detailsCard}>
            <DetailRow label="Gültig von" value={formatDate(deal.valid_from)} />
            <DetailRow label="Gültig bis" value={formatDate(deal.valid_to)} />
            {deal.timing_tag === 'SATURDAY_ONLY' && (
              <DetailRow label="⚡ Achtung" value="Nur am Samstag!" highlight />
            )}
            {deal.category && (
              <DetailRow label="Kategorie" value={deal.category} />
            )}
            {deal.brand && <DetailRow label="Marke" value={deal.brand} />}
            <DetailRow label="Quelle" value={deal.data_source === 'marktguru' ? '⚠️ Test-Quelle (nicht final)' : `${deal.store?.name || (deal as any).store_name || ''}-Website`} />
            {standLabel(deal.scraped_at) ? <DetailRow label="Daten" value={standLabel(deal.scraped_at)} /> : null}
          </View>

          {/* Provenance + report (legal: source, freshness, report wrong price) */}
          <View style={styles.sourceBox}>
            {deal.source_url ? (
              <TouchableOpacity onPress={() => Linking.openURL(deal.source_url!)} accessibilityRole="link">
                <Text style={styles.sourceLink}>Angebot beim Händler ansehen</Text>
              </TouchableOpacity>
            ) : null}
            <Text style={styles.sourceNote}>
              Angaben ohne Gewähr. Maßgeblich sind Preis und Verfügbarkeit im Markt. Keine Partnerschaft mit dem Händler.
            </Text>
            <TouchableOpacity onPress={report} disabled={reported === 'sending' || reported === 'sent'} style={styles.reportBtn}>
              <Text style={styles.reportText}>
                {reported === 'sent' ? 'Danke, Meldung gesendet' : reported === 'error' ? 'Senden fehlgeschlagen, nochmal tippen' : reported === 'sending' ? 'Wird gesendet …' : 'Falschen Preis melden'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Bar for Adding to List */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.addButton, isInList && styles.addButtonActive]}
          onPress={() => {
            if (!isInList) addToList(deal);
            router.back();
          }}
          activeOpacity={0.9}
        >
          <Ionicons name={isInList ? 'checkmark' : 'add'} size={24} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.addButtonText}>
            {isInList ? 'In der Einkaufsliste' : 'Zur Einkaufsliste'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function DetailRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean; }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, highlight && { color: T.red }]}>
        {value}
      </Text>
    </View>
  );
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  error: { color: T.text, textAlign: 'center', marginTop: 40 },
  scroll: { paddingBottom: 120 },

  imageContainer: {
    backgroundColor: '#fff',
    position: 'relative',
    borderBottomWidth: 1,
    borderColor: T.border,
  },
  image: {
    width: '100%',
    height: 320,
    backgroundColor: '#fff',
  },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg },
  imageBadges: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    gap: 8,
  },
  storeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
  },
  storeBadgeText: { fontSize: 13, fontWeight: '800' },
  discountBadge: {
    backgroundColor: T.red,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
  },
  discountBadgeText: { color: '#fff', fontSize: 13, fontWeight: '900' },

  infoContainer: { padding: 20 },
  title: {
    color: T.text,
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: { color: T.sub, fontSize: 16, marginBottom: 24 },

  priceBlock: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
    borderWidth: 1,
    borderColor: T.border,
  },
  price: { color: T.text, fontSize: 36, fontWeight: '900', letterSpacing: -1 },
  priceDetails: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 4, marginBottom: 12 },
  originalPrice: {
    color: T.muted,
    fontSize: 15,
    textDecorationLine: 'line-through',
    fontWeight: '500'
  },
  grundpreis: { color: T.sub, fontSize: 15 },
  savingsBadge: {
    backgroundColor: T.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: T.accentSoft,
  },
  savingsText: { color: T.accent, fontWeight: '800', fontSize: 13 },

  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  tag: {
    backgroundColor: T.bg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
  },
  tagText: { color: T.sub, fontSize: 13, fontWeight: '700' },

  sourceBox: { marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: T.card, borderWidth: 1, borderColor: T.border, gap: 10 },
  sourceLink: { color: T.accent, fontWeight: '700', fontSize: 15 },
  sourceNote: { color: T.sub, fontSize: 13, lineHeight: 18 },
  reportBtn: { minHeight: 44, justifyContent: 'center' },
  reportText: { color: T.red, fontWeight: '700', fontSize: 15 },
  detailsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: T.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 1,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  detailLabel: { color: T.sub, fontSize: 15 },
  detailValue: { color: T.text, fontWeight: '700', fontSize: 15 },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 40,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: T.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 10,
  },
  addButton: {
    backgroundColor: T.accent,
    flexDirection: 'row',
    padding: 16,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: T.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  addButtonActive: { backgroundColor: T.next, shadowColor: T.next },
  addButtonText: { color: '#fff', fontWeight: '800', fontSize: 18 },
});
