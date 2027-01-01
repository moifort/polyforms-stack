---
name: interface-design
description: Use when drawing, building, polishing or reviewing an interface in a Polyforms project (app screen, landing page, HTML mockup, component, animation, form, colour palette), or when a design looks generated. The long form of stack rule 20-interface.
---

# Interface design

Values and code behind stack rule 20-interface. The order stands: the project's validated board and
components, then the platform's rules (10-ios, 19-android, 17-landing), then this. In an app, never
replace a native component to apply a value below.

## Order of work

1. Read the board, the shared components and the colour roles. Reuse before inventing.
2. Gather two or three references (from the catalogues below or real products in the same field), and
   start from a layout people know.
3. Draw the structure alone, without colour or font. Name the one thing seen first.
4. When the question is open, draw several directions that really differ, then combine the best parts.
5. Apply type, colour, then motion.
6. Run the review at the end of this file.

Use the exact word in a brief or a comment: overshoot, stagger, optical centre, eased gradient, tabular
figures, scrim, popover. "Make it pop" says nothing.

## Reference catalogues

**Browse to study, never download.** Open these sites to watch how layouts, transitions and animations
behave (timings, curves, choreography, spacing, state changes), then build natively in the project's own
stack (SwiftUI, Kotlin, static HTML/CSS/JS). Never install their packages, copy React/Tailwind/shadcn
code, pull their skills or MCP servers, or let a showcase effect override the validated board, native
platform controls, reduced motion or rule 20-interface's « Never the generated look » (skip gratuitous
shaders, click sounds or slow entrance animations on everyday screens).

**Order of priority**: start with the real shipped apps and high-craft references below (structure,
hierarchy, native feel); turn to the motion playgrounds only afterwards, to study a specific transition,
micro-interaction or chart animation in isolation.

### 1. Real mobile apps and native motion (start here for iOS and Android)

| Site | What to look at |
|---|---|
| `https://60fps.design` | Real iOS app animations recorded and broken down frame by frame |
| `https://mobbin.com` | Real shipped iOS, Android and web app screens and user flows |
| `https://developer.apple.com/design/awards/` | Apple Design Award winners and finalists for native craft and fluid motion |
| `https://refero.design` | Real shipped web and iOS pages, states and UI patterns |

### 2. Web craft and landing pages (start here for `site/` and mockups)

| Site | What to look at |
|---|---|
| `https://rauno.me/craft` | Live interaction and micro-animation studies (feel, physics, restraint) |
| `https://minimal.gallery` | Clean, restrained modern websites (antidote to the generated look) |
| `https://siteinspire.com` | Curated editorial and product website layouts |

### 3. Motion, transition and component playgrounds (specific animations only)

Use these to inspect an isolated transition, reveal or chart animation, never as an overall aesthetic
model for a Polyforms app:

| Site | What to look at |
|---|---|
| `https://motionsites.ai` | Website animations, page transitions, 3D hero concepts and video backgrounds |
| `https://horizonx.so` | Shader backgrounds, textures, carousels, mockups and landing templates |
| `https://libraries.dev` | Effects for AI surfaces (animated borders, thinking indicators, voice visualisers, image reveals; includes SwiftUI alongside web) |
| `https://bencho.dev` | Small interactive blocks and tweakable micro-interactions (heat maps, widgets) |
| `https://boardui.com` | Data-rich dashboard layouts and chart cards |
| `https://beui.dev` | Creative animated components (shelves, interactive cards) |
| `https://transitions.dev` | View and state transition patterns and custom transition mechanics |
| `https://uiarc.dev` | Curated animated components and landing blocks |
| `https://kobra.systems` | Motion components with interaction sound design, keyboard navigation and RTL layouts |
| `https://evilcharts.com` | Chart layouts and polished animate-in data transitions |

## Layout values

| What | Value |
|---|---|
| Nested radius | outer - border - padding (12 - 1 - 4 = 7); with a large padding, never under half the outer radius |
| Gap between groups | at least 2 times the gap inside a group |
| Space around a heading | more above than below |
| Stacked texts | the gap is about the height of the smaller text |
| Button | text about half the button's height, more padding on the sides than above and below |
| Mixed text sizes on a line | aligned on the baseline, not the centre |

A person in a picture looks towards the title, not out of the page.

## Type values

