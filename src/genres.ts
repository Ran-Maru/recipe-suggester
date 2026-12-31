export const GENRES = [
  "主菜",
  "副菜",
  "汁物",
  "主食",
  "デザート",
  "ドレッシング",
] as const;

export type Genre = (typeof GENRES)[number];

export type GenreFilter = Genre | "all";

export function isGenre(value: unknown): value is Genre {
  return GENRES.some((genre) => genre === value);
}
