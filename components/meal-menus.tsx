import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { useAsync } from '@/hooks/use-async';
import { listMeals, USING_SAMPLE_CONTENT } from '@/lib/content';
import type { Meal } from '@/lib/types';

/** Menus: recipes grouped together, with no date attached. */
export function MealMenus() {
  const [refresh, setRefresh] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefresh((n) => n + 1);
    }, []),
  );

  const { data, loading, error } = useAsync(
    () => (USING_SAMPLE_CONTENT ? Promise.resolve([] as Meal[]) : listMeals()),
    [refresh],
  );

  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(m) => m.id}
      renderItem={({ item }) => <MealCard meal={item} />}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <Link href="/meal/new" asChild>
          <Pressable
            accessibilityRole="button"
            className="mb-4 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-3.5 active:opacity-80">
            <Ionicons name="add" size={18} style={{ color: '#fff' }} />
            <Text className="text-base font-semibold text-white">New menu</Text>
          </Pressable>
        </Link>
      }
      ListEmptyComponent={
        loading ? undefined : USING_SAMPLE_CONTENT ? (
          <EmptyState
            glyph="🍽️"
            title="Menus need an account"
            body="Sign in with your MyTastyToks account to plan meals."
          />
        ) : error ? (
          <EmptyState glyph="⚠️" title="Could not load your menus" body={error.message} />
        ) : (
          <EmptyState
            glyph="🍽️"
            title="No menus yet"
            body="Group a few recipes together — a Sunday roast, a dinner party, a week of lunches."
          />
        )
      }
    />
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
