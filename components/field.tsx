import { Text, TextInput, View, type TextInputProps } from 'react-native';

export function Field({
  label,
  hint,
  ...input
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View className="mt-4">
      <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {label}
      </Text>
      <TextInput
        placeholderTextColor="#9CA3AF"
        accessibilityLabel={label}
        {...input}
        className="rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
      />
      {hint ? <Text className="mt-1 text-xs text-neutral-400">{hint}</Text> : null}
    </View>
  );
}
