import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MealCalendar } from '@/components/meal-calendar';
import { MealMenus } from '@/components/meal-menus';
import { TogglePill } from '@/components/pill';

/**
 * Planning, in two views over the same idea.
 *
 * Calendar is recipes and menus scheduled against dates; Menus is the
 * groupings themselves, with no date. Kept on one tab because six tabs is
 * past what fits across an iPhone.
 */
export default function PlanScreen() {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<'calendar' | 'menus'>('calendar');

  return (
    <View className="flex-1 bg-white dark:bg-neutral-950">
      <View style={{ paddingTop: insets.top + 8 }} className="px-4 pb-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Meals</Text>

          <View className="flex-row items-center gap-5">
            <Link href="/pantry" asChild>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Pantry"
                testID="meals-pantry">
                <Ionicons name="file-tray-stacked-outline" size={24} style={{ color: '#E2562B' }} />
              </Pressable>
            </Link>

            <Link href="/shopping-list" asChild>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Shopping list"
              testID="meals-shopping-list">
              <Ionicons name="basket-outline" size={24} style={{ color: '#E2562B' }} />
              </Pressable>
            </Link>
          </View>
        </View>

        <View className="mt-3 flex-row gap-2">
          <TogglePill
            label="Calendar"
            glyph="🗓️"
            active={view === 'calendar'}
            onPress={() => setView('calendar')}
          />
          <TogglePill
            label="Menus"
            glyph="🍽️"
            active={view === 'menus'}
            onPress={() => setView('menus')}
          />
        </View>
      </View>

      {view === 'calendar' ? <MealCalendar /> : <MealMenus />}
    </View>
  );
}
