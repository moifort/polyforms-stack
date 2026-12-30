---
id: android-symbols
risk: review
stacks: [android]
rule: rules/19-android.md#components
check: "bun scripts/check-android-components.ts"
---

Copy `scripts/check-android-components.ts` from `node_modules/@moifort/stack/templates/android/scripts/`; a
script the project extended keeps its rules. It now reads the tables that translate the SF Symbols (every
`*Symbols.kt` with entries written `"name" -> …` or `"name" to …`) and names each symbol of the code that is
in none.

- The number of symbols and tables it prints is the project's: a table kept in a file with another name is
  not read, and the file is renamed to end in `Symbols.kt`.
- A symbol without an entry gets its icon, the closest Material one, checked on the screen or in a preview.
  Visual work: it follows the project's rule on who does it.
- A dotted text that is no symbol (a preference key) takes `// not a symbol` on its line.
- The default case of the table does not change here.

Verify it can fail: take an entry in use out of the table, and the script names the symbol and the file. Put
it back. A name built at run time stays unseen.
