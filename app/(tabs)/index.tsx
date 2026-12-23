import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RecipeCard } from '@/components/recipe-card';
import { useAsync } from '@/hooks/use-async';
import { listRecipes, USING_SAMPLE_CONTENT } from '@/lib/content';

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const { data, loading, error } = useAsync(listRecipes, []);

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <FlatList
        data={data ?? []}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: 24,
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="mb-6">
            <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
              MyTastyToks
            </Text>
            <Text className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {loading ? 'Loading…' : `${data?.length ?? 0} ${data?.length === 1 ? 'recipe' : 'recipes'}`}
            </Text>
            {USING_SAMPLE_CONTENT ? <SampleContentNotice /> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator className="mt-20" />
          ) : (
            <Text className="mt-20 text-center text-neutral-500">
              {error ? `Could not load recipes: ${error.message}` : 'No recipes yet.'}
            </Text>
          )
        }
      />
    </View>
  );
}

function SampleContentNotice() {
  return (
    <View className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950">
      <Text className="text-xs text-amber-900 dark:text-amber-200">
        Showing sample recipes. Set EXPO_PUBLIC_API_URL to load your own content.
      </Text>
    </View>
  );
}
