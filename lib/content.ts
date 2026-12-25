/**
 * The app's only source of content.
 *
 * With EXPO_PUBLIC_API_URL unset it reads bundled sample recipes so the app
 * runs offline. With it set it calls the TastyTok API, which requires a Clerk
 * session: every request carries `Authorization: Bearer <token>`.
 *
 * IMPORTANT: GET /recipes returns the SIGNED-IN USER'S OWN recipes, not a
 * public catalogue. There is nothing to show before sign-in.
 *
 * Set EXPO_PUBLIC_API_URL to the API root including /api, on the custom domain:
 *   https://www.mytastytoks.com/api
 */

import seed from '@/data/recipes.json';
import type {
  ApiCalendarEntry,
  ApiMeal,
  ApiRecipe,
  ApiPantryItem,
  ApiProductInfo,
  ApiShoppingItem,
} from '@/lib/api-types';
import { appendImage, type PickedImage } from '@/lib/image';
import type {
  CalendarEntry,
  Category,
  Difficulty,
  Ingredient,
  Meal,
  MealType,
  PantryItem,
  Recipe,
  ShoppingItem,
} from '@/lib/types';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

/** True when the app is running on bundled sample content. */
export const USING_SAMPLE_CONTENT = !API_URL;

const SEED = seed as Recipe[];

/** The categories insertRecipeSchema accepts. Anything else is rejected. */
export const CATEGORIES = [
  'breakfast',
  'lunch',
  'dinner',
  'snack',
  'dessert',
  'sauce',
  'drinks',
  'soups',
] as const;

export type CategorySlug = (typeof CATEGORIES)[number];

/** Carries the API's own status and error code through to the UI. */
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Thrown when the API rejects the session, so screens can prompt a re-sign-in. */
export class NotAuthorizedError extends Error {
  constructor(message = 'Your session has expired. Sign in again.') {
    super(message);
    this.name = 'NotAuthorizedError';
  }
}

/**
 * Set once at startup from Clerk's useAuth().getToken, so this module does not
 * import Clerk and stays usable in tests.
 */
let getToken: (() => Promise<string | null>) | null = null;

export function setTokenGetter(fn: (() => Promise<string | null>) | null) {
  getToken = fn;
}

async function fromApi<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
  const url = new URL(`${API_URL}${path}`);
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v) url.searchParams.set(k, v);
  }

  const token = getToken ? await getToken() : null;
  const res = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) throw new NotAuthorizedError();
  if (res.status === 403) {
    throw new NotAuthorizedError('Verify your email address, then sign in again.');
  }
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);

  // A missing /api prefix returns the website's HTML with a 200, which would
  // otherwise surface as an unreadable JSON parse error.
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) {
    throw new Error(
      `${path} returned ${type || 'no content type'}, not JSON. Check EXPO_PUBLIC_API_URL ends in /api.`,
    );
  }

  return (await res.json()) as T;
}

async function jsonApi<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  if (!API_URL) throw new Error(`${path} requires EXPO_PUBLIC_API_URL`);

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (res.status === 401) throw new NotAuthorizedError();

  let payload: { message?: string; code?: string } | null = null;
  try {
    payload = await res.clone().json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    throw new ApiError(payload?.message ?? `${path} returned ${res.status}`, res.status, payload?.code);
  }

  return (payload ?? {}) as T;
}

// ---------------------------------------------------------------------------
// Meals: a titled, ordered set of recipes
// ---------------------------------------------------------------------------

export async function listMeals(): Promise<Meal[]> {
  if (!API_URL) throw new Error('listMeals requires EXPO_PUBLIC_API_URL');
  const rows = await fromApi<ApiMeal[]>('/meals');
  return rows.map(toMeal);
}

export async function getMeal(id: string): Promise<Meal> {
  if (!API_URL) throw new Error('getMeal requires EXPO_PUBLIC_API_URL');
  return toMeal(await fromApi<ApiMeal>(`/meals/${encodeURIComponent(id)}`));
}

