import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Pill } from '@/components/pill';
import { RecipeThumb } from '@/components/recipe-thumb';
import { SaveButton } from '@/components/save-button';
import type { Recipe } from '@/lib/types';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    // The save button is a SIBLING of the link, not a child of it. Nested inside,
    // its press bubbles up and opens the recipe instead of saving.
    <View className="mb-6">
      <Link href={{ pathname: '/recipe/[id]', params: { id: recipe.id } }} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            recipe.minutes ? `${recipe.title}. ${recipe.minutes} minutes.` : recipe.title
          }
          className="active:opacity-80">
          <RecipeThumb recipe={recipe} height={200} />

          <View className="mt-3 gap-1">
            <Text className="text-xl font-semibold text-neutral-900 dark:text-neutral-50">
              {recipe.title}
            </Text>
            <Text className="text-sm text-neutral-500 dark:text-neutral-400">{recipe.blurb}</Text>

            <View className="mt-2 flex-row flex-wrap gap-2">
              {recipe.minutes ? <Pill label={`${recipe.minutes} min`} glyph="⏱️" /> : null}
              {recipe.servings ? <Pill label={`Serves ${recipe.servings}`} /> : null}
              {recipe.tags.slice(0, 2).map((t) => (
                <Pill key={t} label={t.replace(/-/g, ' ')} />
              ))}
            </View>
          </View>
        </Pressable>
      </Link>

      <View className="absolute right-3 top-3">
        <SaveButton id={recipe.id} />
      </View>
    </View>
  );
}
