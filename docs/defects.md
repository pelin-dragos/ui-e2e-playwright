# Defect register

Defects of Toolshop 2.0 found through the browser. Each has an expected-failure test in
`tests/e2e/defects.spec.ts` (`DEF-nnn`) that asserts the **correct** behaviour. The test fails today;
the day the defect is fixed it starts failing the build, and the entry moves to "Fixed". IDs use the
`UI-` prefix so they never collide with the `DEF-nnn` of the API test project.

How they were found: an automatic accessibility scan (axe, WCAG 2.0 and 2.1, levels A and AA) of six
pages, then each finding confirmed by reading the element in the page. Automatic scans find only
part of the problems; this list is what the scan can find, not a full audit. Severity is the
scanner's impact rating, not a judgement of mine about users.

Application version: Toolshop 2.0 (tag `2.0`), UI built from `sprint5/UI`.

## Open

### UI-DEF-001 The language switcher is hidden from assistive technology but can be focused

- **Pages:** all (it is in the header). **Rule:** `aria-hidden-focus`, serious.
- **Observed:** the button `data-test="language-select"` has `aria-hidden="true"` and is still focusable.
- **Expected:** a focusable element is not hidden from assistive technology; either remove `aria-hidden` or take the button out of the tab order.
- **Effect:** a screen-reader user can tab onto a control that is announced as nothing.
- **Test:** `DEF-001`.

### UI-DEF-002 The show-password button has no accessible name

- **Pages:** sign-in, registration. **Rule:** `button-name`, critical.
- **Observed:** `<button type="button" class="btn btn-outline-secondary">` next to the password field has no text, label or `aria-label`.
- **Expected:** a name such as "Show password".
- **Test:** `DEF-002`.

### UI-DEF-003 Product images on a category page have no text alternative

- **Pages:** category pages (checked: hand tools). **Rule:** `image-alt`, critical.
- **Observed:** `<img class="card-img-top" src="assets/img/products/hammer01.avif">` has no `alt`. The same cards on the home page are not reported, so the category template differs.
- **Expected:** an `alt` text, or an empty `alt` when the image is decorative.
- **Test:** `DEF-003`.

### UI-DEF-004 The sort list on a category page has no accessible name

- **Pages:** category pages. **Rule:** `select-name`, critical.
- **Observed:** `<select data-test="sort">` has no label. On the home page the same list has `aria-label="sort"`.
- **Expected:** the same label as on the home page.
- **Test:** `DEF-004`.

### UI-DEF-005 A list is placed directly inside another list

- **Pages:** home (category filter), registration (password rules), category. **Rule:** `list`, serious.
- **Observed:** a `<ul>` is a direct child of a `<ul>`, which is invalid HTML; screen readers may announce the list wrongly.
- **Expected:** the nested list sits inside a `<li>`.
- **Test:** `DEF-005`.

## Candidates, not yet reproduced

- **Checkout address overwritten by the saved address.** On the address step the application fetches the customer's saved address and writes it into the form. If the answer arrives after the user has typed, the typed values are replaced and the order is refused (422, billing street and city required) with nothing shown on the page. Seen once while typing at machine speed; not reproduced on purpose. It needs a controlled reproduction (delay the `GET /users/me` answer) before it gets an ID.

## Fixed

None yet.
