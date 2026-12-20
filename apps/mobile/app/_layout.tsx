import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/Colors';
import GithubUpdater from '../components/GithubUpdater';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.surface },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontWeight: '700', color: Colors.textPrimary },
          contentStyle: { backgroundColor: Colors.background },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="deal/[id]"
          options={{
            title: 'Deal Details',
            headerBackTitle: 'Zurück',
            presentation: 'card',
          }}
        />
        <Stack.Screen name="search-edit" options={{ presentation: 'modal', headerBackTitle: 'Zurück' }} />
      </Stack>
      <GithubUpdater />
    </>
  );
}
