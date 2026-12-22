import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';

import { useSaved } from '@/lib/saved';

const BRAND = '#E2562B';

export function SaveButton({ id, large = false }: { id: string; large?: boolean }) {
  const { saved, toggle } = useSaved(id);

  return (
    <Pressable
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved' : 'Save recipe'}
      accessibilityState={{ selected: saved }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        toggle();
      }}
      className={`items-center justify-center rounded-full bg-white/90 dark:bg-neutral-900/90 ${
        large ? 'h-12 w-12' : 'h-9 w-9'
      }`}>
      <Ionicons
        name={saved ? 'bookmark' : 'bookmark-outline'}
        size={large ? 24 : 19}
        color={saved ? BRAND : '#687076'}
      />
    </Pressable>
  );
}
