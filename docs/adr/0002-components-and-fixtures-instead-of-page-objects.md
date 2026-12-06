# 0002. Component classes and fixtures instead of page objects

**Context.** The classic page object is one class per page. Pages share most of what tests touch (the header, the product cards), so page objects either duplicate it or inherit it, and grow large.

**Decision.** Small classes for the parts of the interface that repeat: `Header`, `LoginForm`, `ProductGrid`, `Catalogue`, `Cart`, `CheckoutSteps`, `ContactForm`, `RegisterForm`, `AdminBrands`. They hold locators and actions, never assertions. Playwright fixtures create them and hand them to tests by name. Setup that is not a component (a customer, a signed-in page, a product to buy, cleanup) is also a fixture.

**Consequences.**

- A change in the application is made in one place; a test reads as a story, and the assertion stays in the test.
- A fixture can clean up after a failed test, which a page object cannot.
- Cost: no single class per page to point to; a newcomer learns the fixture list (`src/fixtures.ts`) instead.
