import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { RecipeCard } from '@/components/recipe-card';
import { USING_SAMPLE_CONTENT } from '@/lib/content';
import { useSavedRecipes } from '@/lib/saved';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { recipes, loading: busy, error } = useSavedRecipes();

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <FlatList
        data={recipes}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text className="mb-6 text-3xl font-bold text-neutral-900 dark:text-neutral-50">
            Saved
          </Text>
        }
        ListEmptyComponent={
          busy ? undefined : error ? (
            <EmptyState glyph="⚠️" title="Could not load your bookmarks" body={error.message} />
          ) : (
            <EmptyState
              glyph="🔖"
              title="Nothing saved yet"
              body={
                USING_SAMPLE_CONTENT
                  ? 'Tap the bookmark on any recipe and it will wait for you here.'
                  : 'Bookmark a recipe here or on the website and it shows up in both.'
              }
            />
          )
        }
      />
    </View>
  );
}
