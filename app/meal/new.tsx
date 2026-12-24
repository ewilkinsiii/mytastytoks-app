import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
} from 'react-native';

import { Field } from '@/components/field';
import { createMeal } from '@/lib/content';

export default function NewMealScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = title.trim().length > 0;

  async function submit() {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);

    try {
      const meal = await createMeal(title, description);
      // Replace, so Back from the meal returns to the list rather than here.
      router.replace({ pathname: '/meal/[id]', params: { id: meal.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the meal.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'New meal' }} />

      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Field
          label="Name"
          value={title}
          onChangeText={setTitle}
          placeholder="Sunday roast"
          autoFocus
        />
        <Field
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          placeholder="What the meal is for, or who it feeds"
          multiline
        />

        <Pressable
          onPress={submit}
          disabled={!ready || busy}
          accessibilityRole="button"
          className={`mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
            !ready || busy ? 'opacity-40' : 'active:opacity-80'
          }`}>
          {busy ? <ActivityIndicator color="#fff" /> : null}
          <Text className="text-base font-semibold text-white">
            {busy ? 'Creating…' : 'Create meal'}
          </Text>
        </Pressable>

        <Text className="mt-3 text-center text-xs text-neutral-400">
          You add recipes to it on the next screen.
        </Text>

        {error ? (
          <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
