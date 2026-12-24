import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { useAsync } from '@/hooks/use-async';
import { listMeals, USING_SAMPLE_CONTENT } from '@/lib/content';
import type { Meal } from '@/lib/types';

/** A meal is a menu: several recipes served together. */
export default function MealsScreen() {
  const insets = useSafeAreaInsets();
  const [refresh, setRefresh] = useState(0);

  // Meals change on screens this one pushed to, so re-read on return.
  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const { data, loading, error } = useAsync(
    () => (USING_SAMPLE_CONTENT ? Promise.resolve([] as Meal[]) : listMeals()),
    [refresh],
  );

  const meals = data ?? [];

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <FlatList
        data={meals}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MealCard meal={item} />}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="mb-6">
            <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Meals</Text>
            <Text className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Recipes grouped into a menu
            </Text>

            <Link href="/meal/new" asChild>
              <Pressable
                accessibilityRole="button"
                className="mt-4 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-3.5 active:opacity-80">
                <Ionicons name="add" size={18} style={{ color: '#fff' }} />
                <Text className="text-base font-semibold text-white">New meal</Text>
              </Pressable>
            </Link>
          </View>
        }
        ListEmptyComponent={
          loading ? undefined : USING_SAMPLE_CONTENT ? (
            <EmptyState
              glyph="🍽️"
              title="Meals need an account"
              body="Sign in with your MyTastyToks account to plan meals."
            />
          ) : error ? (
            <EmptyState glyph="⚠️" title="Could not load your meals" body={error.message} />
          ) : (
            <EmptyState
              glyph="🍽️"
              title="No meals yet"
              body="Group a few recipes into a menu — a Sunday roast, a dinner party, a week of lunches."
            />
          )
        }
      />
    </View>
  );
}

function MealCard({ meal }: { meal: Meal }) {
  const count = meal.recipes.length;

  return (
    <Link href={{ pathname: '/meal/[id]', params: { id: meal.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        className="mb-3 rounded-2xl border border-neutral-200 p-4 active:opacity-70 dark:border-neutral-800">
        <View className="flex-row items-start justify-between">
          <Text className="flex-1 pr-3 text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            {meal.title}
          </Text>
          <Text className="text-xs text-neutral-400">
            {count} {count === 1 ? 'recipe' : 'recipes'}
          </Text>
        </View>

        {meal.description ? (
          <Text className="mt-1 text-sm text-neutral-500 dark:text-neutral-400" numberOfLines={2}>
            {meal.description}
          </Text>
        ) : null}

        {count > 0 ? (
          <Text className="mt-2 text-xs text-neutral-400" numberOfLines={2}>
            {meal.recipes.map((r) => r.title).join(' · ')}
          </Text>
        ) : (
          <Text className="mt-2 text-xs text-neutral-400">No recipes added yet</Text>
        )}
      </Pressable>
    </Link>
  );
}
