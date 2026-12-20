import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSparGatorStore, FREE_LIMITS, Deal } from './store';

// Add/remove a deal from the shopping list, with the free-tier limit message.
export function useListToggle() {
  const shoppingList = useSparGatorStore((s) => s.shoppingList);
  const addToList = useSparGatorStore((s) => s.addToList);
  const removeFromList = useSparGatorStore((s) => s.removeFromList);
  const savedIds = useMemo(() => new Set(shoppingList.map((e) => e.deal.id)), [shoppingList]);

  const toggle = useCallback((deal: Deal) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const entry = useSparGatorStore.getState().shoppingList.find((e) => e.deal.id === deal.id);
    if (entry) return removeFromList(entry.id);
    if (!addToList(deal)) {
      Alert.alert(
        'Liste ist voll',
        `In der Gratis-Version passen ${FREE_LIMITS.listItems} Artikel auf die Liste. Mit Pro ist sie unbegrenzt (im Test unter Menü → Pro simulieren).`,
      );
    }
  }, [addToList, removeFromList]);

  return { savedIds, toggle };
}
