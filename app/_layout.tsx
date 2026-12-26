import { ClerkLoaded, ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colorScheme as nativeWindColorScheme } from 'nativewind';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import 'react-native-reanimated';
import '../global.css';

import { SignInScreen } from '@/components/sign-in-screen';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { setTokenGetter, USING_SAMPLE_CONTENT } from '@/lib/content';

export const unstable_settings = {
  anchor: '(tabs)',
};

const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    if (Platform.OS === 'web') {
      const scheme = colorScheme === 'dark' ? 'dark' : 'light';
      // The class must be present even if NativeWind's stylesheet has not loaded yet.
      document.documentElement.classList.toggle('dark', scheme === 'dark');
      nativeWindColorScheme.set(scheme);
    }
  }, [colorScheme]);

  const content = PUBLISHABLE_KEY ? (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <ClerkLoaded>
        <Gate />
      </ClerkLoaded>
    </ClerkProvider>
  ) : USING_SAMPLE_CONTENT ? (
    // No Clerk key and no API: the app runs on bundled sample recipes.
    <AppStack />
  ) : (
    <ConfigError />
  );

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {content}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

/**
 * Every recipe route on the API requires a Clerk session and returns only the
 * signed-in user's recipes, so there is nothing to show before sign-in.
 */
function Gate() {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  // Wired during render, NOT in an effect. React runs child effects before
  // parent ones, so an effect here would leave the first screen's request
  // unauthenticated: the feed fires before the getter exists and 401s, while
  // tabs opened later succeed. Assignment is idempotent, so re-renders and
  // StrictMode's double render are harmless.
  setTokenGetter(isSignedIn ? () => getToken() : null);

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <ActivityIndicator />
      </View>
    );
  }

  return isSignedIn ? <AppStack /> : <SignInScreen />;
}

function AppStack() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="recipe/[id]" options={{ title: '' }} />
      <Stack.Screen name="recipe/edit/[id]" options={{ title: 'Edit recipe' }} />
      <Stack.Screen name="meal/new" options={{ title: 'New meal' }} />
      <Stack.Screen name="meal/[id]" options={{ title: '' }} />
      <Stack.Screen name="meal/add-recipe/[id]" options={{ title: 'Add a recipe' }} />
      <Stack.Screen name="calendar/add/[date]" options={{ title: 'Plan a meal' }} />
      <Stack.Screen name="shopping-list/index" options={{ title: 'Shopping list' }} />
      <Stack.Screen name="shopping-list/build/[start]" options={{ title: 'Build a list' }} />
      <Stack.Screen name="pantry/index" options={{ title: 'Pantry' }} />
      <Stack.Screen name="pantry/add" options={{ title: 'Add to the pantry' }} />
      <Stack.Screen name="pantry/scan" options={{ title: 'Scan a barcode' }} />
      <Stack.Screen
        name="cook/[id]"
        options={{ headerShown: false, presentation: 'fullScreenModal' }}
      />
    </Stack>
  );
}

function ConfigError() {
  return (
    <View className="flex-1 items-center justify-center bg-white p-8 dark:bg-neutral-950">
      <Text className="text-center text-base font-semibold text-neutral-900 dark:text-neutral-50">
        Missing Clerk key
      </Text>
      <Text className="mt-2 text-center text-sm text-neutral-500 dark:text-neutral-400">
        EXPO_PUBLIC_API_URL is set, but EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is not. The API needs a
        signed-in user, so both must be present.
      </Text>
    </View>
  );
}