- Site: body 16 px, times 1.5 for each size up, divided by 1.2 for each size down.
- Line height: titles 1.1, subtitles 1.3, body 1.6.
- App: the system's text styles, which follow Dynamic Type. Never a fixed size from the scale above.
- Site fonts: chosen for the product and validated by the person, served from the site itself, never
  from a font service (the visitor's address would reach a third party).
- Faces that read as a default choice: Inter, Roboto, Arial, Geist, Space Grotesk, Instrument Serif,
  Instrument Sans, Fraunces, Playfair Display, Bricolage Grotesque, JetBrains Mono, Space Mono.
- Labels in sentence case. Curly quotes and apostrophes.

## Colour

- Build shades in OKLCH. A starting point: same hue, lightness down by about 0.10 and chroma up by about
  0.02 at each darker shade, then check each one on screen.
- Two colours that fight: lower the chroma of one.
- Greys lightly tinted rather than pure. On a coloured ground, text is a dark shade of that colour, not black.
- Borders in a transparent colour, `rgb(0 0 0 / 0.12)`, so they hold on any ground.
- Several small layered shadows rather than one large one.
- Text contrast: 4.5:1, or 3:1 for large text. Check it in both appearances.
- Dark mode: ground, then card, then popup, each lighter. A thin light border helps; the brand colour is toned down.

**Choosing an accent**: decide what must be seen, then the colour.

- Used once, large, the rest neutral, and the most vivid colour of the page.
- Warm page, cool accent; cool page, warm accent. Dark page, bright accent; light page, deep accent.
- Taken from the product itself when it can be: its material, its light, its pictures.

**Gradients**: interpolate in OKLCH so the middle does not turn grey, add a little grain against banding,
and ease the end of a scrim. On iOS, text over an image follows 10-ios's "Blur, never darken", not a scrim.

## Motion values

| What | Value |
|---|---|
| Any interface animation | under 300 ms |
| Menu, popover | 150 to 250 ms, from scale 0.95 and opacity 0, origin on the trigger |
| Exit | about 20% shorter than the entrance |
| Button pressed | scale 0.97, 150 ms |
| Hover | about 2% larger at most |
| Rows of a list | 30 ms apart; a few large elements, up to 70 ms |
| Icon swap | crossfade with scale and 2 to 4 px of blur |
| Refused input | a short shake, beside the error in words |

- Ease out to enter and leave, ease in and out to move. Never ease in for an entrance.
- No bounce on everyday elements; a spring serves what a finger releases, started at its speed.
- Past a limit, resistance grows, then the element comes back.
- A panel that slides in does not also animate its content.
- The new state comes in while the old one leaves: no empty moment.
- Only the first tooltip waits; the next ones show at once.
- A number that changes rolls only the digits that changed.

## On the web

```css
h1, h2 { text-wrap: balance; line-height: 1.1; font-size: clamp(2rem, 1rem + 5vw, 4rem); }
p { text-wrap: pretty; max-width: 65ch; }
.figures { font-variant-numeric: tabular-nums; }
a { text-underline-offset: 0.2em; }
sup { line-height: 0; position: relative; vertical-align: baseline; top: -0.5em; }
.hero { min-height: 100dvh; }                       /* never 100vh: Safari on a phone */
:target, [id] { scroll-margin-top: var(--header-height); }
input, select, textarea { font-size: max(16px, 1rem); } /* under 16px, an iPhone zooms */
button { touch-action: manipulation; transition: transform 150ms ease-out; }
button:active { transform: scale(0.97); }
.sheet { overscroll-behavior: contain; }
.gradient { background: linear-gradient(90deg in oklch, var(--from), var(--to)); }
.icon-button { position: relative; }
.icon-button::before { content: ""; position: absolute; inset: -10px; } /* reach 44px */
@media (hover: hover) and (pointer: fine) { .card:hover { transform: scale(1.02); } }
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

- Animate `transform` and `opacity`, never `top`, `left` or `width`. `will-change` only on an element seen shaking.
- `text-box-trim` and `interpolate-size` improve a page where the browser has them; it must read well without.
- Tabs reserve the width of their bold label, so a selection moves nothing.
- Links of a menu leave no dead gap between them: the space belongs to one of the links.
- Every image has its `width` and `height`, or an `aspect-ratio`, and a file fit for dense screens.
- The theme is set by a blocking script in the `<head>`; transitions are off while it changes.
- Fields sit in a `<form>`, so Enter sends. Keyboards: `inputmode="numeric"`, `type="email"`,
  `enterkeyhint="send"`, `autocomplete="one-time-code"`.
- The send button is blocked while its request runs and its label says so.
- A toast's timer stops under the pointer and while the tab is hidden.
- The Open Graph image is 1200 by 630.

## In SwiftUI

| Rule | How |
|---|---|
| Fixed-width digits | `.monospacedDigit()` |
| Cut in the middle | `.lineLimit(1).truncationMode(.middle)` |
| Rolling number | `.contentTransition(.numericText())` |
| Icon swap | `.contentTransition(.symbolEffect(.replace))` |
| One object in two views | `.matchedGeometryEffect`, or a zoom navigation transition |
| Keyboard | `.keyboardType`, `.textContentType(.oneTimeCode)`, `.submitLabel` |
| Touch area | 44 pt with `.contentShape`, whatever the icon's size |
| Colour roles | asset catalogue colours and system grouped backgrounds, which handle dark mode |
| Reduced motion | `@Environment(\.accessibilityReduceMotion)` |

Buttons, rings, refusals, empty states and scrolling cost keep the rules of 10-ios: a working button is never
`.disabled`, unlike on the web. Android gets these through the iOS screen it mirrors.

## Review

Look at the rendered screen, in both appearances, at phone width and at the largest text size:

1. Squint: is a single thing seen first, and is it the right one?
2. Count the vertical alignment lines. Can one go?
3. Do groups read as groups, without their borders?
4. What can be removed without losing anything?
5. Is the brand colour anywhere that is not tapped?
6. Long names, zero, one, very many, failure, loading: does anything jump, clip or sit alone?
7. Play each animation twice: would it annoy on the hundredth time?
8. Which signs of rule 20-interface's « Never the generated look » are present, and did the person choose them?

Report each finding as « where · what is wrong · the fix », the most visible first. In a review, a change of
look goes to the person before it goes to the code.
