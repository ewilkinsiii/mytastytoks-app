import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { RecipeForm } from '@/components/recipe-form';
import { useAsync } from '@/hooks/use-async';
import { deleteRecipe, getRecipe, updateRecipe } from '@/lib/content';
import { bumpContent } from '@/lib/revalidate';

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: recipe, loading, error } = useAsync(() => getRecipe(id), [id]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <Stack.Screen options={{ title: 'Edit' }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-8 dark:bg-neutral-950">
        <Stack.Screen options={{ title: 'Edit' }} />
        <Text className="text-center text-neutral-500">
          {error ? error.message : 'That recipe could not be found.'}
        </Text>
      </View>
    );
  }

  async function confirmDelete() {
    const yes = await ask(
      'Delete this recipe?',
      'It will be removed from your recipes for good.',
      'Delete',
      'Cancel',
    );
    if (!yes) return;

    try {
      await deleteRecipe(id);
      bumpContent();
      // Back past the recipe screen, which no longer has anything to show.
      router.dismissTo('/');
    } catch (e) {
      Alert.alert('Could not delete', e instanceof Error ? e.message : 'Please try again.');
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Edit recipe' }} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <RecipeForm
          initial={recipe}
          submitLabel="Save changes"
          busyLabel="Saving…"
          onSubmit={async (values, image) => {
            await updateRecipe(id, values, image ?? undefined);
            bumpContent();
            router.back();
          }}
        />

        <Pressable
          onPress={confirmDelete}
          accessibilityRole="button"
          className="mt-8 items-center rounded-xl border border-red-300 py-3.5 active:opacity-70 dark:border-red-900">
          <Text className="text-base font-medium text-red-600 dark:text-red-400">
            Delete recipe
          </Text>
        </Pressable>

        <Text className="mt-3 text-center text-xs text-neutral-400">
          Clearing a field leaves the old value: the API ignores empty fields rather than blanking
          them.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Alert.alert is a no-op on React Native Web, so fall back to window.confirm. */
function ask(title: string, body: string, confirmText: string, cancelText: string) {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`));
  }
  return new Promise<boolean>((resolve) => {
    Alert.alert(title, body, [
      { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
