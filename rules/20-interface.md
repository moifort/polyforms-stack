# Interface

How a screen or a page is drawn, on the app, the site and a mockup. The values, the CSS and the
SwiftUI that hold each rule are in the `interface-design` skill, read before drawing, building or
reviewing an interface.

**What is already decided wins.** The project's validated board and components come first, then the rules
of the platform (the iOS, Android and landing page rules), then this one. An app keeps native
components, the system font and the system's own motion: a rule below applies to what the app draws itself.

## Hierarchy and space

- **One thing is seen first.** Decide which, then remove or move away what competes with it. Remove
  before adding.
- **As few alignment lines as possible**: a new element goes on a line that already exists.
- **Never the same gap everywhere**: the space between two groups is at least twice the space inside one.
- **Nested corners share their centre**: inner radius = outer radius - border - padding.
- **Centre by eye**: an icon or a label that carries empty space is nudged until it looks centred.
- No box inside a box, no divider where space already separates.

## Type

- One base size, every other size derived from it. Line height tightens as the text grows.
- Long text is left aligned, in regular weight, about 65 characters a line.
- No word alone on the last line of a title. A file name is cut in the middle, never at its end.
- Digits that change or stack have a fixed width; a column of numbers is right aligned.

## Colour

- **60, 30, 10**: the ground, shades of that ground, then the brand colour, kept for what one taps.
  Status colours keep their own meaning. Squint: if more than one thing stands out, there is too much of it.
- Colours are named by their role, never by their value, and a colour keeps one hue across its shades.
- In dark mode, what is in front is lighter; shadows barely show there.
- A gradient fades out without a visible edge and without banding.

## Motion

- Entering and leaving ease out; moving on screen eases in and out. Under 300 ms, and the exit is shorter
  than the entrance.
- Nothing grows from zero, and what opens comes from what was tapped and goes back to it.
- What is used all day, and what the keyboard triggers, is not animated.
- What the finger holds follows it exactly, and keeps its speed when released.
- The system's reduced motion setting is respected.

## Controls and states

- A button looks like one, says what it does (never "Submit"), and answers on 44 pt (48 dp on Android).
- A destructive action sits away from the one that saves.
- A field has a visible label: a placeholder disappears as one types. An error shows once the field is left
  or sent, never at each keystroke; once shown, it is checked again as one types.
- Nothing jumps while loading: the space is reserved. A failure shows what happened and a retry, never
  an endless wait.
- An empty state carries the action that fills it, when there is one.

## Never the generated look

A page that piles up these signs reads as made by a machine. None is used by default; one is kept only as a
choice the person validated:

- purple or cream grounds by habit, glows, frosted glass everywhere;
- a small capital line above every title, one word in italics, numbered sections, a full stop after a title;
- three icon cards in a row, endless bento grids, pills and borders on everything;
- emojis or sparkles as icons, pulsing dots, fake dashboards.

Made-up figures, customers or reviews are never used, validated or not.

Instead: two or three real references before drawing (the `interface-design` skill lists inspiration
catalogues), a layout people already know, the structure before the fonts and colours, several distinct
directions when the question is open, and one idea that belongs to this product alone.
