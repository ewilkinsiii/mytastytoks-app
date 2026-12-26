import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Field } from '@/components/field';
import { ImagePickerField } from '@/components/image-picker-field';
import { LineList } from '@/components/line-list';
import { TogglePill } from '@/components/pill';
import { CATEGORIES, ingredientToLine, type CategorySlug, type NewRecipeInput } from '@/lib/content';
import type { PickedImage } from '@/lib/image';
import type { Difficulty, Recipe } from '@/lib/types';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * The recipe form, shared by Add and Edit.
 *
 * `initial` prefills it for editing. On submit it hands back a complete
 * NewRecipeInput; the caller decides whether that becomes a POST or a PATCH.
 */
export function RecipeForm({
  initial,
  submitLabel,
  busyLabel,
  onSubmit,
}: {
  initial?: Recipe;
  submitLabel: string;
  busyLabel: string;
  onSubmit: (values: NewRecipeInput, image: PickedImage | null) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.blurb ?? '');
  const [category, setCategory] = useState<CategorySlug | undefined>(
    (CATEGORIES as readonly string[]).includes(initial?.tags[0] ?? '')
      ? (initial?.tags[0] as CategorySlug)
      : undefined,
  );
  const [difficulty, setDifficulty] = useState<Difficulty | undefined>(initial?.difficulty);
  const [cookTime, setCookTime] = useState(initial?.minutes ? String(initial.minutes) : '');
  const [servings, setServings] = useState(initial?.servings ? String(initial.servings) : '');
  const [ingredients, setIngredients] = useState<string[]>(
    initial?.ingredients.length ? initial.ingredients.map(ingredientToLine) : [''],
  );
  const [instructions, setInstructions] = useState<string[]>(
    initial?.steps.length ? initial.steps.map((s) => s.text) : [''],
  );
  const [image, setImage] = useState<PickedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanIngredients = ingredients.map((v) => v.trim()).filter(Boolean);
  const cleanInstructions = instructions.map((v) => v.trim()).filter(Boolean);
  const ready =
    title.trim().length > 0 &&
    Boolean(category) &&
    cleanIngredients.length > 0 &&
    cleanInstructions.length > 0;

  async function submit() {
    if (busy || !ready || !category) return;
    setBusy(true);
    setError(null);

    try {
      await onSubmit(
        {
          title,
          description,
          category,
          ingredients: cleanIngredients,
          instructions: cleanInstructions,
          cookTime: Number(cookTime) || undefined,
          servings: Number(servings) || undefined,
          difficulty,
        },
        image,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const off = busy || !ready;

  return (
    <View>
      <Field label="Title" value={title} onChangeText={setTitle} placeholder="Garlic butter noodles" />
      <Field
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="One line on what makes it good"
        multiline
      />

      <ImagePickerField value={image} existingUrl={initial?.imageUrl} onChange={setImage} />

      <View className="mt-4">
        <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Category
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <TogglePill
              key={c}
              label={c}
              active={category === c}
              onPress={() => setCategory(category === c ? undefined : c)}
            />
          ))}
        </View>
      </View>

      <View className="mt-4 flex-row gap-3">
        <View className="flex-1">
          <Field
            label="Cook time (min)"
            value={cookTime}
            onChangeText={setCookTime}
            placeholder="25"
            keyboardType="number-pad"
          />
        </View>
        <View className="flex-1">
          <Field
            label="Servings"
            value={servings}
            onChangeText={setServings}
            placeholder="4"
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View className="mt-4">
        <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Difficulty (optional)
        </Text>
        <View className="flex-row gap-2">
          {DIFFICULTIES.map((d) => (
            <TogglePill
              key={d}
              label={d}
              active={difficulty === d}
              onPress={() => setDifficulty(difficulty === d ? undefined : d)}
            />
          ))}
        </View>
      </View>

      <LineList
        label="Ingredients"
        values={ingredients}
        onChange={setIngredients}
        placeholder="200 g plain flour"
        addLabel="+ Add ingredient"
      />

      <LineList
        label="Method"
        values={instructions}
        onChange={setInstructions}
        placeholder="Describe one step"
        addLabel="+ Add step"
      />

      <Pressable
        onPress={submit}
        disabled={off}
        accessibilityRole="button"
        className={`mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
          off ? 'opacity-40' : 'active:opacity-80'
        }`}>
        {busy ? <ActivityIndicator color="#fff" /> : null}
        <Text className="text-base font-semibold text-white">{busy ? busyLabel : submitLabel}</Text>
      </Pressable>

      {!ready ? (
        <Text className="mt-3 text-center text-xs text-neutral-400">
          A title, a category, one ingredient and one step are required.
        </Text>
      ) : null}

      {error ? (
        <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
