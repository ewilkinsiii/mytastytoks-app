import { useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { TogglePill } from '@/components/pill';
import { RecipeCard } from '@/components/recipe-card';
import { useAsync } from '@/hooks/use-async';
import { listCategories, searchRecipes } from '@/lib/content';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | undefined>();

  const categories = useAsync(listCategories, []);
  const results = useAsync(() => searchRecipes(query, tag), [query, tag]);

  const list = results.data ?? [];

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <View style={{ paddingTop: insets.top + 8 }} className="px-4 pb-2">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search recipes or ingredients"
          placeholderTextColor="#9CA3AF"
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel="Search recipes"
          className="rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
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
      </View>

      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          results.loading ? undefined : (
            <EmptyState
              glyph="🔍"
              title="Nothing matched"
              body="Try a different ingredient, or clear the filter above."
            />
          )
        }
        ListHeaderComponent={
          list.length > 0 ? (
            <Text className="mb-4 text-xs uppercase tracking-wide text-neutral-400">
              {list.length} {list.length === 1 ? 'result' : 'results'}
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}
