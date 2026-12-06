# 0001. Serve the UI as a static build, not `ng serve`

**Context.** Upstream starts the Angular UI with `ng serve`, which builds on start and watches files. The tests need the UI up in a few minutes and unchanging.

**Decision.** Build the UI once in Docker (`npm ci --legacy-peer-deps`, `ng build --configuration development`) and serve the files with nginx. The stack has its own Compose project, repeated from the API project instead of shared, so each project starts with one command on its own.

**Consequences.**

- A cold build took 55 s (dependencies 25 s, build 21 s); the image is 140 MB; the whole stack from a clean clone started in 226 s locally and about 3.5 minutes on a GitHub runner.
- The UI behaves like a deployed site and has no file watcher.
- The built UI calls `http://localhost:8091`, which the visual tests in a container had to handle with a host-resolver rule (ADR 0004).
- Cost: a small Compose file is duplicated between the two projects.
