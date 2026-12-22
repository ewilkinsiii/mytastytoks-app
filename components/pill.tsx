import { Pressable, Text, View } from 'react-native';

export function Pill({ label, glyph }: { label: string; glyph?: string }) {
  return (
    <View className="rounded-full bg-neutral-100 px-3 py-1 dark:bg-neutral-800">
      <Text className="text-xs text-neutral-600 dark:text-neutral-300">
        {glyph ? `${glyph} ` : ''}
        {label}
      </Text>
    </View>
  );
}

export function TogglePill({
  label,
  glyph,
  active,
  onPress,
}: {
  label: string;
  glyph?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`rounded-full px-4 py-2 ${
        active ? 'bg-brand' : 'bg-neutral-100 dark:bg-neutral-800'
      }`}>
      <Text
        className={`text-sm font-medium ${
          active ? 'text-white' : 'text-neutral-700 dark:text-neutral-200'
        }`}>
        {glyph ? `${glyph} ` : ''}
        {label}
      </Text>
    </Pressable>
  );
}
