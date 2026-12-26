import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Field } from '@/components/field';
import { TogglePill } from '@/components/pill';
import { RecipeThumb } from '@/components/recipe-thumb';
import { useAsync } from '@/hooks/use-async';
import { addCalendarEntry, listMeals, MEAL_TYPES, searchRecipes } from '@/lib/content';
import { longDate } from '@/lib/dates';
import type { Meal, MealType, Recipe } from '@/lib/types';

type Choice = { kind: 'recipe'; recipe: Recipe } | { kind: 'meal'; meal: Meal };

export default function PlanDayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();

  const [mealType, setMealType] = useState<MealType>('dinner');
  const [source, setSource] = useState<'recipe' | 'menu'>('recipe');
  const [query, setQuery] = useState('');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [servings, setServings] = useState('2');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recipes = useAsync(() => searchRecipes(query), [query, source]);
  const meals = useAsync(listMeals, [source]);

  async function submit() {
    if (busy || !choice) return;
    setBusy(true);
    setError(null);

    try {
      await addCalendarEntry({
        date,
        mealType,
        servings: Number(servings) || 1,
        notes,
        // The schema refuses an entry with neither, and ignores the other.
        ...(choice.kind === 'recipe'
          ? { recipeId: choice.recipe.id }
          : { mealId: choice.meal.id }),
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that to the plan.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Plan a meal' }} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Text className="text-xl font-bold text-neutral-900 dark:text-neutral-50">
          {longDate(date)}
        </Text>

        <Label>Meal</Label>
        <View className="flex-row flex-wrap gap-2">
          {MEAL_TYPES.map((t) => (
            <TogglePill key={t} label={t} active={mealType === t} onPress={() => setMealType(t)} />
          ))}
        </View>

        <Label>What are you having?</Label>
        <View className="flex-row gap-2">
          <TogglePill
            label="A recipe"
            active={source === 'recipe'}
            onPress={() => {
              setSource('recipe');
              setChoice(null);
            }}
          />
          <TogglePill
            label="A menu"
            active={source === 'menu'}
            onPress={() => {
              setSource('menu');
              setChoice(null);
            }}
          />
        </View>

        {source === 'recipe' ? (
          <>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search your recipes"
              placeholderTextColor="#9CA3AF"
              autoCorrect={false}
              clearButtonMode="while-editing"
              accessibilityLabel="Search your recipes"
              className="mt-3 rounded-xl bg-neutral-100 px-4 py-3 text-base text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50"
            />

            <View className="mt-3">
              {(recipes.data ?? []).slice(0, 8).map((r) => (
                <PickRow
                  key={r.id}
                  title={r.title}
                  subtitle={r.minutes ? `${r.minutes} min` : undefined}
                  selected={choice?.kind === 'recipe' && choice.recipe.id === r.id}
                  onPress={() => setChoice({ kind: 'recipe', recipe: r })}
                  thumb={<RecipeThumb recipe={r} height={44} />}
                />
              ))}
              {!recipes.loading && (recipes.data ?? []).length === 0 ? (
                <Text className="py-4 text-center text-sm text-neutral-400">
                  No recipe matched that.
                </Text>
              ) : null}
            </View>
          </>
        ) : (
          <View className="mt-3">
            {(meals.data ?? []).map((m) => (
              <PickRow
                key={m.id}
                title={m.title}
                subtitle={`${m.recipes.length} ${m.recipes.length === 1 ? 'recipe' : 'recipes'}`}
                selected={choice?.kind === 'meal' && choice.meal.id === m.id}
                onPress={() => setChoice({ kind: 'meal', meal: m })}
              />
            ))}
            {!meals.loading && (meals.data ?? []).length === 0 ? (
              <Text className="py-4 text-center text-sm text-neutral-400">
                You have no menus yet.
              </Text>
            ) : null}
          </View>
        )}

        <View className="mt-2">
          <Field
            label="Servings"
            value={servings}
            onChangeText={setServings}
            keyboardType="number-pad"
            placeholder="2"
          />
          <Field
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Prep the night before"
            multiline
          />
        </View>

        <Pressable
          onPress={submit}
          disabled={!choice || busy}
          accessibilityRole="button"
          className={`mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
            !choice || busy ? 'opacity-40' : 'active:opacity-80'
          }`}>
          {busy ? <ActivityIndicator color="#fff" /> : null}
          <Text className="text-base font-semibold text-white">
            {busy ? 'Adding…' : 'Add to the plan'}
          </Text>
        </Pressable>

        {!choice ? (
          <Text className="mt-3 text-center text-xs text-neutral-400">
            Pick a recipe or a menu first.
          </Text>
        ) : null}

        {error ? (
          <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-1.5 mt-6 text-sm font-medium text-neutral-700 dark:text-neutral-300">
      {children}
    </Text>
  );
}

function PickRow({
  title,
  subtitle,
  selected,
  onPress,
  thumb,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  thumb?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`mb-2 flex-row items-center gap-3 rounded-xl border p-2.5 active:opacity-70 ${
        selected ? 'border-brand bg-orange-50 dark:bg-neutral-900' : 'border-neutral-200 dark:border-neutral-800'
      }`}>
      {thumb ? <View style={{ width: 44 }}>{thumb}</View> : null}

      <View className="flex-1">
        <Text className="text-sm font-medium text-neutral-900 dark:text-neutral-50" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text className="text-xs text-neutral-400">{subtitle}</Text> : null}
      </View>

      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={20}
        style={{ color: selected ? '#E2562B' : '#D1D5DB' }}
      />
    </Pressable>
  );
}
