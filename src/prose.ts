/** The commands of a text that the `gh` of a server refuses: `gh pr checks --json` came after
 *  2.46.0, the version many machines still have, and its refusal was once read as "no check yet". */
export const refusedGhCommands = (text: string): string[] =>
  [...text.matchAll(/\bgh pr checks\b(?:\\\n|[^`\n;|&])*/g)]
    .map(([command]) => command.replace(/\\\n\s*/g, ' ').trim())
    .filter((command) => /\s--json\b/.test(command))
