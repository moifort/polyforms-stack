---
id: type-roots-held
risk: safe
stacks: [backend]
rule: rules/15-tooling.md#git-and-github
check: "grep -q typeRoots tsconfig.json && bun run typecheck"
---

In the `compilerOptions` of `tsconfig.json`, beside `types`, which does not change:

```json
"typeRoots": ["./node_modules/@types", "./node_modules"],
```

A git worktree under `build/` otherwise also reads the types of the main checkout's `node_modules`, in another
version, and the typecheck names errors that CI, which has no parent folder, never sees. A project that
declares types of its own in another root adds it to the list.

Verify: `bun run typecheck` checks as many files as before.
