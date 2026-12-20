// Tile variant 1 "Klassisch" (docs/ux-plan.md): image, store name as colored text badge, title,
// price with base price next to it, validity. Works for 2 and 3 columns.
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { Deal } from '@/lib/store';
import { euro, hasReferencePrice, discountPct, basePrice } from '@/lib/pricing';
import { storeBySlug, CATEGORY_ICONS, T } from '@/lib/stores';

function shortDate(iso: string | null) {
  if (!iso) return '';
  const [, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.`;
}

export function validityLabel(d: Deal) {
  if (d.timing_tag === 'next_week') return `ab ${shortDate(d.valid_from)}`;
  return d.valid_to ? `bis ${shortDate(d.valid_to)}` : '';
}

type Props = { deal: Deal; width: number; compact: boolean; isSaved: boolean; onToggleSave: (deal: Deal) => void };

export const DealCard = React.memo(({ deal, width, compact, isSaved, onToggleSave }: Props) => {
  const router = useRouter();
  const store = storeBySlug(deal.store?.slug || (deal as any).store_slug);
  const pct = discountPct(deal);
  const bp = basePrice(deal);
  const next = deal.timing_tag === 'next_week';

  return (
    <TouchableOpacity style={[styles.card, { width }]} activeOpacity={0.85} onPress={() => router.push(`/deal/${deal.id}`)}>
      <View style={[styles.imageBox, { height: width * 0.9 }]}>
        {deal.image_url ? (
          <ExpoImage source={{ uri: deal.image_url }} style={styles.image} contentFit="contain" transition={100} cachePolicy="memory-disk" />
        ) : (
          <Text style={{ fontSize: compact ? 28 : 40 }}>{CATEGORY_ICONS[deal.category || 'Sonstiges'] || '🛒'}</Text>
        )}
        {pct > 0 && (
          <View style={styles.discount}>
            <Text style={[styles.discountText, compact && { fontSize: 9 }]}>-{pct}%</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.add, compact && styles.addCompact, isSaved && styles.addSaved]}
          onPress={() => onToggleSave(deal)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={isSaved ? 'Von der Liste entfernen' : 'Auf die Liste'}
        >
          <Ionicons name={isSaved ? 'checkmark' : 'add'} size={compact ? 15 : 18} color={isSaved ? '#fff' : T.text} />
        </TouchableOpacity>
      </View>

      <View style={[styles.body, compact && { padding: 6 }]}>
        <Text
          numberOfLines={1}
          style={[styles.store, { backgroundColor: store?.color ?? '#334155', color: store?.text ?? '#fff' }, compact && { fontSize: 8 }]}
        >
          {store?.name ?? deal.store?.name}
        </Text>
        <Text numberOfLines={2} style={[styles.title, compact && styles.titleCompact]}>{deal.title}</Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, compact && { fontSize: 14 }]}>{euro(deal.price)}</Text>
          {hasReferencePrice(deal) && !compact ? <Text style={styles.old}>{euro(deal.original_price)}</Text> : null}
        </View>
        {bp ? <Text numberOfLines={1} style={[styles.small, compact && { fontSize: 9 }]}>({bp})</Text> : null}
        <Text numberOfLines={1} style={[styles.small, next && { color: T.next, fontWeight: '700' }, compact && { fontSize: 9 }]}>
          {validityLabel(deal)}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: T.card, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: T.border },
  imageBox: { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 6 },
  image: { width: '100%', height: '100%' },
  discount: { position: 'absolute', top: 5, right: 5, backgroundColor: T.red, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  discountText: { color: '#fff', fontWeight: '900', fontSize: 11 },
  add: {
    position: 'absolute', bottom: 5, right: 5, width: 30, height: 30, borderRadius: 15, backgroundColor: '#F3F4F6',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.border,
  },
  addCompact: { width: 24, height: 24, borderRadius: 12 },
  addSaved: { backgroundColor: T.accent, borderColor: T.accent },
  body: { padding: 8, gap: 2 },
  store: { alignSelf: 'flex-start', fontSize: 9, fontWeight: '800', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, overflow: 'hidden' },
  title: { fontSize: 13, fontWeight: '600', color: T.text, lineHeight: 16, minHeight: 32 },
  titleCompact: { fontSize: 11, lineHeight: 13, minHeight: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  price: { fontSize: 16, fontWeight: '900', color: T.text },
  old: { fontSize: 11, color: T.muted, textDecorationLine: 'line-through' },
  small: { fontSize: 10, color: T.sub },
});
