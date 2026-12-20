import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSparGatorStore } from '@/lib/store';
import { T } from '@/lib/stores';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (on: IconName, off: IconName) =>
  ({ focused, color }: { focused: boolean; color: ColorValue }) => <Ionicons name={focused ? on : off} size={24} color={color as string} />;

// 5 Tabs (docs/ux-plan.md): Entdecken links, Meine Suchen in der Mitte, Liste, Menü ganz rechts.
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const openItems = useSparGatorStore((s) => s.shoppingList.filter((e) => !e.checked).length);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: T.accent,
        tabBarInactiveTintColor: T.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: T.card,
          borderTopColor: T.border,
          height: 58 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 4,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Entdecken', tabBarIcon: icon('search', 'search-outline') }} />
      <Tabs.Screen name="prospekte" options={{ title: 'Prospekte', tabBarIcon: icon('book', 'book-outline') }} />
      <Tabs.Screen name="suchen" options={{ title: 'Meine Suchen', tabBarIcon: icon('bookmarks', 'bookmarks-outline') }} />
      <Tabs.Screen
        name="listen"
        options={{ title: 'Liste', tabBarIcon: icon('cart', 'cart-outline'), tabBarBadge: openItems > 0 ? openItems : undefined }}
      />
      <Tabs.Screen name="settings" options={{ title: 'Menü', tabBarIcon: icon('menu', 'menu-outline') }} />
    </Tabs>
  );
}
