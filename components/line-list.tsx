import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, TextInput, View } from 'react-native';

/**
 * A growing list of single-line entries, used for ingredients and steps.
 * The API stores both as plain string arrays, so that is what this produces.
 */
export function LineList({
  label,
  values,
  onChange,
  placeholder,
  addLabel,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  addLabel: string;
}) {
  function setAt(i: number, text: string) {
    const next = [...values];
    next[i] = text;
    onChange(next);
  }

  function removeAt(i: number) {
    onChange(values.length === 1 ? [''] : values.filter((_, j) => j !== i));
  }

  return (
    <View className="mt-4">
      <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {label}
      </Text>

      {values.map((value, i) => (
        <View key={i} className="mb-2 flex-row items-center gap-2">
          <Text className="w-5 text-right text-xs text-neutral-400">{i + 1}</Text>
          <TextInput
            value={value}
            onChangeText={(t) => setAt(i, t)}
            placeholder={placeholder}
            placeholderTextColor="#9CA3AF"
            multiline
            accessibilityLabel={`${label} ${i + 1}`}
            className="flex-1 rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
          />
          <Pressable
            onPress={() => removeAt(i)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${label} ${i + 1}`}>
            <Ionicons name="close-circle" size={22} style={{ color: '#9CA3AF' }} />
          </Pressable>
        </View>
      ))}

      <Pressable
        onPress={() => onChange([...values, ''])}
        accessibilityRole="button"
        className="mt-1 self-start rounded-full bg-neutral-100 px-4 py-2 active:opacity-70 dark:bg-neutral-800">
        <Text className="text-sm font-medium text-brand">{addLabel}</Text>
      </Pressable>
    </View>
  );
}
