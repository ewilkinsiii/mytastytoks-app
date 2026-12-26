import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Pill } from '@/components/pill';
import { RecipeThumb } from '@/components/recipe-thumb';
import { SaveButton } from '@/components/save-button';
import { useAsync } from '@/hooks/use-async';
import { useContentVersion } from '@/lib/revalidate';
import { getRecipe } from '@/lib/content';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Depends on the content version so an edit elsewhere refetches this screen
  // instead of leaving it on the data it loaded when it mounted.
  const version = useContentVersion();
  const { data: recipe, loading } = useAsync(() => getRecipe(id), [id, version]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <ActivityIndicator />
      </View>
    );
  }

  if (!recipe) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-neutral-950">
        <Text className="text-neutral-500">That recipe could not be found.</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: recipe.title,
          headerBackTitle: 'Back',
          headerRight: () => (
            <View className="flex-row items-center gap-4">
              <Link
                href={{ pathname: '/recipe/edit/[id]', params: { id: recipe.id } }}
                accessibilityLabel="Edit recipe">
                <Text className="text-base text-brand">Edit</Text>
              </Link>
              <SaveButton id={recipe.id} />
            </View>
          ),
        }}
      />

      <ScrollView
        className="flex-1 bg-white dark:bg-neutral-950"
        contentContainerStyle={{ paddingBottom: 40 }}>
        <RecipeThumb recipe={recipe} height={260} rounded={false} />

        <View className="px-4 pt-5">
          <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">
            {recipe.title}
          </Text>
          <Text className="mt-1 text-base text-neutral-500 dark:text-neutral-400">
            {recipe.blurb}
          </Text>

          <View className="mt-4 flex-row flex-wrap gap-2">
            {recipe.minutes ? <Pill label={`${recipe.minutes} min`} glyph="⏱️" /> : null}
            {recipe.servings ? <Pill label={`Serves ${recipe.servings}`} /> : null}
            {recipe.difficulty ? <Pill label={recipe.difficulty} /> : null}
          </View>

          <Link href={{ pathname: '/cook/[id]', params: { id: recipe.id } }} asChild>
            <Pressable
              accessibilityRole="button"
              className="mt-6 items-center rounded-xl bg-brand py-4 active:opacity-80">
              <Text className="text-base font-semibold text-white">
                Start cooking · {recipe.steps.length} {recipe.steps.length === 1 ? 'step' : 'steps'}
              </Text>
            </Pressable>
          </Link>

          <Heading>Ingredients</Heading>
          {recipe.ingredients.map((ing, i) => (
            <View
              key={`${ing.item}-${i}`}
              className="flex-row border-b border-neutral-100 py-2.5 dark:border-neutral-800">
              <Text className="w-24 text-base font-medium text-neutral-900 dark:text-neutral-50">
                {ing.quantity || '—'}
              </Text>
              <Text className="flex-1 text-base text-neutral-600 dark:text-neutral-300">
                {ing.item}
              </Text>
            </View>
          ))}

          <Heading>Method</Heading>
          {recipe.steps.map((step, i) => (
            <View key={i} className="mb-5 flex-row">
              <Text className="w-8 text-base font-bold text-brand">{i + 1}</Text>
              <View className="flex-1">
                <Text className="text-base leading-6 text-neutral-800 dark:text-neutral-200">
                  {step.text}
                </Text>
                {step.timerSeconds ? (
                  <Text className="mt-1 text-xs text-neutral-400">
                    ⏱️ {Math.round(step.timerSeconds / 60)} min
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-2 mt-8 text-lg font-bold text-neutral-900 dark:text-neutral-50">
      {children}
    </Text>
  );
}
