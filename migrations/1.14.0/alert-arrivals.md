---
id: alert-arrivals
risk: review
stacks: [backend, android]
rule: rules/19-android.md#receivers-and-alerts
---

1. **The tag, on the server and in the app.** `grep -rnE "\btag\b" server --include=*.ts` in the code that sends
   to FCM, and `grep -rnE "\.notify\(" android --include=*.kt` for the alerts the app draws. A tag that
   holds the kind of the alert goes away, or names the object when the new alert really replaces the
   old one. A unit test of the FCM message refuses a tag equal to the kind.
2. **The launch intent.** In each activity that reads `intent` in `onCreate` to open a page, a link or a shared
   photo, the reading goes behind `if (savedInstanceState == null)`. `onNewIntent` does not change. A
   `MutableSharedFlow(replay = 1)` that carries the route is emptied once the value is taken, and what
   must survive a rotation lives in a `ViewModel` or a saved state.

Verify: a unit test takes a route, collects again and receives nothing. On a phone, two alerts of one kind
sent one after the other both stay, and a page opened by an alert, left by the back gesture, does not
come back when the phone turns.
