import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '@/components/field';
import { LineList } from '@/components/line-list';
import { TogglePill } from '@/components/pill';
import {
  ApiError,
  CATEGORIES,
  createRecipe,
  extractRecipeFromTikTok,
  USING_SAMPLE_CONTENT,
  type CategorySlug,
} from '@/lib/content';
import { bumpContent } from '@/lib/revalidate';
import type { Difficulty } from '@/lib/types';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export default function AddScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'tiktok' | 'manual'>('tiktok');

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white dark:bg-neutral-950">
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, padding: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">Add a recipe</Text>

        <View className="mt-4 flex-row gap-2">
          <TogglePill
            label="From TikTok"
            glyph="🎬"
            active={mode === 'tiktok'}
            onPress={() => setMode('tiktok')}
          />
          <TogglePill
            label="Type it in"
            glyph="✍️"
            active={mode === 'manual'}
            onPress={() => setMode('manual')}
          />
        </View>

        {USING_SAMPLE_CONTENT ? (
          <View className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950">
            <Text className="text-xs text-amber-900 dark:text-amber-200">
              Running on sample recipes. Adding needs EXPO_PUBLIC_API_URL set and a signed-in
              account.
            </Text>
          </View>
        ) : null}

        {mode === 'tiktok' ? <TikTokForm /> : <ManualForm />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TikTokForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<CategorySlug | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy || !url.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const recipe = await extractRecipeFromTikTok(url, category);
      bumpContent();
      setUrl('');
      router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
    } catch (e) {
      setError(describe(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Field
        label="TikTok link"
        value={url}
        onChangeText={setUrl}
        placeholder="https://www.tiktok.com/@someone/video/..."
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        hint="A share link works too. The video needs to actually show or describe a recipe."
      />

      <CategoryPicker
        value={category}
        onChange={setCategory}
        label="Category (optional)"
        hint="Leave it off and the AI picks one."
      />

      <Submit
        label="Extract recipe"
        busyLabel="Watching the video…"
        busy={busy}
        disabled={!url.trim()}
        onPress={submit}
      />

      {busy ? (
        <Text className="mt-3 text-center text-xs text-neutral-400">
          This takes a while. The server downloads and transcribes the video before the AI reads it.
        </Text>
      ) : null}

      <ErrorText error={error} />
    </View>
  );
}

function ManualForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategorySlug | undefined>();
  const [difficulty, setDifficulty] = useState<Difficulty | undefined>();
  const [cookTime, setCookTime] = useState('');
  const [servings, setServings] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [instructions, setInstructions] = useState<string[]>(['']);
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
      const recipe = await createRecipe({
        title,
        description,
        category,
        ingredients: cleanIngredients,
        instructions: cleanInstructions,
        cookTime: Number(cookTime) || undefined,
        servings: Number(servings) || undefined,
        difficulty,
      });
      bumpContent();
      router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
    } catch (e) {
      setError(describe(e));
    } finally {
      setBusy(false);
    }
  }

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

      <CategoryPicker value={category} onChange={setCategory} label="Category" />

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

      <Submit
        label="Save recipe"
        busyLabel="Saving…"
        busy={busy}
        disabled={!ready}
        onPress={submit}
      />

      {!ready ? (
        <Text className="mt-3 text-center text-xs text-neutral-400">
          A title, a category, one ingredient and one step are required.
        </Text>
      ) : null}

      <ErrorText error={error} />
    </View>
  );
}

function CategoryPicker({
  value,
  onChange,
  label,
  hint,
}: {
  value: CategorySlug | undefined;
  onChange: (v: CategorySlug | undefined) => void;
  label: string;
  hint?: string;
}) {
  return (
    <View className="mt-4">
      <Text className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <TogglePill
            key={c}
            label={c}
            active={value === c}
            onPress={() => onChange(value === c ? undefined : c)}
          />
        ))}
      </View>
      {hint ? <Text className="mt-1 text-xs text-neutral-400">{hint}</Text> : null}
    </View>
  );
}

function Submit({
  label,
  busyLabel,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const off = busy || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      className={`mt-6 flex-row items-center justify-center gap-2 rounded-xl bg-brand py-4 ${
        off ? 'opacity-40' : 'active:opacity-80'
      }`}>
      {busy ? <ActivityIndicator color="#fff" /> : null}
      <Text className="text-base font-semibold text-white">{busy ? busyLabel : label}</Text>
    </Pressable>
  );
}

function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Text className="mt-3 text-sm text-red-600 dark:text-red-400" accessibilityRole="alert">
      {error}
    </Text>
  );
}

/** Turns the API's own error codes into something worth reading. */
function describe(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'INSUFFICIENT_TOKENS') {
      return 'You have used this month\u2019s 300 AI extraction tokens. Type the recipe in instead, or wait for the reset.';
    }
    if (e.code === 'INSUFFICIENT_RECIPE_CONTENT') {
      return 'That video did not have enough of a recipe in it to extract. Try one that lists ingredients or steps.';
    }
    return e.message;
  }
  return e instanceof Error ? e.message : 'Something went wrong.';
}
