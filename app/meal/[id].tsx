import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { RecipeThumb } from '@/components/recipe-thumb';
import { useAsync } from '@/hooks/use-async';
import { deleteMeal, getMeal, removeRecipeFromMeal } from '@/lib/content';
import type { Recipe } from '@/lib/types';

export default function MealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [refresh, setRefresh] = useState(0);
  const [working, setWorking] = useState<string | null>(null);

  // Recipes are added on a screen pushed from here, so re-read on return.
  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const { data: meal, loading, error } = useAsync(() => getMeal(id), [id, refresh]);

  async function remove(recipe: Recipe) {
    const yes = await ask(
      'Remove from this meal?',
      `"${recipe.title}" stays in your recipes — it just leaves this meal.`,
      'Remove',
    );
    if (!yes) return;

    setWorking(recipe.id);
    try {
      await removeRecipeFromMeal(id, recipe.id);
      setRefresh((n) => n + 1);
    } catch (e) {
      Alert.alert('Could not remove it', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setWorking(null);
    }
  }

  async function removeMeal() {
    const yes = await ask(
      'Delete this meal?',
      'The recipes in it are not deleted, only the meal itself.',
      'Delete',
    );
    if (!yes) return;

    try {
      await deleteMeal(id);
      router.back();
    } catch (e) {
      Alert.alert('Could not delete it', e instanceof Error ? e.message : 'Please try again.');
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <Stack.Screen options={{ title: '' }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !meal) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-8 dark:bg-neutral-950">
        <Stack.Screen options={{ title: '' }} />
        <Text className="text-center text-neutral-500">
          {error ? error.message : 'That meal could not be found.'}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-neutral-950"
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: meal.title }} />

      <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">{meal.title}</Text>
      {meal.description ? (
        <Text className="mt-2 text-base text-neutral-500 dark:text-neutral-400">
          {meal.description}
        </Text>
      ) : null}

      <Link href={{ pathname: '/meal/add-recipe/[id]', params: { id } }} asChild>
        <Pressable
          accessibilityRole="button"
          className="mt-5 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-3.5 active:opacity-80">
          <Ionicons name="add" size={18} style={{ color: '#fff' }} />
          <Text className="text-base font-semibold text-white">Add a recipe</Text>
        </Pressable>
      </Link>

      <Text className="mb-2 mt-8 text-xs uppercase tracking-wide text-neutral-400">
        {meal.recipes.length} {meal.recipes.length === 1 ? 'recipe' : 'recipes'}
      </Text>

      {meal.recipes.length === 0 ? (
        <Text className="py-6 text-center text-sm text-neutral-400">
          Nothing in this meal yet.
        </Text>
      ) : (
        meal.recipes.map((recipe) => (
          <View
            key={recipe.id}
            className="mb-3 flex-row items-center gap-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800">
            <Link href={{ pathname: '/recipe/[id]', params: { id: recipe.id } }} asChild>
              <Pressable className="flex-1 flex-row items-center gap-3 active:opacity-70">
                <View style={{ width: 56 }}>
                  <RecipeThumb recipe={recipe} height={56} />
                </View>
                <View className="flex-1">
                  <Text
                    className="text-base font-medium text-neutral-900 dark:text-neutral-50"
                    numberOfLines={1}>
                    {recipe.title}
                  </Text>
                  <Text className="text-xs text-neutral-400">
                    {recipe.minutes ? `${recipe.minutes} min` : 'No time set'}
                  </Text>
                </View>
              </Pressable>
            </Link>

            <Pressable
              onPress={() => remove(recipe)}
              hitSlop={8}
              disabled={working === recipe.id}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${recipe.title} from this meal`}>
              {working === recipe.id ? (
                <ActivityIndicator />
              ) : (
                <Ionicons name="close-circle" size={22} style={{ color: '#9CA3AF' }} />
              )}
            </Pressable>
          </View>
        ))
      )}

      <Pressable
        onPress={removeMeal}
        accessibilityRole="button"
        className="mt-8 items-center rounded-xl border border-red-300 py-3.5 active:opacity-70 dark:border-red-900">
        <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete meal</Text>
      </Pressable>
    </ScrollView>
  );
}

/** Alert.alert is a no-op on React Native Web, so fall back to window.confirm. */
function ask(title: string, body: string, confirmText: string) {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`));
  }
  return new Promise<boolean>((resolve) => {
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
