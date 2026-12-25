/**
 * The shape of everything the app reads.
 *
 * This is the contract between the app and whatever ends up serving content.
 * Keep it stable: screens depend on these fields, nothing else.
 */

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Ingredient = {
  /** "200 g" | "2 tbsp" | "1" — the measured part, may be empty for "to taste". */
  quantity: string;
  /** "plain flour", "garlic cloves, crushed" */
  item: string;
};

export type Step = {
  /** One action. Keep it to a sentence or two: this is read while cooking. */
  text: string;
  /** Optional countdown offered on this step, in seconds. */
  timerSeconds?: number;
};

export type Recipe = {
  id: string;
  title: string;
  /** One line, shown under the title in the feed. */
  blurb: string;
  /** Lowercase slugs, e.g. ["dinner", "30-minutes", "vegetarian"]. */
  tags: string[];
  /** Total hands-on + waiting time, in minutes. Absent when the source has none. */
  minutes?: number;
  servings?: number;
  difficulty?: Difficulty;
  ingredients: Ingredient[];
  steps: Step[];
  /** Optional remote media. Absent until a real content source is wired up. */
  imageUrl?: string;
  videoUrl?: string;
};

export type Category = {
  slug: string;
  label: string;
  /** Emoji used as the category glyph; replace with artwork when you have it. */
  glyph: string;
};

/** A titled, ordered collection of recipes: a menu. */
export type Meal = {
  id: string;
  title: string;
  description?: string;
  recipes: Recipe[];
};

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert';

/** One scheduled slot in the planner. */
export type CalendarEntry = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  mealType: MealType;
  servings: number;
  notes?: string;
  /** Exactly one of these is set. */
  recipe?: Recipe;
  meal?: Meal;
};

export type ShoppingItem = {
  id: string;
  ingredient: string;
  quantity?: string;
  category: string;
  done: boolean;
};

export type PantryItem = {
  id: string;
  ingredient: string;
  category: string;
  quantity?: string;
  notes?: string;
  isLow: boolean;
};
