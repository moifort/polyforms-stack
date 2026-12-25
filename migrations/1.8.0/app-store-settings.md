---
id: app-store-settings
risk: safe
stacks: [ios]
rule: rules/12-ci.md#rules
check: grep -q "settings missing" scripts/testflight.ts
---

`scripts/testflight.ts` stopped on the first missing App Store Connect setting, one per run. Copy
`requireSettings` and its call, just before the commands, from
`node_modules/@moifort/stack/templates/ios/scripts/testflight.ts`. The three names are `ASC_KEY_ID`,
`ASC_ISSUER_ID` and `ASC_KEY_P8`. Does not apply without this script.

Verify, without a network: `env -u ASC_KEY_ID -u ASC_ISSUER_ID -u ASC_KEY_P8 bun scripts/testflight.ts
check 1.0 1` names the three and exits 1.
