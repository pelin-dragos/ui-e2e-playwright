import type { Locator, Page } from "@playwright/test";

/* The brand list and the add form in the administration area. */
export class AdminBrands {
  readonly name: Locator;
  readonly slug: Locator;
  readonly save: Locator;
  readonly saved: Locator;
  readonly rows: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId("name");
    this.slug = page.getByTestId("slug");
    this.save = page.getByTestId("brand-submit");
    this.saved = page.getByTestId("brand-saved");
    this.rows = page.locator("table tbody tr");
  }

  async openList(): Promise<void> {
    await this.page.goto("/admin/brands");
  }

  async openAdd(): Promise<void> {
    await this.page.goto("/admin/brands/add");
  }

  async add(name: string, slug: string): Promise<void> {
    await this.openAdd();
    await this.name.fill(name);
    await this.slug.fill(slug);
    await this.save.click();
  }
}
