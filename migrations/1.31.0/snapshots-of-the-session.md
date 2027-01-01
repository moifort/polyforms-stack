---
id: snapshots-of-the-session
risk: review
stacks: [ios, android]
rule: rules/10-ios.md#snapshots
---

An answer that lands after the sign-out writes the previous account's screen back on disk, and the next account opens
on it. Look for the writes, then for where each value was asked:

```bash
grep -rnE 'SnapshotCaches|func write\(_ value: Value\)|[cC]ache\??\.write\(' ios --include='*.swift'
grep -rnE 'SnapshotCache|cacheDir' android --include='*.kt'
```

**iOS.** Copy the guard of the package's `Shared/SnapshotCache.swift` into the project's own: `Session`, `session`,
`clear()` and `keep` under one lock, and `write(_:askedIn:)`, without a default value, so that the compiler names
every call left. In each, `let session = SnapshotCaches.session` stands **before** the request, outside the
`Task.detached` that writes. A cache written under another name, and every other file put in the same folder, goes
through the same guard. A copy kept in memory is emptied by `clear()` and compares the same number. No version is
bumped: what is on disk stays readable.

**Android.** The write runs in a scope of the account, taken before the request and cancelled before the folder is
cleared, and asks whether it is still active under the lock `clear()` takes. Nothing to do where all three hold.

Verify, in the unit tests: a value asked, then `clear()`, then its late write: `read()` gives nothing, and a write of
the next account passes. The first fails without the guard (`SnapshotCacheTests.swift` in the package).
