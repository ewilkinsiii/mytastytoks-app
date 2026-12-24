import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { RecipeThumb } from '@/components/recipe-thumb';
import { useAsync } from '@/hooks/use-async';
import { addRecipeToMeal, getMeal, searchRecipes } from '@/lib/content';
import type { Recipe } from '@/lib/types';

/** Picks one of the user's recipes to add to a meal. */
export default function AddRecipeToMealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const meal = useAsync(() => getMeal(id), [id]);
  const results = useAsync(() => searchRecipes(query), [query]);

  // Already in the meal: shown, but not addable twice.
  const present = new Set((meal.data?.recipes ?? []).map((r) => r.id));

  async function add(recipe: Recipe) {
    if (adding) return;
    setAdding(recipe.id);
    setError(null);

    try {
      await addRecipeToMeal(id, recipe.id, meal.data?.recipes.length ?? 0);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that recipe.');
      setAdding(null);
    }
  }

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Add a recipe' }} />

      <View className="px-4 pb-2 pt-3">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search your recipes"
          placeholderTextColor="#9CA3AF"
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Search your recipes"
          className="rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
        />
        {error ? (
          <Text className="mt-2 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>

      <FlatList
        data={results.data ?? []}
        keyExtractor={(r) => r.id}
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const already = present.has(item.id);

          return (
            <Pressable
              onPress={() => !already && add(item)}
              disabled={already || adding !== null}
              accessibilityRole="button"
              accessibilityLabel={already ? `${item.title}, already in this meal` : `Add ${item.title}`}
              className={`mb-3 flex-row items-center gap-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800 ${
                already ? 'opacity-40' : 'active:opacity-70'
              }`}>
              <View style={{ width: 56 }}>
                <RecipeThumb recipe={item} height={56} />
              </View>

              <View className="flex-1">
                <Text
                  className="text-base font-medium text-neutral-900 dark:text-neutral-50"
                  numberOfLines={1}>
                  {item.title}
                </Text>
                <Text className="text-xs text-neutral-400">
                  {already ? 'Already in this meal' : item.minutes ? `${item.minutes} min` : ' '}
                </Text>
              </View>

              {adding === item.id ? (
                <ActivityIndicator />
              ) : already ? (
                <Ionicons name="checkmark-circle" size={22} style={{ color: '#22C55E' }} />
              ) : (
                <Ionicons name="add-circle-outline" size={22} style={{ color: '#E2562B' }} />
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          results.loading ? undefined : (
            <EmptyState
              glyph="🔍"
              title="Nothing to add"
              body={query ? 'No recipe matched that.' : 'Add some recipes first.'}
            />
          )
        }
      />
    </View>
  );
}
