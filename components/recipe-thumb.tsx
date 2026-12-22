import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import type { Recipe } from '@/lib/types';

/**
 * Stands in for recipe photography until real images exist.
 *
 * Renders recipe.imageUrl when the content provides one, otherwise a colour
 * block derived from the id, so each recipe looks consistent between sessions
 * and nothing depends on the network.
 */
export function RecipeThumb({
  recipe,
  height = 180,
  rounded = true,
}: {
  recipe: Recipe;
  height?: number;
  rounded?: boolean;
}) {
  const radius = rounded ? 16 : 0;

  if (recipe.imageUrl) {
    return (
      <Image
        source={{ uri: recipe.imageUrl }}
        style={{ height, width: '100%', borderRadius: radius }}
        contentFit="cover"
        transition={200}
      />
    );
  }

  const hue = hashHue(recipe.id);

  return (
    <View
      style={{
        height,
        borderRadius: radius,
        backgroundColor: `hsl(${hue}, 62%, 88%)`,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: height / 3 }}>{glyphFor(recipe)}</Text>
    </View>
  );
}

function hashHue(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return h;
}

function glyphFor(recipe: Recipe) {
  if (recipe.tags.includes('baking')) return '🍞';
  if (recipe.tags.includes('breakfast')) return '🍳';
  if (recipe.tags.includes('side')) return '🥗';
  return '🍽️';
}