/** Returns the new meal, which has no recipes on it yet. */
export async function createMeal(title: string, description?: string): Promise<Meal> {
  const row = await jsonApi<ApiMeal>('POST', '/meals', {
    title: title.trim(),
    description: description?.trim() || undefined,
  });
  return toMeal({ ...row, recipes: row.recipes ?? [] });
}

export async function updateMeal(id: string, title: string, description?: string): Promise<void> {
  await jsonApi('PUT', `/meals/${encodeURIComponent(id)}`, {
    title: title.trim(),
    description: description?.trim() || undefined,
  });
}

export async function deleteMeal(id: string): Promise<void> {
  await jsonApi('DELETE', `/meals/${encodeURIComponent(id)}`);
}

/** recipeId must be the numeric id: the server parses it straight into SQL. */
export async function addRecipeToMeal(
  mealId: string,
  recipeId: string,
  order?: number,
): Promise<void> {
  await jsonApi('POST', `/meals/${encodeURIComponent(mealId)}/recipes`, {
    recipeId: Number(recipeId),
    ...(order === undefined ? {} : { order }),
  });
}

export async function removeRecipeFromMeal(mealId: string, recipeId: string): Promise<void> {
  await jsonApi(
    'DELETE',
    `/meals/${encodeURIComponent(mealId)}/recipes/${encodeURIComponent(recipeId)}`,
  );
}

// ---------------------------------------------------------------------------
// The planner: recipes and meals scheduled against dates
// ---------------------------------------------------------------------------

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'];

/** Both dates are YYYY-MM-DD and both are required: the API 400s without them. */
export async function listCalendar(startDate: string, endDate: string): Promise<CalendarEntry[]> {
  if (!API_URL) throw new Error('listCalendar requires EXPO_PUBLIC_API_URL');
  const rows = await fromApi<ApiCalendarEntry[]>('/meal-calendar', { startDate, endDate });
  return rows.map(toCalendarEntry);
}

export type NewCalendarEntry = {
  date: string;
  mealType: MealType;
  servings: number;
  notes?: string;
  /** Exactly one of these: the schema refuses an entry with neither. */
  recipeId?: string;
  mealId?: string;
};

export async function addCalendarEntry(entry: NewCalendarEntry): Promise<void> {
  await jsonApi('POST', '/meal-calendar', {
    date: entry.date,
    mealType: entry.mealType,
    servings: Math.max(1, entry.servings),
    ...(entry.notes?.trim() ? { notes: entry.notes.trim() } : {}),
    ...(entry.recipeId ? { recipeId: Number(entry.recipeId) } : {}),
    ...(entry.mealId ? { mealId: Number(entry.mealId) } : {}),
  });
}

export async function deleteCalendarEntry(id: string): Promise<void> {
  await jsonApi('DELETE', `/meal-calendar/${encodeURIComponent(id)}`);
}

// ---------------------------------------------------------------------------
// Pantry
// ---------------------------------------------------------------------------

export async function listPantry(): Promise<PantryItem[]> {
  if (!API_URL) throw new Error('listPantry requires EXPO_PUBLIC_API_URL');
  const rows = await fromApi<ApiPantryItem[]>('/pantry');
  return rows.map(toPantryItem);
}

export type NewPantryItem = {
  ingredient: string;
  category: string;
  quantity?: string;
  notes?: string;
  isLow?: boolean;
};

export async function addPantryItem(item: NewPantryItem): Promise<PantryItem> {
  const row = await jsonApi<ApiPantryItem>('POST', '/pantry', {
    ingredient: item.ingredient.trim(),
    category: item.category,
    ...(item.quantity?.trim() ? { quantity: item.quantity.trim() } : {}),
    ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
    isLow: Boolean(item.isLow),
  });
  return toPantryItem(row);
}

export async function updatePantryItem(
  id: string,
  patch: Partial<NewPantryItem>,
): Promise<PantryItem> {
  const row = await jsonApi<ApiPantryItem>('PUT', `/pantry/${encodeURIComponent(id)}`, patch);
  return toPantryItem(row);
}

export async function deletePantryItem(id: string): Promise<void> {
  await jsonApi('DELETE', `/pantry/${encodeURIComponent(id)}`);
}

