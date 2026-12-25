import type { CalendarEntry, Recipe } from '@/lib/types';

/** The categories insertShoppingListItemSchema accepts. */
export const SHOPPING_CATEGORIES = [
  'produce',
  'dairy',
  'meat',
  'pantry',
  'spices',
  'frozen',
  'beverages',
  'snacks',
  'condiments',
  'other',
] as const;

export type ShoppingCategory = (typeof SHOPPING_CATEGORIES)[number];

/** One line of a generated list, before it is sent to the server. */
export type DraftItem = {
  /** Stable key for list rendering and selection. */
  key: string;
  ingredient: string;
  quantity?: string;
  category: ShoppingCategory;
  /** Set only when exactly one recipe contributed this line. */
  fromRecipeId?: string;
  /** Recipe titles that asked for it, for the "why is this here" line. */
  sources: string[];
};

// ---------------------------------------------------------------------------
// Quantities
// ---------------------------------------------------------------------------

/** Units that can be added together. Anything else is kept as written. */
const UNIT_ALIASES: Record<string, string> = {
  g: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kilo: 'kg', kilos: 'kg',
  ml: 'ml',
  l: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  cup: 'cup', cups: 'cup',
  oz: 'oz', ounce: 'oz', ounces: 'oz',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  clove: 'clove', cloves: 'clove',
  slice: 'slice', slices: 'slice',
  can: 'can', cans: 'can',
};

type Amount = { n: number; unit: string };

/** "200 g" -> {n:200, unit:'g'}; "1 1/2 cups" -> {n:1.5, unit:'cup'}; "" -> null. */
export function parseAmount(quantity: string | undefined): Amount | null {
  const text = quantity?.trim().toLowerCase();
  if (!text) return null;

  const match = text.match(/^(\d+(?:\.\d+)?)?\s*(?:(\d+)\/(\d+))?\s*([a-z]+)?\.?$/);
  if (!match) return null;

  const whole = match[1] ? Number(match[1]) : 0;
  const fraction = match[2] && match[3] ? Number(match[2]) / Number(match[3]) : 0;
  const n = whole + fraction;
  if (!n) return null;

  const rawUnit = match[4] ?? '';
  // An unrecognised word is part of the ingredient, not a unit we can add up.
  if (rawUnit && !UNIT_ALIASES[rawUnit]) return null;

  return { n, unit: rawUnit ? UNIT_ALIASES[rawUnit] : '' };
}

