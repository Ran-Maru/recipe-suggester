import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";
import { renderApp } from "../test/renderApp.tsx";
import { MIN_TOUCH_TARGET_PX, TOUCH_ICON_PX } from "../touchTarget.ts";

const MEMO_TEXT = "破れたり余ったキャベツを鍋に入れるとたくさん食べれて嬉しい";

/** タップ相当。iOS Safari と同じく、フォーカスは移さない。 */
function tap(element: Element) {
  element.dispatchEvent(
    new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }),
  );
  if (element instanceof HTMLElement) {
    element.click();
  }
}

const GENRE_CHIP_LABELS = [
  "すべて",
  "主菜",
  "副菜",
  "汁物",
  "主食",
  "デザート",
  "ドレッシング",
] as const;

async function selectGenre(name: (typeof GENRE_CHIP_LABELS)[number]) {
  await page
    .getByRole("radiogroup", { name: "ジャンルで絞り込む" })
    .getByText(name, { exact: true })
    .click();
}

function documentWidth() {
  return {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  };
}

describe("一覧ページ", () => {
  it("テーブルのヘッダーと行が表示される", async () => {
    await renderApp("/recipes");

    await expect
      .element(page.getByRole("heading", { name: "レシピ一覧" }))
      .toBeVisible();
    await expect
      .element(page.getByText("メニュー名", { exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByText("リンク", { exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByText("コピー", { exact: true }))
      .not.toBeVisible();
    await expect.element(page.getByText("メモ", { exact: true })).toBeVisible();
    await expect
      .element(page.getByText("ジャンル", { exact: true }))
      .not.toBeVisible();
    await expect
      .element(page.getByText("No", { exact: true }))
      .not.toBeVisible();
    await expect
      .element(
        page.getByRole("cell", { name: "しょうが焼き 主菜", exact: true }),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByRole("link", { name: "しょうが焼きのレシピサイトを開く" }),
      )
      .toBeVisible();
    await expect
      .poll(() =>
        page.getByRole("button", { name: "しょうが焼きのURLをコピー" }).query(),
      )
      .toBeNull();
    await expect
      .poll(() =>
        page.getByRole("button", { name: "しょうが焼きのメモ" }).query(),
      )
      .toBeNull();
  });

  it("検索欄の下にジャンルのチップ行を出す", async () => {
    await renderApp("/recipes");

    const group = page.getByRole("radiogroup", { name: "ジャンルで絞り込む" });
    await expect.element(group).toBeVisible();
    for (const name of GENRE_CHIP_LABELS) {
      await expect
        .element(page.getByRole("radio", { name }))
        .toBeInTheDocument();
    }
    await expect
      .element(page.getByRole("radio", { name: "すべて" }))
      .toBeChecked();

    const searchRect = page
      .getByRole("textbox", { name: "レシピを検索" })
      .element()
      .getBoundingClientRect();
    const groupRect = group.element().getBoundingClientRect();
    expect(groupRect.top).toBeGreaterThanOrEqual(searchRect.bottom);
  });

  it("メニュー名の下にジャンルのバッジを出す", async () => {
    await renderApp("/recipes");

    const cell = page.getByRole("cell", {
      name: "しょうが焼き 主菜",
      exact: true,
    });
    await expect.element(cell).toBeVisible();
    const badge = cell.getByText("主菜", { exact: true });
    await expect.element(badge).toBeVisible();

    const titleRect = cell.element().getBoundingClientRect();
    const badgeRect = badge.element().getBoundingClientRect();
    expect(badgeRect.top).toBeGreaterThan(titleRect.top);
    expect(badgeRect.bottom).toBeLessThanOrEqual(titleRect.bottom);
  });

  it("ジャンルのチップで絞り込める", async () => {
    await renderApp("/recipes");

    await selectGenre("汁物");

    await expect
      .element(page.getByRole("cell", { name: "豚汁 汁物", exact: true }))
      .toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("cell", { name: "しょうが焼き 主菜", exact: true })
          .query(),
      )
      .toBeNull();
    await expect
      .element(page.getByRole("radio", { name: "汁物" }))
      .toBeChecked();
  });

  it("ジャンルと検索語を併用でき、ジャンルを変えても検索語は残る", async () => {
    await renderApp("/recipes");

    const searchInput = page.getByRole("textbox", { name: "レシピを検索" });
    await searchInput.fill("きのこ");
    await selectGenre("主食");

    await expect
      .element(
        page.getByRole("cell", { name: "長野きのこパスタ 主食", exact: true }),
      )
      .toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("cell", {
            name: "鮭ときのこのクリームスープ 汁物",
            exact: true,
          })
          .query(),
      )
      .toBeNull();

    await selectGenre("汁物");
    await expect.element(searchInput).toHaveValue("きのこ");
    await expect
      .element(
        page.getByRole("cell", {
          name: "鮭ときのこのクリームスープ 汁物",
          exact: true,
        }),
      )
      .toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("cell", { name: "長野きのこパスタ 主食", exact: true })
          .query(),
      )
      .toBeNull();
  });

  it("「すべて」を選ぶと全ジャンルに戻る", async () => {
    await renderApp("/recipes");

    await selectGenre("汁物");
    await expect
      .poll(() =>
        page
          .getByRole("cell", { name: "しょうが焼き 主菜", exact: true })
          .query(),
      )
      .toBeNull();

    await selectGenre("すべて");
    await expect
      .element(
        page.getByRole("cell", { name: "しょうが焼き 主菜", exact: true }),
      )
      .toBeVisible();
  });

  it("ジャンルと検索語の組み合わせで0件のときメッセージを出す", async () => {
    await renderApp("/recipes");

    await page.getByRole("textbox", { name: "レシピを検索" }).fill("しょうが");
    await selectGenre("デザート");

    await expect
      .element(page.getByText("該当するレシピがありません"))
      .toBeVisible();
  });

  it("タイトルで絞り込める", async () => {
    await renderApp("/recipes");

    await page.getByRole("textbox", { name: "レシピを検索" }).fill("しょうが");

    await expect
      .element(
        page.getByRole("cell", { name: "しょうが焼き 主菜", exact: true }),
      )
      .toBeVisible();
    await expect
      .poll(() =>
        page.getByRole("cell", { name: "豚汁 汁物", exact: true }).query(),
      )
      .toBeNull();
  });

  it("検索をクリアすると全件に戻る", async () => {
    await renderApp("/recipes");

    const searchInput = page.getByRole("textbox", { name: "レシピを検索" });
    await searchInput.fill("とんじる");
    await expect
      .element(page.getByRole("cell", { name: "豚汁 汁物", exact: true }))
      .toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("cell", { name: "しょうが焼き 主菜", exact: true })
          .query(),
      )
      .toBeNull();

    await page.getByRole("button", { name: "検索をクリア" }).click();
    await expect.element(searchInput).toHaveValue("");
    await expect
      .element(
        page.getByRole("cell", { name: "しょうが焼き 主菜", exact: true }),
      )
      .toBeVisible();
  });

  it("該当なしのときメッセージを表示する", async () => {
    await renderApp("/recipes");

    await page
      .getByRole("textbox", { name: "レシピを検索" })
      .fill("存在しないレシピ名");

    await expect
      .element(page.getByText("該当するレシピがありません"))
      .toBeVisible();
    expect(page.getByText("メニュー名", { exact: true }).query()).toBeNull();
  });

  it("ページがビューポート幅を超えない", async () => {
    await renderApp("/recipes");

    await expect
      .element(
        page.getByRole("cell", { name: "しょうが焼き 主菜", exact: true }),
      )
      .toBeVisible();

    const { scrollWidth, clientWidth } = documentWidth();
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });

  it("アイコンボタンと検索欄がスマホのタップ領域を満たす", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    const openLink = page.getByRole("link", {
      name: "しょうが焼きのレシピサイトを開く",
    });
    const searchInput = page.getByRole("textbox", { name: "レシピを検索" });

    await expect.element(memoButton).toBeVisible();
    await expect.element(openLink).toBeVisible();

    const memoRect = memoButton.element().getBoundingClientRect();
    expect(memoRect.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(memoRect.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    const openRect = openLink.element().getBoundingClientRect();
    expect(openRect.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(openRect.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    const searchRect = searchInput.element().getBoundingClientRect();
    expect(searchRect.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    const memoIcon = memoButton.element().querySelector("svg");
    expect(memoIcon).not.toBeNull();
    expect(Number(memoIcon?.getAttribute("width"))).toBe(TOUCH_ICON_PX);
    expect(Number(memoIcon?.getAttribute("height"))).toBe(TOUCH_ICON_PX);

    await searchInput.fill("しょうが");
    const clearButton = page.getByRole("button", { name: "検索をクリア" });
    await expect.element(clearButton).toBeVisible();

    const clearRect = clearButton.element().getBoundingClientRect();
    expect(clearRect.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    expect(clearRect.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);

    const clearIcon = clearButton.element().querySelector("svg");
    expect(clearIcon).not.toBeNull();
    expect(Number(clearIcon?.getAttribute("width"))).toBe(TOUCH_ICON_PX);
  });

  it("メモはタップで開き、もう一度タップすると閉じる", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    await expect.element(memoButton).toBeVisible();

    tap(memoButton.element());
    await expect
      .element(page.getByRole("tooltip"))
      .toHaveTextContent(MEMO_TEXT);

    tap(memoButton.element());
    await expect.poll(() => page.getByRole("tooltip").query()).toBeNull();
  });

  it("メモは外側をタップすると閉じる", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    await expect.element(memoButton).toBeVisible();

    tap(memoButton.element());
    await expect.element(page.getByRole("tooltip")).toBeVisible();

    tap(document.body);
    await expect.poll(() => page.getByRole("tooltip").query()).toBeNull();
  });

  it("メモは Escape で閉じる", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    await expect.element(memoButton).toBeVisible();

    tap(memoButton.element());
    await expect.element(page.getByRole("tooltip")).toBeVisible();

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.getByRole("tooltip").query()).toBeNull();
  });

  it("メモはマウスでクリックしても開いたまま", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    await memoButton.click();

    await expect
      .element(page.getByRole("tooltip"))
      .toHaveTextContent(MEMO_TEXT);
  });

  it("メモがある行はホバーで文面を出す", async () => {
    await renderApp("/recipes");

    const memoButton = page.getByRole("button", {
      name: "ロールキャベツのメモ",
    });
    await expect.element(memoButton).toBeVisible();
    await memoButton.hover();

    await expect
      .element(page.getByRole("tooltip"))
      .toHaveTextContent(MEMO_TEXT);
  });

  it("ジャンルのチップがスマホのタップ領域を満たし、横にはみ出さない", async () => {
    await renderApp("/recipes");

    for (const name of GENRE_CHIP_LABELS) {
      const radio = page.getByRole("radio", { name });
      await expect.element(radio).toBeInTheDocument();
      const element = radio.element();
      const label =
        element instanceof HTMLInputElement ? element.labels?.[0] : undefined;
      expect(label).toBeDefined();
      expect(label?.getBoundingClientRect().height).toBeGreaterThanOrEqual(
        MIN_TOUCH_TARGET_PX,
      );
    }

    await selectGenre("ドレッシング");
    const { scrollWidth, clientWidth } = documentWidth();
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });

  it("検索入力中もページがビューポート幅を超えない", async () => {
    await renderApp("/recipes");

    await page
      .getByRole("textbox", { name: "レシピを検索" })
      .fill("しょうがやきとんじる");
    await expect
      .element(page.getByRole("button", { name: "検索をクリア" }))
      .toBeVisible();

    const { scrollWidth, clientWidth } = documentWidth();
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });
});