/**
 * Looks a barcode up through the server, which asks OpenFoodFacts and then a
 * UPC database. It always answers: an unknown code comes back as
 * "Product <barcode>" in the "other" category rather than a 404.
 */
export async function lookupBarcode(barcode: string): Promise<ApiProductInfo> {
  if (!API_URL) throw new Error('lookupBarcode requires EXPO_PUBLIC_API_URL');
  return fromApi<ApiProductInfo>(`/pantry/barcode/${encodeURIComponent(barcode)}`);
}

function toPantryItem(i: ApiPantryItem): PantryItem {
  return {
    id: String(i.id),
    ingredient: i.ingredient,
    category: i.category,
    quantity: i.quantity?.trim() || undefined,
    notes: i.notes?.trim() || undefined,
    isLow: Boolean(i.isLow),
  };
}

// ---------------------------------------------------------------------------
// Shopping list
// ---------------------------------------------------------------------------

export async function listShoppingItems(): Promise<ShoppingItem[]> {
  if (!API_URL) throw new Error('listShoppingItems requires EXPO_PUBLIC_API_URL');
  const rows = await fromApi<ApiShoppingItem[]>('/shopping-list');
  return rows.map(toShoppingItem);
}

export type NewShoppingItem = {
  ingredient: string;
  quantity?: string;
  category: string;
  fromRecipeId?: string;
  notes?: string;
};

export async function addShoppingItem(item: NewShoppingItem): Promise<ShoppingItem> {
  const row = await jsonApi<ApiShoppingItem>('POST', '/shopping-list', {
    ingredient: item.ingredient.trim(),
    ...(item.quantity?.trim() ? { quantity: item.quantity.trim() } : {}),
    category: item.category,
    priority: 'medium',
    ...(item.fromRecipeId ? { fromRecipeId: Number(item.fromRecipeId) } : {}),
    ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
  });
  return toShoppingItem(row);
}

export async function toggleShoppingItem(id: string): Promise<void> {
  await jsonApi('PATCH', `/shopping-list/${encodeURIComponent(id)}/toggle`);
}

export async function deleteShoppingItem(id: string): Promise<void> {
  await jsonApi('DELETE', `/shopping-list/${encodeURIComponent(id)}`);
}

function toShoppingItem(i: ApiShoppingItem): ShoppingItem {
  return {
    id: String(i.id),
    ingredient: i.ingredient,
    quantity: i.quantity?.trim() || undefined,
    category: i.category,
    done: Boolean(i.isCompleted),
  };
}

function toCalendarEntry(e: ApiCalendarEntry): CalendarEntry {
  return {
    id: String(e.id),
    // The column is a DATE, so it arrives as YYYY-MM-DD with no time. Trim any
    // timestamp the driver may append rather than parsing it into a Date,
    // which would shift the day in any timezone behind UTC.
    date: e.date.slice(0, 10),
    mealType: e.mealType,
    servings: e.servings ?? 1,
    notes: e.notes?.trim() || undefined,
    recipe: e.recipe ? toRecipe(e.recipe) : undefined,
    meal: e.meal ? toMeal(e.meal) : undefined,
  };
}

function toMeal(m: ApiMeal): Meal {
  return {
    id: String(m.id),
    title: m.title,
    description: m.description?.trim() || undefined,
    recipes: (m.recipes ?? []).map(toRecipe),
  };
}

async function postApi<T>(path: string, body: unknown): Promise<T> {
  if (!API_URL) throw new Error(`${path} requires EXPO_PUBLIC_API_URL`);

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  if (res.status === 401) throw new NotAuthorizedError();

  let payload: { message?: string; code?: string } | null = null;
  try {
    payload = await res.clone().json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    throw new ApiError(payload?.message ?? `${path} returned ${res.status}`, res.status, payload?.code);
  }

  return (await res.json()) as T;
}

/** What the manual form collects. Mirrors insertRecipeSchema's required fields. */
export type NewRecipeInput = {
  title: string;
  description?: string;
  category: CategorySlug;
  ingredients: string[];
  instructions: string[];
  cookTime?: number;
  servings?: number;
  difficulty?: Difficulty;
  tags?: string[];
};

