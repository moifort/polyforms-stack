---
id: compiled-bun
risk: safe
stacks: [backend]
rule: rules/11-ops.md#scale-to-zero
check: bunx stack doctor
---

For an existing compiled Bun image run `bunx stack doctor --fix` and review the diff.
Preserve class names in the minified binary and match the service's own idle timeout.
Smoke test integer serialization on REST deployments and check a long request on the built image.
A service without a compiled image does not require this migration.
