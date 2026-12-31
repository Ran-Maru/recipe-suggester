import { expectRecipeUrl } from "./support/clipboard.ts";
import { expect, test } from "./fixtures.ts";

test.describe("一覧ページ", () => {
  test("リンクをコピーできる", async ({
    recipeListPage,
    browserName,
    isMobile,
  }) => {
    test.skip(browserName === "webkit", "WebKit lacks clipboard API support");
    test.skip(isMobile, "スマホ幅ではコピー列を出さない");

    await recipeListPage.goto();
    const clipboardText = await recipeListPage.copyFirstRecipeUrl();
    expectRecipeUrl(clipboardText);
  });

  test("ジャンルのチップで絞り込める", async ({ recipeListPage, page }) => {
    await recipeListPage.goto();
    await expect(recipeListPage.recipeLink("しょうが焼き")).toBeVisible();

    await recipeListPage.selectGenre("汁物");
    await expect(recipeListPage.recipeLink("豚汁")).toBeVisible();
    await expect(recipeListPage.recipeLink("しょうが焼き")).toHaveCount(0);

    await recipeListPage.searchInput.fill("みそしる");
    await expect(recipeListPage.recipeLink("かきたま味噌汁")).toBeVisible();
    await expect(recipeListPage.recipeLink("豚汁")).toHaveCount(0);

    await recipeListPage.selectGenre("主菜");
    await expect(page.getByText("該当するレシピがありません")).toBeVisible();

    await recipeListPage.selectGenre("すべて");
    await expect(recipeListPage.recipeLink("かきたま味噌汁")).toBeVisible();
    await expect(page.getByText("該当するレシピがありません")).toHaveCount(0);
  });
});
