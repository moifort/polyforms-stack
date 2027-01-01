---
id: interface-review
risk: review
stacks: [ios, site]
rule: rules/20-interface.md
---

One pass over what exists. Nothing validated is redrawn without the person's word.

1. Read the `interface-design` skill, then look at the main screens of the app and every page of `site/`, rendered,
   in both appearances where they exist, and run the skill's review on each.
2. Fix at once what changes no look. On the site: fields under 16 px, `100vh`, images without dimensions, hover
   styles outside `@media (hover: hover)`, reduced motion ignored, fonts loaded from a font service.
   `grep -rnE '100vh|fonts\.(googleapis|gstatic)\.com|:hover|<img' site` lists where to look. In the app: touch
   areas under 44 pt, changing digits without `.monospacedDigit()`.
3. List the rest for the person, « where · what is wrong · the fix », the most visible first. What they keep goes
   through the usual validation of a UI change, the board first where there is one.

Verify: a capture of each screen or page changed, at phone width, and `bun run ios:build` if the app changed.
