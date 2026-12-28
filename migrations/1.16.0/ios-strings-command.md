---
id: ios-strings-command
risk: review
stacks: [ios]
rule: rules/08-copy.md#localisation
check: "grep -q '\"ios:strings\"' package.json && test -f scripts/check-strings.ts && grep -q 'check-strings.ts' .github/workflows/build-ios.yml"
---

**How to find it.** `bunx stack doctor` names a missing command. The script and the CI step are looked for with
the check above: a project may hold one without the others.

**How to fix it.** Take what is missing, never what is already there under the same role:

1. `scripts/check-strings.ts`, from `node_modules/@moifort/stack/templates/ios/scripts/`, with the app's name
   and slug in place of `{{APP_NAME}}` and `{{APP_SLUG}}`. `CATALOGUES` holds the path of each catalogue:
   point it at the project's (`Resources/Localizable.xcstrings` for instance), and add the one of an
   extension with its own strings.
2. The `ios:strings` line of `node_modules/@moifort/stack/templates/ios/package.merge.json`, with the derived
   data path the project builds in.
3. The last step of the `ios` job in `.github/workflows/build-ios.yml`, `Every string has its source language
   and its English`, after the build whose derived data it reads.

**The first run** needs a build: `bun run ios:build`, then `bun run ios:strings --write`, and the English of
each key it lists. On a machine without Xcode the CI step gives the list. A screen only debug builds
show goes to `LEFT_OUT`, by its file and with the reason. A sentence a reader can see is translated, never
left out.

A project that serves other languages than French and English adapts the two the script writes and asks for.

Verify: remove one English translation on a trial commit. `📱 iOS` fails and names the sentence.
