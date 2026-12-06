# 0004. Visual baselines only from the container

**Context.** Screenshots differ between operating systems (fonts, anti-aliasing). A baseline made on a laptop fails everywhere else, and a tolerance big enough to hide that also hides real changes.

**Decision.** Baselines are made and updated only inside the official Playwright image of the same version as the dependency (`mcr.microsoft.com/playwright:v<version>-noble`), through `npm run test:visual:update`. The visual tests are their own project and are not part of `npm test`. Four static pages are covered; pages whose content is data are not.

**Consequences.**

- Baselines made in Docker Desktop on Windows matched on a GitHub runner with no tolerance, in every run so far.
- A Playwright update changes the image; Dependabot groups the Playwright packages so that update is reviewed on its own, with the baselines.
- The container reaches the application on the host through a Chromium host-resolver rule, because the UI is built to call `localhost`.
- Cost: a 1.5 GB image to pull, and a manual, reviewed step to change a baseline.
