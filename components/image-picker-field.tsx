import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { pickRecipeImage, type PickedImage } from '@/lib/image';

/**
 * Picks a recipe photo. `existingUrl` is whatever the recipe already has, so
 * editing shows the current picture until a new one is chosen.
 */
export function ImagePickerField({
  value,
  existingUrl,
  onChange,
}: {
  value: PickedImage | null;
  existingUrl?: string;
  onChange: (image: PickedImage | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = value?.uri ?? existingUrl;

  async function pick() {
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      const picked = await pickRecipeImage();
      if (picked) onChange(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open your photos.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="mt-4">
      <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
        Picture (optional)
      </Text>

      {preview ? (
        <View>
          <Image
            source={{ uri: preview }}
            style={{ width: '100%', height: 180, borderRadius: 16 }}
            contentFit="cover"
            transition={150}
          />
          <View className="mt-2 flex-row gap-2">
            <Pressable
              onPress={pick}
              disabled={busy}
              accessibilityRole="button"
              className="rounded-full bg-neutral-100 px-4 py-2 active:opacity-70 dark:bg-neutral-800">
              <Text className="text-sm font-medium text-brand">Change</Text>
            </Pressable>

            {value ? (
              <Pressable
                onPress={() => onChange(null)}
                accessibilityRole="button"
                className="rounded-full bg-neutral-100 px-4 py-2 active:opacity-70 dark:bg-neutral-800">
                <Text className="text-sm font-medium text-neutral-500">Undo</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <Pressable
          onPress={pick}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Add a picture"
          className="h-32 items-center justify-center rounded-2xl border border-dashed border-neutral-300 active:opacity-70 dark:border-neutral-700">
          {busy ? (
            <ActivityIndicator />
          ) : (
            <>
              <Ionicons name="image-outline" size={26} style={{ color: '#9CA3AF' }} />
              <Text className="mt-2 text-sm text-neutral-500">Add a picture</Text>
              <Text className="mt-0.5 text-xs text-neutral-400">JPEG, PNG, GIF or WebP · 5 MB max</Text>
            </>
          )}
        </Pressable>
      )}

      {error ? (
        <Text className="mt-2 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
