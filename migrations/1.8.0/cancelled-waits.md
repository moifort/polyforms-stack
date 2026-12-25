---
id: cancelled-waits
risk: review
stacks: [ios]
rule: rules/10-ios.md#viewmodel-and-client
check: bun scripts/check-ios-components.ts
---

Copy the loop check (`deafLoops` and the lines that run it) from
`node_modules/@moifort/stack/templates/ios/scripts/check-ios-components.ts` into the project's, and run
it. Each loop it lists waits with `try? await Task.sleep` without reading `Task.isCancelled`: add it to
the condition, or let the sleep throw. `// never cancelled: <why>` above the loop only for a task
nothing cancels.

Then read the ViewModels that reload after a slow call: a gesture made meanwhile stays, with a test.