function formatAmount({ n, unit }: Amount): string {
  const rounded = Math.round(n * 100) / 100;
  return unit ? `${rounded} ${unit}` : String(rounded);
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

const KEYWORDS: [ShoppingCategory, string[]][] = [
  ['produce', ['onion', 'garlic', 'tomato', 'potato', 'carrot', 'broccoli', 'spinach', 'lettuce',
    'pepper bell', 'bell pepper', 'cucumber', 'lemon', 'lime', 'apple', 'banana', 'berries',
    'mushroom', 'courgette', 'zucchini', 'aubergine', 'cabbage', 'celery', 'ginger', 'herb',
    'parsley', 'coriander', 'cilantro', 'basil', 'spring onion', 'scallion', 'avocado', 'leek']],
  ['dairy', ['milk', 'butter', 'cheese', 'cheddar', 'parmesan', 'yoghurt', 'yogurt', 'cream',
    'egg', 'mozzarella', 'feta', 'creme fraiche', 'cottage cheese']],
  ['meat', ['chicken', 'beef', 'pork', 'lamb', 'bacon', 'sausage', 'mince', 'steak', 'turkey',
    'fish', 'salmon', 'tuna', 'prawn', 'shrimp', 'thigh', 'breast']],
  ['frozen', ['frozen', 'ice cream', 'peas frozen']],
  ['spices', ['salt', 'pepper', 'cumin', 'paprika', 'cinnamon', 'chili flakes', 'chilli flakes',
    'turmeric', 'oregano', 'thyme', 'bay lea', 'nutmeg', 'cardamom', 'spice', 'garlic powder']],
  ['condiments', ['soy sauce', 'vinegar', 'ketchup', 'mayonnaise', 'mustard', 'gochujang',
    'sriracha', 'chili crisp', 'chilli crisp', 'tahini', 'miso', 'fish sauce', 'hot sauce',
    'olive oil', 'sesame oil', 'honey', 'maple syrup', 'peanut butter']],
  ['beverages', ['water', 'juice', 'wine', 'beer', 'stock', 'broth', 'coffee', 'tea']],
  ['snacks', ['crisps', 'chips', 'crackers', 'nuts', 'peanuts', 'chocolate']],
  ['pantry', ['flour', 'sugar', 'rice', 'pasta', 'noodle', 'bread', 'oat', 'lentil', 'bean',
    'chickpea', 'tin', 'canned', 'coconut milk', 'baking', 'bicarbonate', 'yeast', 'cornflour',
    'breadcrumb', 'tortilla', 'orzo', 'couscous', 'quinoa', 'sourdough', 'seed', 'chia']],
];

/** Best-effort shelf guess. Wrong sometimes, and the user can change it later. */
export function categorise(ingredient: string): ShoppingCategory {
  const text = ingredient.toLowerCase();
  for (const [category, words] of KEYWORDS) {
    if (words.some((w) => text.includes(w))) return category;
  }
  return 'other';
}

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

/** Strips preparation notes so "garlic, crushed" and "garlic" are one line. */
function normalise(item: string): string {
  return item
    .toLowerCase()
    .split(',')[0]
    .replace(/\b(finely|roughly|thinly|freshly|very)\b/g, '')
    .replace(/\b(chopped|sliced|grated|crushed|minced|diced|melted|softened|toasted|cooked|peeled)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Turns a week of planned meals into a shopping list.
 *
 * Quantities are scaled by the servings planned against the recipe's own
 * servings, so planning a four-serving dinner from a two-serving recipe asks
 * for twice the ingredients. Lines that cannot be added up — different units,
 * or amounts like "a pinch" — are kept side by side rather than guessed at.
 */
export function buildShoppingList(entries: CalendarEntry[]): DraftItem[] {
  type Bucket = {
    ingredient: string;
    amounts: Amount[];
    freeform: string[];
    sources: Set<string>;
    recipeIds: Set<string>;
  };

  const buckets = new Map<string, Bucket>();

  for (const entry of entries) {
    const recipes: Recipe[] = entry.recipe ? [entry.recipe] : (entry.meal?.recipes ?? []);

    for (const recipe of recipes) {
      // Only scale when the recipe states what it yields.
      const factor =
        recipe.servings && recipe.servings > 0 ? (entry.servings || 1) / recipe.servings : 1;

      for (const ing of recipe.ingredients) {
        const key = normalise(ing.item);
        if (!key) continue;

        const bucket = buckets.get(key) ?? {
          ingredient: ing.item.split(',')[0].trim(),
          amounts: [],
          freeform: [],
          sources: new Set<string>(),
          recipeIds: new Set<string>(),
        };

        const amount = parseAmount(ing.quantity);
        if (amount) bucket.amounts.push({ n: amount.n * factor, unit: amount.unit });
        else if (ing.quantity?.trim()) bucket.freeform.push(ing.quantity.trim());

        bucket.sources.add(recipe.title);
        bucket.recipeIds.add(recipe.id);
        buckets.set(key, bucket);
      }
    }
  }

  return [...buckets.entries()]
    .map(([key, b]) => {
      // Sum per unit, so "200 g" + "1 kg" stay apart but "200 g" + "50 g" merge.
      const byUnit = new Map<string, number>();
      for (const a of b.amounts) byUnit.set(a.unit, (byUnit.get(a.unit) ?? 0) + a.n);

      const parts = [
        ...[...byUnit.entries()].map(([unit, n]) => formatAmount({ n, unit })),
        ...b.freeform,
      ];

      return {
        key,
        ingredient: b.ingredient,
        quantity: parts.length ? parts.join(' + ') : undefined,
        category: categorise(b.ingredient),
        fromRecipeId: b.recipeIds.size === 1 ? [...b.recipeIds][0] : undefined,
        sources: [...b.sources],
      };
    })
    .sort(
      (a, b) =>
        SHOPPING_CATEGORIES.indexOf(a.category) - SHOPPING_CATEGORIES.indexOf(b.category) ||
        a.ingredient.localeCompare(b.ingredient),
    );
}
