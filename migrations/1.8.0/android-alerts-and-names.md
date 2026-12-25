---
id: android-alerts-and-names
risk: review
stacks: [android]
rule: rules/19-android.md#receivers-and-alerts
---

1. The server's FCM message carries `data.kind` and `data.body` beside `data.link`, with a test that reads
   them. The app opens on what the alert announced from those keys. Older builds ignore them.
2. The shared button that takes an icon alone sets `contentDescription` in its semantics, not only
   `onClickLabel`. A button that shows a text sets none.
3. Rows an end-to-end test cannot tell apart by their label carry a `testTag` under
   `testTagsAsResourceId`.

A change of a shared component is read on screen with TalkBack's tree, and the flows that touch its
label are played.
