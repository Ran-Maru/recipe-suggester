import type { Genre, GenreFilter } from "./genres.ts";

export type Recipe = {
  title: string;
  kana: string;
  url: string;
  addedDate?: string;
  genre: Genre;
  /** 一覧のメモ列に出す。空文字のときはアイコンを出さない。 */
  memo: string;
};

const SMALL_TO_LARGE_KANA: Record<string, string> = {
  ぁ: "あ",
  ぃ: "い",
  ぅ: "う",
  ぇ: "え",
  ぉ: "お",
  っ: "つ",
  ゃ: "や",
  ゅ: "ゆ",
  ょ: "よ",
  ゎ: "わ",
};

/** Normalize text for partial match (katakana → hiragana, ignore dakuten/handakuten, small kana, spaces). */
function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/gu, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )
    .normalize("NFD")
    .replace(/[\u3099\u309a]/gu, "")
    .replace(
      /[ぁぃぅぇぉっゃゅょゎ]/gu,
      (char) => SMALL_TO_LARGE_KANA[char] ?? char,
    )
    .replace(/\s+/gu, "");
}

export function searchRecipes<T extends Pick<Recipe, "title" | "kana">>(
  recipes: T[],
  query: string,
): T[] {
  const normalizedQuery = normalizeForSearch(query.trim());
  if (normalizedQuery === "") {
    return recipes;
  }

  return recipes.filter((recipe) => {
    const title = normalizeForSearch(recipe.title);
    const kana = normalizeForSearch(recipe.kana);
    return title.includes(normalizedQuery) || kana.includes(normalizedQuery);
  });
}

export function filterByGenre<T extends Pick<Recipe, "genre">>(
  recipes: T[],
  genre: GenreFilter,
): T[] {
  if (genre === "all") {
    return recipes;
  }
  return recipes.filter((recipe) => recipe.genre === genre);
}
