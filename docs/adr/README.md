# Architecture decision records

Short notes on choices that someone will ask about. Format: context, decision, consequences. Status is `accepted` unless said otherwise.

| #                                                               | Decision                                               |
| --------------------------------------------------------------- | ------------------------------------------------------ |
| [0001](0001-serve-the-ui-as-a-static-build.md)                  | Serve the UI as a static build, not `ng serve`         |
| [0002](0002-components-and-fixtures-instead-of-page-objects.md) | Component classes and fixtures instead of page objects |
| [0003](0003-no-retries-no-shards.md)                            | No retries; browsers in a matrix, tests not sharded    |
| [0004](0004-visual-baselines-only-from-the-container.md)        | Visual baselines only from the container               |
| [0005](0005-known-defects-are-expected-failures.md)             | Known defects are expected-failure tests               |
| [0006](0006-accessibility-only-a-change-fails.md)               | Accessibility: only a change fails                     |
| [0007](0007-publish-the-report-without-third-party-actions.md)  | Publish the report with our own steps                  |
