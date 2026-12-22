/**
 * The app's only source of content.
 *
 * Right now it reads a bundled JSON file so the app runs with nothing else in
 * place. The sample recipes in data/recipes.json are placeholders, NOT real
 * MyTastyToks content.
 *
 * TO GO LIVE: set EXPO_PUBLIC_API_URL and the functions below will fetch from
 * your API instead. Nothing else in the app needs to change, as long as the
 * API returns objects matching lib/types.ts.
 */

import seed from '@/data/recipes.json';
import type { Category, Recipe } from '@/lib/types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

/** True when the app is running on bundled sample content. */
export const USING_SAMPLE_CONTENT = !API_URL;

const SEED = seed as Recipe[];

async function fromApi<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return (await res.json()) as T;
}

export async function listRecipes(): Promise<Recipe[]> {
  if (API_URL) return fromApi<Recipe[]>('/recipes');
  return SEED;
}

export async function getRecipe(id: string): Promise<Recipe | undefined> {
  if (API_URL) return fromApi<Recipe>(`/recipes/${encodeURIComponent(id)}`);
  return SEED.find((r) => r.id === id);
}

export async function getRecipes(ids: string[]): Promise<Recipe[]> {
  const all = await listRecipes();
  // Preserve the order the ids were given in, so "most recently saved" survives.
  return ids.map((id) => all.find((r) => r.id === id)).filter((r): r is Recipe => Boolean(r));
}

/**
 * Matches on title, blurb, tags and ingredient names. Server-side once there is
 * a real catalogue; fine over a bundled list of this size.
 */
export async function searchRecipes(query: string, tag?: string): Promise<Recipe[]> {
  const all = await listRecipes();
  const q = query.trim().toLowerCase();

  return all.filter((r) => {
    if (tag && !r.tags.includes(tag)) return false;
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.blurb.toLowerCase().includes(q) ||
      r.tags.some((t) => t.includes(q)) ||
      r.ingredients.some((i) => i.item.toLowerCase().includes(q))
    );
  });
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

const GLYPHS: Record<string, string> = {
  breakfast: '🍳',
  dinner: '🍽️',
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
