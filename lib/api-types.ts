/**
 * The shape the TastyTok API actually returns.
 *
 * Mirrors the `recipes` table in DarkStarUD/tastytok (shared/schema.ts). Keep
 * this in step with that schema; lib/content.ts maps it to the app's own
 * Recipe type so screens never deal with two shapes.
 *
 * Note: API.md documents `cookingTime`, but the routes return raw rows, so the
 * field is `cookTime`. Several fields are nullable in the database.
 */
export type ApiRecipe = {
  id: number;
  title: string;
  description: string | null;
  ingredients: string[];
  instructions: string[];
  category: string;
  subCategory: string | null;
  tags: string[];
  cookTime: number | null;
  servings: number | null;
  difficulty: string | null;
  tiktokUrl: string | null;
  tiktokVideoId: string | null;
  imageUrl: string | null;
  aiGenerated: boolean | null;
  rating: number | null;
  likesCount: number | null;
  bookmarksCount: number | null;
  userId: string;
  createdAt: string | null;
};

/** What /api/meals returns: the meal row plus its recipes, in order. */
export type ApiMeal = {
  id: number;
  title: string;
  description: string | null;
  userId: string;
  createdAt: string | null;
  updatedAt: string | null;
  recipes: ApiRecipe[];
};

/** A scheduled slot: one recipe or one meal, on a date, at a meal type. */
export type ApiCalendarEntry = {
  id: number;
  userId: string;
  recipeId: number | null;
  mealId: number | null;
  /** YYYY-MM-DD */
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert';
  servings: number;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  recipe?: ApiRecipe;
  meal?: ApiMeal;
};

export type ApiShoppingItem = {
  id: number;
  userId: string;
  ingredient: string;
  quantity: string | null;
  category: string;
  priority: string | null;
  isCompleted: boolean | null;
  fromRecipeId: number | null;
  notes: string | null;
  addedAt: string | null;
  completedAt: string | null;
};

export type ApiPantryItem = {
  id: number;
  userId: string;
  ingredient: string;
  category: string;
  quantity: string | null;
  unit: string | null;
  expiryDate: string | null;
  isLow: boolean | null;
  notes: string | null;
  addedAt: string | null;
  lastUpdated: string | null;
};

/** What GET /api/pantry/barcode/:barcode returns. */
export type ApiProductInfo = {
  name: string;
  brand?: string;
  category: string;
  description?: string;
  imageUrl?: string;
};
