import { describe, expect, it } from "vite-plus/test";
import { filterByGenre, searchRecipes, type Recipe } from "./searchRecipes.ts";

const recipes: Pick<Recipe, "title" | "kana" | "genre">[] = [
  { title: "しょうが焼き", kana: "しょうがやき", genre: "主菜" },
  { title: "豚汁", kana: "とんじる", genre: "汁物" },
  { title: "キャベツ炒め", kana: "きゃべついため", genre: "副菜" },
  { title: "豚キムチ炒め", kana: "ぶたきむちいため", genre: "主菜" },
];

describe("searchRecipes", () => {
  it("returns all recipes when the query is empty", () => {
    expect(searchRecipes(recipes, "")).toEqual(recipes);
    expect(searchRecipes(recipes, "   ")).toEqual(recipes);
  });

  it("matches a title substring", () => {
    expect(
      searchRecipes(recipes, "しょうが").map((recipe) => recipe.title),
    ).toEqual(["しょうが焼き"]);
  });

  it("matches a kana substring", () => {
    expect(
      searchRecipes(recipes, "とんじる").map((recipe) => recipe.title),
    ).toEqual(["豚汁"]);
  });

  it("ignores dakuten and handakuten", () => {
    expect(
      searchRecipes(recipes, "しようかやき").map((recipe) => recipe.title),
    ).toEqual(["しょうが焼き"]);
    expect(
      searchRecipes(recipes, "とんしる").map((recipe) => recipe.title),
    ).toEqual(["豚汁"]);
  });

  it("treats small kana as large kana", () => {
    expect(
      searchRecipes(recipes, "きやべつ").map((recipe) => recipe.title),
    ).toEqual(["キャベツ炒め"]);
  });

  it("ジャンルと検索語は AND で絞り込む", () => {
    const byGenre = filterByGenre(recipes, "主菜");
    expect(
      searchRecipes(byGenre, "きむち").map((recipe) => recipe.title),
    ).toEqual(["豚キムチ炒め"]);
    expect(searchRecipes(byGenre, "とんじる")).toEqual([]);
  });
});

describe("filterByGenre", () => {
  it("returns all recipes for all", () => {
    expect(filterByGenre(recipes, "all")).toEqual(recipes);
  });

  it("keeps only the matching genre in the original order", () => {
    expect(
      filterByGenre(recipes, "主菜").map((recipe) => recipe.title),
    ).toEqual(["しょうが焼き", "豚キムチ炒め"]);
    expect(
      filterByGenre(recipes, "汁物").map((recipe) => recipe.title),
    ).toEqual(["豚汁"]);
  });

  it("returns an empty list when no recipe has the genre", () => {
    expect(filterByGenre(recipes, "デザート")).toEqual([]);
  });
});
