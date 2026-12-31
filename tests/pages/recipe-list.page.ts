import type { Locator, Page } from "@playwright/test";
import { grantClipboard, readClipboard } from "../support/clipboard.ts";

export class RecipeListPage {
  readonly page: Page;
  readonly copyButtons: Locator;
  readonly genreChips: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.copyButtons = page.getByRole("button", { name: /のURLをコピー$/u });
    this.genreChips = page.getByRole("radiogroup", {
      name: "ジャンルで絞り込む",
    });
    this.searchInput = page.getByRole("textbox", { name: "レシピを検索" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/recipes");
  }

  async selectGenre(name: string): Promise<void> {
    await this.genreChips.getByText(name, { exact: true }).click();
  }

  recipeLink(title: string): Locator {
    return this.page.getByRole("link", {
      name: `${title}のレシピサイトを開く`,
    });
  }

  async copyFirstRecipeUrl(): Promise<string> {
    await grantClipboard(this.page);
    await this.copyButtons.first().click();
    return readClipboard(this.page);
  }
}