/** Creates a recipe the user typed in themselves. */
export async function createRecipe(input: NewRecipeInput): Promise<Recipe> {
  const row = await postApi<ApiRecipe>('/recipes', {
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    category: input.category,
    ingredients: input.ingredients,
    instructions: input.instructions,
    // The schema rejects 0 and treats absent as "unknown".
    cookTime: input.cookTime && input.cookTime > 0 ? input.cookTime : undefined,
    servings: input.servings && input.servings > 0 ? input.servings : undefined,
    difficulty: input.difficulty,
    tags: input.tags ?? [],
    aiGenerated: false,
  });
  return toRecipe(row);
}

/**
 * Pulls a recipe out of a TikTok video with the server's AI extraction.
 *
 * Slow: the server downloads and transcribes the video. The API returns the
 * existing recipe unchanged if this user has already extracted that video.
 */
export async function extractRecipeFromTikTok(
  tiktokUrl: string,
  category?: CategorySlug,
): Promise<Recipe> {
  const row = await postApi<ApiRecipe>('/recipes/extract', {
    tiktokUrl: tiktokUrl.trim(),
    ...(category ? { category } : {}),
  });
  return toRecipe(row);
}

/**
 * Updates a recipe the user owns.
 *
 * PATCH /api/recipes/:id is multipart/form-data (multer's upload.single),
 * NOT JSON: arrays go as JSON strings and everything else as plain fields.
 *
 * The handler guards each field with `if (req.body.x)`, so an empty string is
 * ignored rather than clearing the column. Omitted fields are left alone.
 */
export async function updateRecipe(
  id: string,
  patch: Partial<NewRecipeInput>,
  image?: PickedImage,
): Promise<Recipe> {
  if (!API_URL) throw new Error('updateRecipe requires EXPO_PUBLIC_API_URL');

  const form = new FormData();
  if (patch.title) form.append('title', patch.title.trim());
  if (patch.description) form.append('description', patch.description.trim());
  if (patch.category) form.append('category', patch.category);
  if (patch.difficulty) form.append('difficulty', patch.difficulty);
  if (patch.cookTime && patch.cookTime > 0) form.append('cookTime', String(patch.cookTime));
  if (patch.servings && patch.servings > 0) form.append('servings', String(patch.servings));
  if (patch.ingredients) form.append('ingredients', JSON.stringify(patch.ingredients));
  if (patch.instructions) form.append('instructions', JSON.stringify(patch.instructions));
  if (patch.tags) form.append('tags', JSON.stringify(patch.tags));
  if (image) await appendImage(form, image);

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}/recipes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    // No Content-Type: fetch sets it with the multipart boundary.
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });

  if (res.status === 401) throw new NotAuthorizedError();
  if (res.status === 404) throw new ApiError('That recipe is no longer yours to edit.', 404);
  if (!res.ok) {
    // multer rejects an oversized or wrong-typed file before the handler runs,
    // and the route turns that into a bare 500.
    const detail = image ? ' The picture may be too large or an unsupported type.' : '';
    throw new ApiError(`Update failed (${res.status}).${detail}`, res.status);
  }

  return toRecipe((await res.json()) as ApiRecipe);
}

/** Permanently deletes one of the user's recipes. */
export async function deleteRecipe(id: string): Promise<void> {
  if (!API_URL) throw new Error('deleteRecipe requires EXPO_PUBLIC_API_URL');

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}/recipes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) throw new NotAuthorizedError();
  if (res.status === 404) throw new ApiError('That recipe no longer exists.', 404);
  if (!res.ok && res.status !== 204) throw new ApiError(`Delete failed (${res.status}).`, res.status);
}

/** Rejoins a parsed ingredient into the single line the API stores. */
export function ingredientToLine(i: Ingredient): string {
  return `${i.quantity} ${i.item}`.trim();
}

export async function listRecipes(): Promise<Recipe[]> {
  if (!API_URL) return SEED;
  const rows = await fromApi<ApiRecipe[]>('/recipes');
  return rows.map(toRecipe);
}

