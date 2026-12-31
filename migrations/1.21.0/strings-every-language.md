---
id: strings-every-language
risk: review
stacks: [ios]
rule: rules/08-copy.md#localisation
check: "! test -f scripts/check-strings.ts || grep -q 'LANGUAGES = ' scripts/check-strings.ts"
---

Take `node_modules/@moifort/stack/templates/ios/scripts/check-strings.ts` in place of the project's, with the
app's name and slug for `{{APP_NAME}}` and `{{APP_SLUG}}`, and keep the project's `CATALOGUES` and `LEFT_OUT`. Set
`LANGUAGES` to every language the app serves beside the source (`SERVED_LANGUAGES` of `stack.config.json`, and
the `.lproj` or `knownRegions` of the Xcode project). A script the project already adapted to its languages
stays, if it names each faulty string and each language it lacks: only the constant takes that name.

Then run it on a build (`bun run ios:strings`, or the step of `build-ios` on a machine without Xcode):

- a string without one of the languages is translated, never exempted to turn the check green;
- `"shouldTranslate" : false` is for a name or a format that reads the same everywhere. The run counts and
  names them: read the list again once;
- before a string the code no longer says is dropped by `--write`, look for it in the Kotlin code
  (`grep -rnF "<the string>" android --include='*.kt'`): Android reads the same catalogue. The script says so for a
  literal, not for a string with a value inside. Texts of a `#Preview` leave with `Text(verbatim:)`.

Verify: remove one translation of one language on a trial commit. `📱 iOS` fails, naming the string and the
language.
