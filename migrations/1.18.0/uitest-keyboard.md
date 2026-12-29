---
id: uitest-keyboard
risk: review
stacks: [ios]
rule: rules/10-ios.md#previews-and-tests
---

Applies to a project with a UI test target (XCUITest). `grep -rn "typeText" ios --include=*.swift` lists the
places that type.

1. One function shared by the pages (`typeOrFail` in the base test case, for instance) taps the field, types,
   fails when the field's value is not the text, then taps the field again. Each place followed by a tap on a
   button goes through it, or folds the keyboard. No second tap on the button, no assertion removed. Typing
   again in the field asks for the caret first.
2. The script that runs the suite exports the captures of a scenario that failed once, even when its second
   try is green: a `failures/` folder in the report.

The cause is probable, not observed: forty repetitions on a GitHub runner lost no tap. Verify with a whole
suite on the simulator the project uses, and with a scenario made to fail on its first try only.
