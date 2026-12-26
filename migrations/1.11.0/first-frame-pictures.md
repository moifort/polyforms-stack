---
id: first-frame-pictures
risk: review
stacks: [ios, android]
rule: rules/10-ios.md#snapshots
---

Find the pictures read or decoded from disk while a screen opens, on each app the project has:

- `grep -rnE "UIImage\(contentsOfFile|Data\(contentsOf|CGImageSource" ios --include=*.swift`;
- `grep -rnE "BitmapFactory\.decode|readBytes\(\)|\.inputStream\(\)" android --include=*.kt`.

Keep those called off the main thread. One reached from a `body`, the `init` of a view or of a view
model, a composable or a `remember` moves: the first frame shows what memory holds or the
placeholder, the read and the decoding run off the main thread, the picture fades in. A screen opened
often may have its pictures prepared a few seconds after launch, two or three at most: they stay in
memory.

Verify: on Android, `StrictMode` in a debug build stays silent when the screen opens. On both, open the
screen just after launch, before anything was prepared: the picture fades in and nothing is stuck.
