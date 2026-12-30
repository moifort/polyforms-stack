---
id: e2e-own-app
risk: review
stacks: [android]
rule: routines/e2e-nightly.md#the-setup-this-routine-assumes
---

Applies to a project whose end-to-end tests run on a phone that also holds the owner's own install of the app.

1. **The flows.** None ends on `launchApp` without waiting for a screen of the app. A unit test reads every
   flow and refuses one that does; check it on a flow changed for the test.
2. **The runner**, when the project has its own: it reads the app in front before each read and each touch.
   Another app in front: the test app is brought back and no element of the other is returned; if the other
   stays, the flow fails. Its unit test plays both.
3. **Maestro alone**: there is no such guard. Write it in the report of the nightly run, and do step 1.

The package ships no runner. Verify with a whole green suite. A capture already taken of the owner's app is
deleted, and said so without describing it.
