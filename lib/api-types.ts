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
