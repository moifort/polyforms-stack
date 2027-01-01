---
id: phone-of-one-account
risk: review
stacks: [backend, ios, android]
rule: rules/09-backend.md#scheduled-routes
---

For a project that sends notifications from its server. Nothing to do in the others, nor where registering a device
already takes it from the other accounts.

```bash
grep -rniE 'registerDevice|deviceToken|unregister|onNewToken|lastSent' server ios android --include='*.ts' --include='*.swift' --include='*.kt'
```

1. **Server.** One document per device: nothing more to do, the last account wins. Tokens in a list of the account:
   a field of plain strings beside it, the search of the other accounts at each registration, and its index. An old
   document gets the field at its account's next launch; no pass rewrites them.
2. **App.** At sign-out it asks the server to forget the device, **while the session still answers**, and forgets the
   token it remembers having sent. At sign-in it sends the token again, even unchanged.
3. No token in a log line, on either side.

Verify: one phone registered for A then for B no longer gets A's alerts, and A's other device still does. In the app,
sign out then in with another account, without a relaunch: the token is sent twice.
