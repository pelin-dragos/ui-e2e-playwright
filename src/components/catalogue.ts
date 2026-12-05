import type { Locator, Page } from "@playwright/test";

/* The filter column and result area of the home page: search, sort, and the "no results" notice. */
export class Catalogue {
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly searchCaption: Locator;
  readonly noResults: Locator;
  readonly sort: Locator;

  constructor(private readonly page: Page) {
    this.searchBox = page.getByTestId("search-query");
    this.searchButton = page.getByTestId("search-submit");
    this.searchCaption = page.getByTestId("search-caption");
    this.noResults = page.getByTestId("no-results");
    this.sort = page.getByTestId("sort");
  }

  /** Searches and waits for the answer, so the caller reads the new result and not the old one. */
  async search(term: string): Promise<void> {
    const answered = this.page.waitForResponse(
      (r) => r.url().includes("/products/search") && r.request().method() === "GET",
    );
    await this.searchBox.fill(term);
    await this.searchButton.click();
    await answered;
  }

  /** Sorts by a value of the sort list, such as `price,asc`, and waits for the new order. */
  async sortBy(value: string): Promise<void> {
    const answered = this.page.waitForResponse(
      (r) => r.url().includes("/products") && r.url().includes("sort="),
    );
    await this.sort.selectOption(value);
    await answered;
  }
}
