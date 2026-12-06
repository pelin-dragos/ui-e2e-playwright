# 0007. Publish the report with our own steps

**Context.** The merged Playwright report is published to GitHub Pages. Common deployment actions are third-party code that would run with write access to the repository.

**Decision.** The publish job runs plain `git`: it downloads the report artifact, commits it to a fresh repository and force-pushes `gh-pages` using the job's own token. Only that job has `contents: write`; every other job is read-only. Every action in the workflow is pinned to a full commit SHA, and Dependabot proposes updates.

**Consequences.**

- No third-party code ever holds a write token; the whole publish step is twelve readable lines.
- Only the latest report is kept (the branch is replaced), because Playwright reports carry no history; the artifacts of earlier runs stay for 14 days.
- Cost: we maintain the step ourselves.
