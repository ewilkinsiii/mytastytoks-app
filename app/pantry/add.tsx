import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';

import { Field } from '@/components/field';
import { TogglePill } from '@/components/pill';
import { addPantryItem } from '@/lib/content';
import { categorise, SHOPPING_CATEGORIES, type ShoppingCategory } from '@/lib/shopping';

/**
 * Adds one pantry item.
 *
 * Reached either from the Pantry screen, empty, or from the scanner with
 * `ingredient`, `category` and `barcode` prefilled from the lookup.
 */
export default function AddPantryItemScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    ingredient?: string;
    category?: string;
    barcode?: string;
  }>();

  const [ingredient, setIngredient] = useState(params.ingredient ?? '');
  const [category, setCategory] = useState<ShoppingCategory>(safeCategory(params.category));
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState(params.barcode ? `Barcode ${params.barcode}` : '');
  const [isLow, setIsLow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = ingredient.trim().length > 0;

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);

    try {
      await addPantryItem({ ingredient, category, quantity, notes, isLow });
      router.replace('/pantry');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <Stack.Screen options={{ title: params.barcode ? 'Scanned item' : 'Add to the pantry' }} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {params.barcode ? (
          <Text className="mb-2 text-xs text-neutral-400">
            Found from barcode {params.barcode}. Correct anything that looks wrong.
          </Text>
        ) : null}

        <Field
          label="Item"
          testID="pantry-field-item"
          value={ingredient}
          onChangeText={setIngredient}
          placeholder="Plain flour"
          autoFocus={!params.ingredient}
          onBlur={() => {
            // Guess a shelf once, if the user has not chosen one themselves.
            if (!params.category && ingredient.trim()) setCategory(categorise(ingredient));
          }}
        />

        <Text className="mb-1.5 mt-4 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Category
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {SHOPPING_CATEGORIES.map((c) => (
            <TogglePill key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>

        <Field
          label="How much (optional)"
          testID="pantry-field-quantity"
          value={quantity}
          onChangeText={setQuantity}
          placeholder="500 g, 2 tins, half a bag"
        />
        <Field
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Top shelf, use by March"
          multiline
        />

        <View className="mt-4 flex-row items-center justify-between rounded-xl bg-neutral-100 px-4 py-3 dark:bg-neutral-900">
          <View className="flex-1 pr-4">
            <Text className="text-base text-neutral-900 dark:text-neutral-50">Running low</Text>
            <Text className="text-xs text-neutral-400">Flags it on the low-stock list</Text>
          </View>
          <Switch value={isLow} onValueChange={setIsLow} />
        </View>

        <Pressable
          onPress={submit}
          disabled={!ready || busy}
          accessibilityRole="button"
          testID="pantry-add-submit"
          className={`mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
            !ready || busy ? 'opacity-40' : 'active:opacity-80'
          }`}>
          {busy ? <ActivityIndicator color="#fff" /> : null}
          <Text className="text-base font-semibold text-white">
            {busy ? 'Adding…' : 'Add to the pantry'}
          </Text>
        </Pressable>

        {error ? (
          <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The lookup's category should already be one of these, but never trust it. */
function safeCategory(value: string | undefined): ShoppingCategory {
  return (SHOPPING_CATEGORIES as readonly string[]).includes(value ?? '')
    ? (value as ShoppingCategory)
    : 'other';
}
