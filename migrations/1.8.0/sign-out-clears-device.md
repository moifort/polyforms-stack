---
id: sign-out-clears-device
risk: review
stacks: [ios, android]
rule: rules/10-ios.md#signing-out-leaves-nothing-of-the-account
---

Applies to an app with local notifications, alarms, widgets or Live Activities.

1. List what is scheduled or drawn outside the app:
   `grep -rnE "UNUserNotificationCenter|ActivityKit|WidgetCenter" ios --include=*.swift` and
   `grep -rnE "AlarmManager|NotificationManager|AppWidget|BroadcastReceiver" android --include=*.kt`.
2. Signing out and deleting the account cancel what carries the account's data, and only that. Nothing
   schedules it again while nobody is signed in, after a reboot included.
3. Android: each `BroadcastReceiver` that filters tests `intent.action` in `onReceive`, and its list holds
   the app's own actions. Unit test: system actions, own actions, an unknown one.

Verify: a unit test signs out, relaunches, and finds nothing pending on each platform.
