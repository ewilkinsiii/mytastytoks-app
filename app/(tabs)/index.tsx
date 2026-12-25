import { useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { TogglePill } from '@/components/pill';
import { RecipeCard } from '@/components/recipe-card';
import { useAsync } from '@/hooks/use-async';
import { listCategories, searchRecipes, USING_SAMPLE_CONTENT } from '@/lib/content';
import { useContentVersion } from '@/lib/revalidate';

/**
 * The home screen: the user's own recipes, searchable.
 *
 * There is no separate feed. Every recipe route returns only the signed-in
 * user's recipes, so a feed and a search screen would show the same list.
 */
export default function RecipesScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | undefined>();
  const version = useContentVersion();

  const categories = useAsync(listCategories, [version]);
  const results = useAsync(() => searchRecipes(query, tag), [query, tag, version]);

  const list = results.data ?? [];
  const filtering = Boolean(query.trim() || tag);

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <View style={{ paddingTop: insets.top + 8 }} className="px-4 pb-2">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          MyTastyToks
        </Text>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search your recipes or ingredients"
          placeholderTextColor="#9CA3AF"
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel="Search recipes"
          testID="recipes-search"
          className="mt-4 rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
          contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
          {(categories.data ?? []).map((c) => (
            <TogglePill
              key={c.slug}
              label={c.label}
              glyph={c.glyph}
              active={tag === c.slug}
              onPress={() => setTag(tag === c.slug ? undefined : c.slug)}
            />
          ))}
        </ScrollView>

        {USING_SAMPLE_CONTENT ? <SampleContentNotice /> : null}
      </View>

      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          list.length > 0 ? (
            <Text className="mb-4 text-xs uppercase tracking-wide text-neutral-400">
              {list.length} {list.length === 1 ? 'recipe' : 'recipes'}
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          results.loading ? undefined : results.error ? (
            <EmptyState
              glyph="⚠️"
              title="Could not load your recipes"
              body={results.error.message}
            />
          ) : filtering ? (
            <EmptyState
              glyph="🔍"
              title="Nothing matched"
              body="Try a different ingredient, or clear the filter above."
            />
          ) : (
            <EmptyState
              glyph="🍳"
              title="No recipes yet"
              body="Add one from a TikTok link, or type it in yourself, on the Add tab."
            />
          )
        }
      />
    </View>
  );
}

function SampleContentNotice() {
  return (
    <View className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950">
      <Text className="text-xs text-amber-900 dark:text-amber-200">
        Showing sample recipes. Set EXPO_PUBLIC_API_URL to load your own content.
      </Text>
    </View>
  );
}
