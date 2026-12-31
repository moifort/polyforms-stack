---
id: failed-read-unknown
risk: review
stacks: [ios, android]
rule: rules/10-ios.md#loading-and-failures
---

Look for a failure taken for an absence, where the answer is **kept** (a cache, a view model, a dictionary by
identifier) or **chooses a screen** (first launch, no plan, empty library):

```bash
grep -rnE 'try\? await' ios --include='*.swift'
grep -rnE 'getOrNull\(\)|getOrDefault\(|getOrElse' android --include='*.kt'
```

For each, read what `nil` or `null` means after it. Nothing to do when the value is only drawn, or when the
failure is told apart one level below. Otherwise the failure gets its own state and is asked again, at the
next appearance or by the retry of the screen, and an absence the server confirmed is asked once. Check
first that a cache below does not already hold the absence, or each display costs a call.

One test per place fixed: a source that fails then answers shows the value the second time, and a confirmed
absence asks the server once. `try?` is not forbidden, and no check looks for it. A place left as it is
is named in the pull request with the reason.
