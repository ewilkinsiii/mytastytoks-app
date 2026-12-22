import { Text, View } from 'react-native';

export function EmptyState({ glyph, title, body }: { glyph: string; title: string; body: string }) {
  return (
    <View className="items-center justify-center px-10 py-20">
      <Text className="text-5xl">{glyph}</Text>
      <Text className="mt-4 text-center text-lg font-semibold text-neutral-900 dark:text-neutral-50">
        {title}
      </Text>
      <Text className="mt-1 text-center text-sm text-neutral-500 dark:text-neutral-400">{body}</Text>
    </View>
  );
}