export async function getRecipe(id: string): Promise<Recipe | undefined> {
  if (!API_URL) return SEED.find((r) => r.id === id);
  const row = await fromApi<ApiRecipe>(`/recipes/${encodeURIComponent(id)}`);
  return toRecipe(row);
}

/**
 * The signed-in user's bookmarked recipes, newest first.
 *
 * The API returns full recipe rows ordered oldest-first by bookmark date.
 */
export async function listBookmarks(): Promise<Recipe[]> {
  if (!API_URL) throw new Error('listBookmarks requires EXPO_PUBLIC_API_URL');
  const rows = await fromApi<ApiRecipe[]>('/bookmarks');
  return rows.map(toRecipe).reverse();
}

/**
 * Add or remove a bookmark.
 *
 * The API is not idempotent: bookmarking something already bookmarked returns
 * 400, as does unbookmarking something that is not. Both mean the server is
 * already in the state we asked for, so neither is an error here.
 */
export async function setBookmarked(id: string, bookmarked: boolean): Promise<void> {
  if (!API_URL) throw new Error('setBookmarked requires EXPO_PUBLIC_API_URL');

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}/recipes/${encodeURIComponent(id)}/bookmark`, {
    method: bookmarked ? 'POST' : 'DELETE',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) throw new NotAuthorizedError();
  if (res.ok || res.status === 400) return;
  throw new Error(`bookmark ${bookmarked ? 'POST' : 'DELETE'} returned ${res.status}`);
}

export async function getRecipes(ids: string[]): Promise<Recipe[]> {
  const all = await listRecipes();
  // Preserve the order the ids were given in, so "most recently saved" survives.
  return ids.map((id) => all.find((r) => r.id === id)).filter((r): r is Recipe => Boolean(r));
}

/** The API filters server-side; the bundled seed is filtered here. */
export async function searchRecipes(query: string, tag?: string): Promise<Recipe[]> {
  const q = query.trim();

  if (API_URL) {
    const rows = await fromApi<ApiRecipe[]>('/recipes', { search: q || undefined, tag });
    return rows.map(toRecipe);
  }

  const lowered = q.toLowerCase();
  return SEED.filter((r) => {
    if (tag && !r.tags.includes(tag)) return false;
    if (!lowered) return true;
    return (
      r.title.toLowerCase().includes(lowered) ||
      r.blurb.toLowerCase().includes(lowered) ||
      r.tags.some((t) => t.includes(lowered)) ||
      r.ingredients.some((i) => i.item.toLowerCase().includes(lowered))
    );
  });
}

/**
 * Permanently deletes the signed-in user's account and everything attached to
 * it, server-side and in Clerk.
 *
 * Required by App Store Review Guideline 5.1.1(v): an app that supports account
 * creation must let the user delete the account from inside the app.
 */
export async function deleteAccount(): Promise<void> {
  if (!API_URL) throw new Error('deleteAccount requires EXPO_PUBLIC_API_URL');

  const token = getToken ? await getToken() : null;
  const res = await fetch(`${API_URL}/account`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) throw new NotAuthorizedError();
  if (res.status === 404) {
    // Fail loudly rather than signing the user out of a still-live account.
    throw new Error(
      'The server has no DELETE /api/account endpoint yet, so nothing was deleted.',
    );
  }
  if (!res.ok) throw new Error(`Account deletion failed (${res.status}).`);
}

/**
 * The AI extraction allowance.
 *
 * GET /api/auth/tokens returns what is left and when the count last reset. The
 * server resets to 300 once the calendar month changes, and each TikTok
 * extraction costs 5 (server/lib/token-wrapper.ts).
 */
export type TokenUsage = {
  remaining: number;
  lastReset: Date | null;
  /** When the allowance next refills: the first of the month after lastReset. */
  nextReset: Date | null;
};

/** Tokens taken by one AI recipe extraction. */
export const TOKENS_PER_EXTRACTION = 5;

/** What a monthly reset restores. */
export const MONTHLY_TOKENS = 300;

export async function getTokenUsage(): Promise<TokenUsage> {
  if (!API_URL) throw new Error('getTokenUsage requires EXPO_PUBLIC_API_URL');

  const data = await fromApi<{ tokensRemaining: number; tokensLastReset: string | null }>(
    '/auth/tokens',
  );

  const lastReset = data.tokensLastReset ? new Date(data.tokensLastReset) : null;
  const valid = lastReset && !Number.isNaN(lastReset.getTime()) ? lastReset : null;

  return {
    remaining: data.tokensRemaining ?? 0,
    lastReset: valid,
    // The server refills once the month number differs, so the next refill is
    // the first day of the month after the one the count last reset in.
    //
    // Worked out in UTC: the timestamp is midnight UTC on the 1st, which local
    // getters read as the last day of the PREVIOUS month anywhere west of
    // Greenwich, putting the refill date a month early.
    nextReset: valid
      ? new Date(Date.UTC(valid.getUTCFullYear(), valid.getUTCMonth() + 1, 1))
      : null,
  };
}

/** Derived from whatever tags the content actually uses, so it never goes stale. */
export async function listCategories(): Promise<Category[]> {
  const all = await listRecipes();
  const counts = new Map<string, number>();
  for (const r of all) {
    for (const t of r.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  }

  return [...counts.keys()]
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))
    .map((slug) => ({ slug, label: labelFor(slug), glyph: glyphFor(slug) }));
}

// ---------------------------------------------------------------------------
// Mapping the API's shape onto the app's
// ---------------------------------------------------------------------------

function toRecipe(r: ApiRecipe): Recipe {
  // The category is a tag as far as the app is concerned, so filters cover both.
  const tags = [r.category, ...(r.tags ?? [])]
    .filter(Boolean)
    .map((t) => t.toLowerCase().trim().replace(/\s+/g, '-'));

  return {
    id: String(r.id),
    title: r.title,
    blurb: r.description?.trim() || '',
    tags: [...new Set(tags)],
    minutes: r.cookTime ?? undefined,
    servings: r.servings ?? undefined,
    difficulty: toDifficulty(r.difficulty),
    ingredients: (r.ingredients ?? []).map(splitQuantity),
    // The API stores instructions as plain strings, so there are no timers.
    steps: (r.instructions ?? []).map((text) => ({ text })),
    imageUrl: r.imageUrl ?? undefined,
    videoUrl: r.tiktokUrl ?? undefined,
  };
}

function toDifficulty(value: string | null): Difficulty | undefined {
  const v = value?.toLowerCase();
  return v === 'easy' || v === 'medium' || v === 'hard' ? v : undefined;
}

const UNITS =
  '(?:g|kg|mg|ml|l|tbsp|tbs|tsp|cups?|oz|lb|lbs|cloves?|slices?|cans?|tins?|jars?|packs?|' +
  'heads?|bulbs?|sticks?|sheets?|rashers?|fillets?|punnets?|' +
  'pinch(?:es)?|handfuls?|sprigs?|bunch(?:es)?)';

/**
 * The API stores an ingredient as one string ("200 g plain flour"). The UI
 * shows quantity and item in separate columns, so split on a leading amount.
 * Anything that does not match keeps the whole string as the item.
 */
function splitQuantity(line: string): { quantity: string; item: string } {
  const text = line.trim();
  const match = text.match(
    new RegExp(`^((?:\\d+[\\d./\\s-]*)\\s*${UNITS}?\\.?)\\s+(.{2,})$`, 'i'),
  );
  if (!match) return { quantity: '', item: text };
  return { quantity: match[1].trim(), item: match[2].trim() };
}

const GLYPHS: Record<string, string> = {
  breakfast: '🍳',
  lunch: '🥪',
  dinner: '🍽️',
  snack: '🍿',
  baking: '🍞',
  side: '🥗',
  vegetarian: '🌱',
  'one-pan': '🍲',
  '15-minutes': '⚡',
  'under-an-hour': '⏱️',
  'no-cook': '🧊',
};

function glyphFor(slug: string) {
  return GLYPHS[slug] ?? '🍴';
}

function labelFor(slug: string) {
  const words = slug.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
