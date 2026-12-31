import { isGenre } from "./genres.ts";
import mappingJson from "./mapping.json" with { type: "json" };
import originalRecipesJson from "./original-recipes.json" with { type: "json" };
import type { Recipe } from "./searchRecipes.ts";

/** JSON から読んだ直後の形。`genre` はまだ `Genre` に絞れていない。 */
type RawRecipe = Omit<Recipe, "genre"> & { genre: string };

export type OriginalRecipe = {
  id: string;
  title: string;
  kana: string;
  genre: string;
  memo: string;
  paragraphs: readonly string[];
};

function familyRecipeUrl(id: string): string {
  return `./family-recipe/${id}`;
}

function toRecipe(recipe: RawRecipe): Recipe {
  const { genre } = recipe;
  if (!isGenre(genre)) {
    throw new Error(`${recipe.title} の genre が不正です: ${genre}`);
  }
  return { ...recipe, genre };
}

function toCatalogRecipe(recipe: OriginalRecipe): Recipe {
  return toRecipe({
    title: recipe.title,
    kana: recipe.kana,
    url: familyRecipeUrl(recipe.id),
    genre: recipe.genre,
    memo: recipe.memo,
  });
}

export function loadRecipes(
  links: readonly RawRecipe[] = mappingJson,
  originals: readonly OriginalRecipe[] = originalRecipesJson,
): Recipe[] {
  return [...links.map(toRecipe), ...originals.map(toCatalogRecipe)];
}

export function findOriginalRecipe(
  id: string,
  originals: readonly OriginalRecipe[] = originalRecipesJson,
): OriginalRecipe | undefined {
  return originals.find((recipe) => recipe.id === id);
}

export const recipes = loadRecipes();
