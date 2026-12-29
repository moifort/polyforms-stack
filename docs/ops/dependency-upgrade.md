# Dependency upgrades of this repository

What the `dependency-upgrade` task does here beside the Renovate inventory, which leaves `templates/`
out on purpose: a template's dependency is a version every project installs, never a pull request of
its own from Renovate.

1. `bun run templates:updates`. It reads the npm registry, installs and writes nothing, and exits 1 while
   something is left to settle.
2. Each line under "To update" ends one of two ways:
   - **updated** in the template, after the release notes and the peer constraints are read, with
     `bun run preflight` and `bun run witness` (`--stacks` for the stack it belongs to), a changelog
     section and what a project has to do;
   - **held back**, in `scripts/template-bounds.json`: a range and its reason, the constraint that
     holds it and what would lift it. A major version is never taken only because it exists.
3. A bound "of no use" is removed. "Not verified" is reported as such, and tried again the next day:
   it never means up to date.

The versions taken together (graphql and `@apollo/server`, for instance) go in one pull request.
