---
id: apple-button-ring
risk: safe
stacks: [ios]
rule: rules/10-ios.md
check: "! grep -rq 'disabled(isSigningIn)' ios --include='*.swift'"
---

The login screen is the file that holds the button: `grep -rln "SignInWithAppleButton" ios --include='*.swift'`.
`grep -rn "disabled(isSigningIn)" ios --include='*.swift'` with no answer, and the button already in `WorkingLabel`:
nothing to do. The reference is the template's `Features/Auth/LoginScreen.swift`.

1. Wrap `SignInWithAppleButton` in `WorkingLabel { … }`, then apply, in order, `.foregroundStyle(<ring colour: .white
   on a black button, .black on a white one>)`, `.environment(\.workingRingSize, 22)`, `.frame(height: <the button's
   height>)`, `.background(<the button's colour>, in: .capsule)`, `.clipShape(.capsule)`,
   `.actionWorking(isSigningIn)`. Remove `.disabled(isSigningIn)`.
2. Move `isSigningIn = true` from `handle(_:)` to the first lines of the request closure, with `error = nil`, and keep
   only `defer { isSigningIn = false }` in `handle(_:)`.
3. Add `catch ASAuthorizationError.canceled {}` before the generic `catch`: a closed sheet is not an error.
4. A project that already draws its own overlay over the button replaces it the same way.

Verify: `bun run ios:build`, then tap the button on the simulator: the ring shows after 300 ms on the button, which
never greys, and `grep -rn "disabled(isSigningIn)" ios --include='*.swift'` answers nothing.
