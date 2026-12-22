import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { T } from '@/lib/stores';
import GithubUpdater from '../components/GithubUpdater';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: T.card },
          headerTintColor: T.text,
          headerTitleStyle: { fontWeight: '800', color: T.text },
          contentStyle: { backgroundColor: T.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="deal/[id]"
          options={{
            title: 'Angebot',
            headerBackTitle: 'Zurück',
            presentation: 'card',
          }}
        />
        <Stack.Screen name="search-edit" options={{ title: 'Meine Suche', presentation: 'modal', headerBackTitle: 'Zurück' }} />
      </Stack>
      <GithubUpdater />
    </>
  );
}
