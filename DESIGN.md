---
name: Resonory
description: You saved it. Resonory brings it back.
colors:
  canvas: "#131211"
  surface-soft: "#181716"
  surface-card: "#1D1C1B"
  surface-strong: "#201F1D"
  hairline: "#FFFFFF0F"
  control-border: "#F0F0F05C"
  fill-hover: "#FFFFFF1F"
  text-heading: "#FCFCFC"
  text-body: "#F0F0F0BD"
  text-secondary: "#9E9E9E"
  text-muted: "#858585"
  text-faint: "#636363"
  accent: "#FCFCFC"
  accent-active: "#DEDEDE"
  accent-disabled: "#FFFFFF0E"
  on-accent: "#201F1D"
  success: "#00C972"
  danger: "#F85149"
typography:
  display-xl:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "clamp(36px, 8.4cqi, 56px)"
    fontWeight: 525
    lineHeight: 1.06
    letterSpacing: "-0.01em"
  display:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "32px"
    fontWeight: 525
    lineHeight: "38px"
    letterSpacing: "-0.005em"
  heading:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 525
    lineHeight: "26px"
  body-lead:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "28px"
  body:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "24px"
  body-sm:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  card-title:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 550
    lineHeight: "20px"
    letterSpacing: "-0.015em"
  label:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.04em"
  mono:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  mono-sm:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "16px"
  hand:
    fontFamily: "'Caveat', 'Resonory Primary', cursive"
    fontSize: "28px"
    fontWeight: 500
    lineHeight: 1.15
rounded:
  keycap: "6px"
  tile: "8px"
  button-inset: "10px"
  card: "12px"
  panel: "14px"
  pill: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
  "24": "96px"
  inset: "6px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 16px"
  button-primary-active:
    backgroundColor: "{colors.accent-active}"
    textColor: "{colors.on-accent}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 16px"
  button-primary-disabled:
    backgroundColor: "{colors.accent-disabled}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-heading}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.text-body}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 12px"
  button-danger:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.danger}"
    typography: "{typography.card-title}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 16px"
  button-icon:
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.button-inset}"
    size: "36px"
  keycap:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.mono-sm}"
    rounded: "{rounded.keycap}"
    height: "22px"
    padding: "0 6px"
  text-input:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-body}"
    typography: "{typography.body}"
    rounded: "{rounded.button-inset}"
    height: "40px"
    padding: "0 12px"
  input-search:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-heading}"
    typography: "{typography.body}"
    rounded: "{rounded.panel}"
    padding: "6px 6px 6px 16px"
  tag-chip:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "28px"
    padding: "0 12px"
  tag-chip-selected:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-heading}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "28px"
    padding: "0 12px"
  type-badge:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.keycap}"
    padding: "2px 6px"
  nav-pill:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-heading}"
    rounded: "{rounded.pill}"
    height: "50px"
    padding: "6px 6px 6px 16px"
  app-topbar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text-heading}"
    typography: "{typography.body-sm}"
    height: "56px"
    padding: "0 24px"
  item-card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-heading}"
    typography: "{typography.card-title}"
    rounded: "{rounded.card}"
    padding: "12px"
  item-card-processing:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-muted}"
    typography: "{typography.card-title}"
    rounded: "{rounded.card}"
    padding: "12px"
  cue:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-heading}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.panel}"
    padding: "10px 12px"
  dialog:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-body}"
    typography: "{typography.body}"
    rounded: "{rounded.panel}"
    width: "400px"
    padding: "24px"
  toast:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.text-body}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.card}"
    padding: "10px 14px"
  extension-popup:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text-body}"
    typography: "{typography.body-sm}"
    width: "360px"
    padding: "16px"
  email-container:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text-body}"
    typography: "{typography.body}"
    width: "600px"
    padding: "32px"
---

# Design System: Resonory

## Overview

**Creative North Star: "The Pile That Answers Back"**

Resonory is drawn as a quiet, near-black workspace: a pile of the User's own saved Items on a ground so dark it barely reads as a colour, with only the faintest warmth in its surfaces. Text is neutral: an off-white for what matters, then greys stepping down, and body copy set as a translucent off-white, so the screen reads calm and technical rather than glowing. Nothing on the screen is loud except the one thing the product exists to do. When an Item comes back, its card lights up with an off-white edge and a soft white glow, a thread draws to it, and a small dot rises above it. That moment, and the one off-white button that asks the User to act, are the brightest things on any screen; everything else is held in near-blacks and greys so it can land. There is no hue in the system apart from Green for success and Red for errors.

The system is tonal by construction. Surfaces separate by small steps (canvas, surface-soft, surface-card, surface-strong), and edges, hovers and the disabled fill are translucent white layers laid over whatever surface they sit on. A 1px hairline is a decorative edge only, never the thing that tells a User where to click or type: interactive boundaries carry their own control border. Type is one family for language and one for records. Resonory Primary, a variable sans, carries every sentence and every headline, from the hero to a button label. Geist Mono carries everything the product records about an Item: when, where from, how much was read. One handwritten Caveat line sits above the waitlist headline.

Density is calm, with air. Motion is slow and springy: one curve, a handful of durations, and a still final state for every animation under reduced motion.

**Key Characteristics:**

- A near-black canvas (#131211) with tonal surface steps; dark only, emails included. There is no light theme.
- Neutral text, from an off-white (#FCFCFC) down through #9E9E9E and #858585 to #636363, with body copy as #F0F0F0 at 74%; every tier at 4.5:1 or better where it is allowed.
- Translucent white for edges, hovers and the disabled fill, so they sit right on any surface.
- One accent, off-white (#FCFCFC), with two meanings only: the primary action's fill, and an Item coming back. No blue, no amber, no brand hue.
- Resonory Primary for language, Geist Mono for what the machine records, and one handwritten Caveat line above the waitlist headline.
- Focus is always a 2px text-heading outline.
- One easing curve (cubic-bezier(0.32, 0.72, 0, 1)) for every state change.

## Colors

A near-black ground, neutral greys for text, translucent white for edges and hovers, and one off-white accent that means "act" or "this came back". Every pair below that sets text or marks a boundary is bounded by WCAG contrast, and the pairs not listed as allowed are forbidden. A translucent token's contrast is measured after laying it over the surface it sits on.

### Surfaces

- **Ground** (canvas, #131211): the page ground on every surface: the web app, the waitlist, the extension popup and the emails. The only surface `text-faint` may sit on.
- **Muted** (surface-soft, #181716): a barely lifted band: dividers, tag chips at rest, quiet table stripes.
- **Card** (surface-card, #1D1C1B): the default card and panel: Item cards, inputs, dialogs, the nav pill.
- **Raised** (surface-strong, #201F1D): emphasised cards, selected tabs and chips, the Cue, toasts, secondary and danger buttons.
- **Hairline** (hairline, #FFFFFF0F, white at 6%): decorative 1px edges only. At 1.15 to 1.18:1 it reads as one more elevation step, not as a line a User can find, so it never marks something interactive.
- **Control Edge** (control-border, #F0F0F05C, #F0F0F0 at 36%): the boundary of anything a User types into or ticks: inputs, checkboxes, radio buttons, fields. 3.05:1 on surface-strong up to 3.08:1 on surface-soft, so it clears the 3:1 non-text minimum on every surface. It is used only on interactive boundaries.
- **Hover Layer** (fill-hover, #FFFFFF1F, white at 12%): the fill a ghost button, an icon button or a list row takes on hover, laid over the surface it sits on. Text on it is Primary or Body; Secondary drops below 4.5:1 on it over a card.

### Text

- **Primary** (text-heading, #FCFCFC): headlines, primary text, Item titles and the focus ring. 16.1 to 18.2:1.
- **Body** (text-body, #F0F0F0BD, #F0F0F0 at 74%): running text. 8.5 to 9.3:1. In emails, which can't render alpha, it is the solid #B7B7B6, its value over the canvas.
- **Secondary** (text-secondary, #9E9E9E): sub-headings, supporting copy, and the label of a disabled accent control. 6.2 to 7.0:1.
- **Tertiary** (text-muted, #858585): captions, labels, fine print and the meta line on cards. 4.6 to 5.1:1 on canvas, surface-soft and surface-card. **Not on surface-strong** (4.46:1), where it gives way to Secondary.
- **Quaternary** (text-faint, #636363): display-size text (24px and up) on the canvas only, where its 3.1:1 passes the large-text rule. It is never body text, a label or meta: on any card it is 2.7 to 3.0:1.

### Accent

- **Off-white** (accent, #FCFCFC): the primary action's fill and the resurfacing signal: the lit card's 1px edge and soft glow, the thread that draws to it, the dot that rises on its corner. It is the same value as Primary text, so as text it is simply Primary; what makes it the accent is that it is the only filled light surface and the only glow.
- **Pressed White** (accent-active, #DEDEDE): hover and press on a filled accent control.
- **Unlit** (accent-disabled, #FFFFFF0E, white at 5.5%): a disabled accent control's fill, with its label in Secondary.
- **On White** (on-accent, #201F1D): text and icons on Off-white (16.1:1) and Pressed White (12.2:1).

### Status

- **Green** (success, #00C972): confirmations and successful saves.
- **Red** (danger, #F85149): error text, error borders and destructive actions. 4.91:1 on surface-strong up to 5.58:1 on canvas, so error text is readable on every surface.

There is no warning colour. A notice that asks the User to take care but has not failed is set in Primary with a warning icon in `currentColor`; anything that has failed is Red.

### Allowed pairs

These are the pairs the token-contract test (`packages/ui/src/design-tokens.test.ts`) holds DESIGN.md to. A pair not on this list is not allowed.

- Primary, Body and Secondary on every surface (canvas, surface-soft, surface-card, surface-strong): 4.5:1.
- Tertiary on canvas, surface-soft and surface-card: 4.5:1. Never on surface-strong.
- Quaternary on canvas: 3:1, display sizes (24px and up) only.
- Primary and Body on the Hover Layer over every surface: 4.5:1.
- On White on Off-white and on Pressed White: 4.5:1.
- Control Edge on every surface: 3:1.
- The Primary focus ring on every surface: 3:1.
- Red on every surface: 4.5:1.
- Green on every surface: 4.5:1.
- Secondary on Unlit over every surface (a disabled accent control's label): 4.5:1.
- Ground on Green and on Red (the extension's toolbar badge): 4.5:1.

### Named Rules

**The White Means Back or Act Rule.** The off-white accent has two meanings: the primary action (one filled off-white button per view) and an Item coming back. No other control is filled off-white, and nothing else glows. Links are Primary with an underline.

**The Neutral Greys Rule.** Text comes in five neutral tiers, Primary to Quaternary, and nothing else. A new level of emphasis picks one of the five; it does not introduce a new grey, a tint or a new opacity of white.

**The No Hue Rule.** The system has no brand hue: no blue, no amber, no rust. Green means success and Red means an error or a destructive action, and neither is used for anything else.

**The Errors Are Red Rule.** Errors and destructive actions are Red, and red means nothing else.

**The Borders Are Steps Rule.** Surfaces separate by tonal steps first. The hairline is decoration; anything a User acts on carries the Control Edge, and anything focused carries the Primary ring.

**The Translucent Layers Rule.** Edges, hovers, body copy and the disabled fill are translucent white (the hairline, the Control Edge, the Hover Layer, Body, Unlit), so one value sits right on every surface. Surfaces, the accent and status colours are solid. Emails, which can't render alpha, use each layer's solid value over the canvas.

## Typography

**Sans:** Resonory Primary (with ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif), self-hosted under the founder's licence from `packages/ui/fonts/Resonory-primary.woff2`
**Mono:** Geist Mono (with ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace)
**Hand:** Caveat, one line only

**Character:** The family is chosen by what the words are. Resonory Primary, a variable sans (weights 200 to 800), sets every sentence a person reads: headlines at a medium 525 with slightly tightened tracking, the interface and running text at 400, card titles and button labels at 550. Geist Mono sets what the product records about an Item: its source domain, its URL, when it was saved, how far it was read. If it is a timestamp, a domain, a count or a key, it is mono.

### Hierarchy

- **Display XL** (display-xl, Resonory Primary 525, clamp(36px, 8.4cqi, 56px), line-height 1.06, -0.01em): the waitlist and marketing hero headline only. Never in the app.
- **Display** (display, Resonory Primary 525, 32/38, -0.005em): page titles, empty states and the wordmark.
- **Heading** (heading, Resonory Primary 525, 20/26): section headings and panel titles.
- **Body lead** (body-lead, Resonory Primary 400, 17/28): the paragraph under a hero headline, capped at about 30em.
- **Body** (body, Resonory Primary 400, 15/24): running text, field text and dialog copy.
- **Body small** (body-sm, Resonory Primary 400, 13/20): supporting copy, toasts, the Cue, the extension popup.
- **Card title** (card-title, Resonory Primary 550, 14/20, -0.015em): Item titles on cards (clamped to whole lines, never cut mid-word) and button labels.
- **Label** (label, Resonory Primary 500, 12/16, 0.04em, uppercase): tags, Item type badges, form labels and table headers. Nothing else.
- **Mono** (mono, Geist Mono 400, 13/20): source domains, URLs and timestamps in running layouts.
- **Mono small** (mono-sm, Geist Mono 400, 11/16): the meta line on cards ("example.com · saved in March").
- **Hand** (hand, Caveat 500, 22px on phones up to 28px from 640px, line-height 1.15): the one handwritten sentence above the waitlist headline. Upright, never italic.

### Named Rules

**The Machine Speaks Mono Rule.** Anything the product records about an Item (when, where from, how far read, how many) is Geist Mono, at mono-sm on cards and mono elsewhere. Sentences a person reads are never mono.

**The No Slant Rule.** Emphasis inside a headline is never italic. Headlines are upright Resonory Primary at 525.

**The Label Is Not an Eyebrow Rule.** The uppercase label style is for tags, Item type badges, form labels and table headers only. It is never placed above a headline as a kicker or eyebrow; headings stand unboxed.

**The Caveat Once Rule.** Caveat appears exactly once, in the sentence above the waitlist headline. Nowhere else, in no other surface.

## Layout

Every surface sits on the 4px spacing scale (4, 8, 12, 16, 24, 32, 48, 64, 96) and nothing else; the one off-scale value is the 6px `inset` that keeps a button concentric inside its panel. Layout is calm and spacious: content groups breathe at 24 to 48px, related controls sit 8px apart, and floating palettes stack 8px apart.

### Breakpoints

- **Below 640px:** phones. One column, 16px side gutters (20px on the waitlist).
- **640px (`sm`):** tablets and landscape phones. Desktop component and type sizes switch on here.
- **1024px (`lg`):** desktop. Side-by-side layouts (the waitlist's two columns, the library's detail panel beside the grid) start here.
- **1440px:** the widest frame. Content stops growing and centres; extra width becomes margin.

Base text is 15px on phones and 16px from 640px on the marketing pages; the app keeps the 15px body everywhere.

### Waitlist and marketing pages

The waitlist is a single screen that fills one dynamic viewport (`min-height: 100dvh`) and only grows, so the page scrolls, when the viewport is too short for the form. The card wall is absolutely positioned behind everything and laid out to keep clear of the nav, the copy column, the demo and the footer: 48px of air round the copy and the demo, 20px round the nav and footer, and about a third of the cards left out so the content never sits in a crowd. The copy therefore always sits on the canvas, never over a card.

From 1024px the main area is a two-column grid: the copy column up to 640px and a fixed 488px demo column, vertically centred, an 8px gap, 88px top and bottom padding, 32px right padding and a left gutter of clamp(32px, 5.56vw, 80px), growing past 1440px to half the extra width, so the pair stays where the 1440px frame puts it. The copy column is a size container, so the `display-xl` headline scales with its width (8.4cqi). Below 1024px the layout stacks in one centred column, 520px at most: 20px side gutters, 80px top padding to clear the nav (64px on a screen under 600px tall), the copy, then the demo 24px below, as wide as the form and reduced to its search bar. Room is kept under the demo for the cards it finds (264px on a phone, 220px from 640px) and given up first on a short screen.

From 640px the wall is a wall of columns centred on the screen, with the promised cards in a row under the demo; below 640px it is four phone cards in two columns under the demo, as wide as it. The nav pill floats at the top (12px inset on phones, 20px from 640px), centred at up to 720px; the footer pill floats 8 to 14px from the bottom, sized to its content. The secondary pages (privacy, 404) are a single 640px reading column under a sticky nav pill.

### Web app: the Library

The app shell is a sticky top bar over a scrolling Library, all on the canvas.

- **Top bar** (`app-topbar`): 56px tall, 24px side padding (16px below 640px). The logo lockup (22px tall) on the left; the search field in the middle (`text-input` with a leading 20px magnifier, up to 480px wide, collapsing to an icon button below 640px); on the right the Save button (the view's one `button-primary`) and the account `button-icon`. It separates from the Library by a 1px hairline only once the page has scrolled.
- **Tag filter row:** directly under the top bar, a single row of `tag-chip`s 8px apart, "All" first, 16px of vertical padding. It scrolls sideways on overflow (no visible scrollbar, a 24px fade at the clipped edge) rather than wrapping.
- **Item grid:** `grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))` with a 16px gap, 24px side padding (16px below 640px), capped at 1440px wide and centred. Items are newest first. Below 640px the 240px minimum gives one column on most phones.
- **Item detail panel:** opening an Item shows its detail beside the grid from 1024px, as a 400px panel docked to the right edge under the top bar (`surface-card`, a hairline left edge, its own scroll), and the grid reflows into the remaining width. Below 1024px it is a full-screen sheet over the Library with a back icon button. Inside, 24px padding and 24px between groups: the Thumbnail, the title in `heading`, the source domain and saved date in `mono`, the description in `body`, the Item's tags, the actions (secondary "Open", danger "Delete") and then Related Items.

### Chrome extension popup

The popup (`extension-popup`) is 360px wide, its height set by its content, on the canvas with 16px padding: the logo lockup (20px tall) at the top, 16px above the state's content, and any actions in a row 8px apart at the bottom. The options page uses the same content centred in a 480px column on a full tab.

### Emails

Every email (the Welcome email, the early-access email, the Rediscover digest) is a single 600px column (`email-container`), centred on a full-width canvas table, 32px padding (16px when the screen is narrower than the column). Content stacks top to bottom, centred: the logo lockup, the heading 32px below it, the body 12px below that, then the button or the Items, then the founder's signature 32px below. There are no side-by-side columns; mail apps break them.

## Elevation & Depth

Depth is tonal first. At rest, a surface sits one step above whatever it is on: canvas, then surface-soft, then surface-card, then surface-strong, each a few points lighter. Most of the system needs nothing more. A 1px hairline may sharpen an edge, but it reads as one more step, not as a line.

Only things that float get a shadow: the floating palettes (the nav pill, the toast, menus), the Cue, and dialogs. Their shadows are long, low and black, with a heavy negative spread, so the surface reads as lifted without a visible halo, often with a 1px black ring to cut it from the wall behind. Palettes that float over the card wall are frosted: a 90 to 94% fill of their surface with a 14 to 16px backdrop blur, so the wall shows through faintly. Beyond those frosted palettes, translucency is for the white layers the Translucent Layers Rule names, never for a surface.

### Shadow vocabulary

- **Field rest** (`box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.04), 0 24px 48px -28px rgb(0 0 0 / 0.8)`): the waitlist's email field (`input-search`): a faint white top highlight and a drop beneath.
- **Palette** (`box-shadow: 0 24px 48px -16px rgb(0 0 0 / 0.6), 0 2px 8px rgb(0 0 0 / 0.35)`): floating palettes: the sticky nav pill on the secondary pages, the toast, menus.
- **Window** (`box-shadow: 0 0 0 1px rgb(0 0 0 / 0.45), 0 30px 60px -30px rgb(0 0 0 / 0.9)`): the browser window in the waitlist demo.
- **Cue** (`box-shadow: 0 0 0 1px rgb(0 0 0 / 0.4), 0 30px 60px -24px rgb(0 0 0 / 0.95)`): the Cue, the highest surface on its screen.
- **Dialog** (`box-shadow: 0 0 0 1px rgb(0 0 0 / 0.4), 0 40px 80px -24px rgb(0 0 0 / 0.9)`): dialogs, always over the scrim.
- **Scrim** (`background: rgb(0 0 0 / 0.6)`): the full-screen layer under a dialog or the detail sheet below 1024px. Flat black, no blur.
- **Lit glow** (`box-shadow: 0 0 0 1px #FCFCFC, 0 0 28px rgb(252 252 252 / 0.22)`; a 22px blur on phones): an Item that has come back. The only light in the system.
- **Pile edges** (`box-shadow: 0 5px 0 -2px #1D1C1B, 0 5px 0 -1px rgb(255 255 255 / 0.1), 0 10px 0 -5px #1D1C1B, 0 10px 0 -4px rgb(255 255 255 / 0.08)`): a stacked card on the waitlist wall, two card edges peeking out below it. It depicts the pile of Items and is used only on stacked Item cards.

### Named Rules

**The Only Light Is the Lit Card Rule.** Shadows are black and soft. There are no glows anywhere except the soft white Lit glow on an Item that has come back, and its thread. Focus is an outline, never a glow.

### Motion

Movement is how depth changes, so it lives here. Everything moves on one curve, the spring: `cubic-bezier(0.32, 0.72, 0, 1)`, a quick start that settles slowly. Only opacity and transform animate (plus colour, border and shadow on hover), never layout.

- **150ms:** hover and colour changes: a button's fill, a chip's text, an edge brightening.
- **300ms:** small state changes: the 0.97 press scale and its release, a chip being selected, a toast or a dialog fading and scaling in from 0.98.
- **600ms:** surfaces arriving: the detail panel sliding in from the right (from below as a sheet), the Cue's fade, the joined card replacing the waitlist form.
- **900ms:** Resurfacing: a card lighting up, its thread drawing in, its dot rising, the Cue moving into place, the wall fading in, and the staggered rise of the waitlist's parts on load. Rest is slow on purpose; this is the moment the product exists for.

Two motions run on their own timing, and they are the only exceptions to the spring: the card wall's drift (44s, `ease-in-out`, alternating, a few pixels to and fro) and the spark that runs along a drawn thread (1.4s, `linear`, repeating). A looping skeleton pulse on a Processing card uses the spring at 900ms, alternating.

**Reduced motion.** Under `prefers-reduced-motion: reduce` nothing animates or transitions, and every part shows in its final, still state: the wall in place without drift, a lit card already lit with its thread drawn (no spark) and its dot risen, the Cue in place, skeleton bars at full opacity, panels and dialogs present without a slide or fade. State still changes; it just changes at once. Nothing that carries meaning is conveyed by motion alone.

## Shapes

Everything is soft-cornered and nested concentrically: an element inside a rounded container takes the container's radius minus the inset between them, so the curves stay parallel. A 14px panel with a 6px inset holds a 10px button; that is the canonical pairing, and it is why the waitlist field and the nav pill pad 6px on their button side and more on their text side.

- **Pill** (`rounded.pill`, 9999px): things that frame the screen or toggle a filter: the nav pill, the footer pill, buttons inside a pill, tag chips, the browser demo's address bar.
- **Panel** (`rounded.panel`, 14px): surfaces a User reads or types into at length: the waitlist email field and its joined card, the Cue, dialogs and the Library's detail panel as a sheet.
- **Card** (`rounded.card`, 12px): Item cards, the browser demo's window, toasts.
- **Button inset** (`rounded.button-inset`, 10px): buttons, text inputs and icon buttons.
- **Tile** (`rounded.tile`, 8px): small tiles: a Thumbnail inset inside a card, the Related Items thumbnail, the Cue's logo tile, icon tiles.
- **Keycap** (`rounded.keycap`, 6px): keycaps and Item type badges. Favicons take 4px and skeleton bars 2 to 3px.

The same radius holds at every breakpoint.

**Borders are 1px**, always: a hairline where the edge is decoration, a control-border where it marks something a User types into or ticks, Red on a field in error. Nothing is drawn with a 2px border; the 2px line in the system is the focus outline.

### Imagery

- **On the waitlist wall,** Item cards never carry photographs. Their picture is a flat, seeded "sun over a ridge" placeholder: a sun disc in Primary at 20% and a ridge in Primary at 9% over surface-strong, with the ground below the ridge in canvas at 45%. It is a stand-in that says "a picture was here" without a real one.
- **In the Library,** Item cards show the Item's real Thumbnail, cropped with `object-fit: cover` to a 16:9 frame that runs edge to edge across the top of the card and shares its 12px top corners. An Item without a Thumbnail shows no picture area and no placeholder: its card is text only, and the grid's rows absorb the difference. Thumbnails are never overlaid with text or badges.

## Components

Every component below is built from the frontmatter tokens; the token names in brackets are its frontmatter entries. Every interactive component shares one focus treatment: on `:focus-visible`, a 2px solid Primary (`text-heading`) outline at a 2px offset, following the component's radius. It appears at once, without a transition, and it never glows.

### Buttons

Quiet, solid and tactile. Every button is 40px tall (36px inside a pill), labelled in `card-title` (Resonory Primary 550, 14/20), with a 10px radius (a pill inside a pill), and a 20px icon where it has one, 8px from the label.

- **Primary** (`button-primary`): Off-white fill, On White label. The one filled off-white button per view: the action the view exists for (Save in the Library, Join on the waitlist form, the email's call to action). It may carry a trailing ↵ keycap.
- **Primary, hover and press** (`button-primary-active`): the fill steps to Pressed White on hover (150ms) and stays there while pressed.
- **Primary, disabled** (`button-primary-disabled`): Unlit fill, Secondary label, no hover, no press scale, a default cursor. A busy button ("Saving…", "Joining…") takes the disabled look, swaps its label and drops its keycap.
- **Secondary** (`button-secondary`): Raised fill, Primary label, a 1px Control Edge. Hover brightens the edge to Tertiary (#858585). Used for every action that is not the view's primary, including the waitlist nav's "Join the waitlist" pill, so the form's submit stays the page's one off-white fill.
- **Ghost** (`button-ghost`): no fill, no edge, Body label, 12px side padding. Hover lays the Hover Layer over it and lifts the label to Primary. For low-weight actions: Cancel, "Open Library", inline actions in a toast.
- **Danger** (`button-danger`): Raised fill, Red label and a 1px Red edge, so it reads as destructive on any surface. Hover steps the fill down to Card, where Red still holds 5.1:1; the label and edge stay Red. Used only to confirm a destructive action (Delete in the delete-confirm dialog), never for the action that opens that dialog, which is a ghost or icon button.
- **Icon** (`button-icon`): a 36px square, 10px radius, no fill, a 20px icon in Secondary. Hover lays the Hover Layer over it and lifts the icon to Primary. It always has an `aria-label`, and a tooltip on hover from 640px.

**States, for every button:** hover changes colour over 150ms on the spring; press scales to 0.97 over 300ms and springs back on release; focus is the shared Primary outline; disabled removes hover and press and sets the label in Secondary. A disabled button stays in the tab order only when its reason is explained nearby.

### Keycap (signature)

A small key etched into the interface, purely decorative (`aria-hidden`), set in `mono-sm` (Geist Mono 11/16).

- **Standalone** (`keycap`): Raised fill, Secondary glyph, a 1px hairline edge, 6px radius, 22px tall with a 22px minimum width and 6px side padding. For keyboard hints beside text ("↵ to save").
- **Inside a button:** the keycap takes the button's label colour (On White on a primary): its edge is that colour at 18% and its fill that colour at 7%, so it reads as a key pressed into the button. 6px radius in a 10px button, a 26px circle in a pill button, 8px from the label and 6px from the button's trailing edge. It hides below 360px wide.

### Inputs and fields

- **Text input** (`text-input`): Card fill, a 1px Control Edge, 10px radius, 40px tall, 12px side padding, `body` text in Body, placeholder in Tertiary. Its label sits 8px above it in `label` style, Secondary; help text sits 8px below in `body-sm`, Tertiary.
- **Search field, the waitlist email field** (`input-search`): Card fill, a 1px Control Edge, 14px radius, the Field rest shadow, `body` text in Primary, padding 6px on the button's side and 16px on the text's. A 20px envelope icon in Tertiary leads from 640px; the primary button docks inside on the right with a 10px radius. Capped at 520px.
- **Hover:** the edge brightens to Tertiary (#858585) (150ms).
- **Focus:** the shared Primary outline, 2px at a 2px offset, round the whole field (`:focus-within` for the search field, whose drop shadow stays). The edge does not glow.
- **Error:** the edge turns Red and a message row below (8px gap) shows a 16px warning icon and the message in `body-sm`, both Red. The field gets `aria-invalid` and is described by the message. The error clears on the next edit.
- **Disabled:** Muted fill, hairline edge, Tertiary text, no hover.
- **Success, the waitlist's joined card:** the form is replaced (600ms) by a panel of the same shape on Card: a 24px Green check, the confirmation in `card-title` Primary and the follow-up in `body-sm` Secondary. The proof line under the form (how many have joined) is `mono` in Tertiary.

### Tag chips

- **Unselected** (`tag-chip`): Muted fill, a 1px hairline edge, the Tag name in `label` style (uppercase, 0.04em) in Secondary, a pill 28px tall with 12px side padding. Hover lifts the text to Primary (150ms).
- **Selected** (`tag-chip-selected`): Raised fill, a 1px Control Edge, Primary text and a leading 16px check icon 4px from the name, so selection reads by edge, icon and text, never by the barely-visible tonal step alone.
- A chip in the filter row is a toggle button with `aria-pressed`; "All" is selected when no Tag is. Chips in the detail panel are the same component, 8px apart, wrapping.

### Item type badges

- **Style** (`type-badge`): the Item type's name in `label` style, Secondary on a Raised fill (Tertiary fails on Raised), 6px radius, 2px by 6px padding. Text only: no icon and no per-type colour, so the five read as one family.
- **Labels:** ARTICLE, POST, LINK, VIDEO, AUDIO, and in the same way IMAGE, PDF, CODE and FILE for the other Item types. A badge always shows the Item's type, never its card style (an Instagram save is a POST).
- **When:** on every Ready or Failed Item's card and in the detail panel, before the source domain. A Processing Item has no type yet, so it has no badge.

### Item card (signature)

The unit of the Library and of the waitlist wall, and the brand's main material.

- **Library** (`item-card`): Card fill, 12px radius, a 1px hairline edge. The Thumbnail, when there is one, runs edge to edge across the top in a 16:9 frame; below it, 12px padding holds a row with the type badge and the source domain (`mono-sm`, Tertiary, truncated), the title in `card-title` Primary clamped to three whole lines (never cut mid-word; an Item without a title shows its Source URL in `mono-sm`), and the meta line in `mono-sm` Tertiary ("saved in March"), 8px apart. The whole card is one link that opens the detail panel. Hover steps the fill to Raised and lifts the meta from Tertiary to Secondary (150ms); focus is the shared Primary outline round the card; library cards do not scale on press.
- **Processing** (`item-card-processing`): the same shape and fill, with the source domain in `mono-sm` Tertiary, then skeleton bars in Raised (3px radius, 8px tall, at 100%, 100% and 60% width, 6px apart) where the title and meta will be, and a 16:9 skeleton block where a Thumbnail may be. The bars pulse between 60% and 100% opacity at 900ms on the spring, alternating. It is announced as "Processing" to assistive tech. When processing ends, the real content fades in over 300ms in the same footprint.
- **Failed:** a Ready card's layout with no Thumbnail, the meta line replaced by "Couldn't read this page" in `body-sm` Red, and a ghost "Retry" button.
- **Wall** (the waitlist): the same material at wall sizes, drawn in card styles (how a card is drawn, not its Item type): post (avatar, author, time, title, mono counts with small stroked icons), video (a placeholder Thumbnail with a duration and a watched-progress bar), article and link (favicon, domain in mono, title, reading progress), PDF (a Primary page glyph with skeleton lines) and Instagram (a tall placeholder with carousel dots). Each ends in a `mono-sm` meta line in Tertiary ("saved in March", "stopped at 6:40"). At rest each card sits at its own low opacity, as decoration hidden from assistive tech. Scanned, it brightens and lifts 2px. Some cards are stacked, drawn with the Pile edges shadow.
- **Lit** (an Item that came back, on the wall or in the Library): the card goes fully opaque, gains the Lit glow (a 1px off-white edge and the soft 28px white glow), rises 4 to 6px and scales to 1.035, and a 6px off-white dot rises into its top-right corner. On the wall a 1.5px off-white thread draws to it from the demo, and a spark runs along the thread. Every change is opacity or transform, over 900ms on the spring. Lit is the only state that glows, and it never changes the card's text colours.

### Navigation

- **Waitlist nav** (`nav-pill`): a single floating pill, Card at 90% with a 14px backdrop blur and a hairline edge, 48px tall on phones and 50px from 640px, padded 6px on the button's side and 16px on the logo's. It holds the logo lockup (20 to 22px tall) on the left and the "Join the waitlist" secondary pill button (36px, with a circular ↵ keycap from 640px) on the right, which moves focus straight to the email field. The logo link fades to 88% on hover. On the secondary pages it is sticky at the top with the Palette shadow.
- **App top bar** (`app-topbar`): the canvas, 56px tall, `body-sm` Primary, laid out as in Layout. It has no fill change or shadow of its own; a hairline appears under it once the Library scrolls.
- **Footer** (the waitlist): a content-sized pill on the canvas with a hairline edge, floating at the bottom centre: an underlined "Privacy" link in Primary (underline at 35%, full on hover) and the copyright in `mono-sm`, Tertiary.

### Browser demo (waitlist)

A stylised browser window (tab strip, toolbar, address pill, page) built entirely from the system's surfaces, hairlines and mono meta, on the Window shadow, with the Resonory symbol as its extension button. The traffic-light dots are the only colours outside the system, and they belong to this depiction of a browser alone.

### Cue (signature)

- **Style** (`cue`): Raised at 94% with a 16px backdrop blur, a hairline edge, 14px radius, 10px by 12px padding, the Cue shadow. A 32px canvas tile (8px radius) holds the logo symbol; beside it, 12px away, "You saved something like this" in `card-title` Primary with a `mono-sm` "now" stamp in Secondary at the right, the quoted Item title in `body-sm` Secondary (two lines at most), and a `mono-sm` line in Secondary naming the type and when it was saved ("X post · saved 3 months ago").
- **Entry:** it fades in over 600ms and moves into place over 900ms on the spring, sliding in from the right on desktop and from above on phones, after the lit card it names has begun to light. The Cue and the lit card always name the same Item.
- **Use:** only for a Cue in the glossary's sense, Resurfacing triggered by what the User is doing outside Resonory. It is never a generic notification; quiet confirmations are toasts.

### Related Items

A section at the foot of the detail panel: the heading "Related Items" in `heading` Primary, 24px above a list of up to five rows, 4px apart. Each row is a link: a 48px Thumbnail tile (8px radius; a Raised tile with the type's 20px icon in Tertiary when the Item has no Thumbnail), and beside it, 12px away, the title in `card-title` Primary (two lines at most) over the source domain in `mono-sm` Tertiary. Rows have 8px padding and a 10px radius; hover fills them Raised and lifts the source domain to Secondary. With no Related Items the section is not shown at all, rather than saying "none".

### Empty state

When the Library has no Items, or a Tag filter matches none, the grid's place holds a centred column up to 400px wide, 96px from the top: one line in `display` (Resonory Primary 525, 32/38) in Primary ("Nothing saved yet." or "Nothing tagged that yet."), a sentence in `body` Secondary 12px below saying what to do next, and, for the empty Library, a secondary "Save your first link" button 24px below (the top bar's Save stays the one off-white fill). No illustration, no icon in a circle.

### Delete-confirm dialog

- **Style** (`dialog`): Card, 14px radius, 400px wide (at most the screen width less 32px), 24px padding, the Dialog shadow over the Scrim. The title in `heading` Primary ("Delete this Item?"), the consequence 8px below in `body` Body ("Its Thumbnail and Text go with it. This can't be undone."), and the actions 24px below, right-aligned 8px apart: a ghost "Cancel" and a danger "Delete". Below 640px the actions stretch to full width, Delete on top.
- **Behaviour:** it is a modal `alertdialog`: focus moves to Cancel when it opens and is trapped inside; Escape and a click on the Scrim cancel; focus returns to whatever opened it. It fades in and scales from 0.98 over 300ms on the spring, with the Scrim fading over the same 300ms. While the delete runs, Delete is busy ("Deleting…").

### Toast

- **Style** (`toast`): Raised, 12px radius, 10px by 14px padding, the Palette shadow, `body-sm` Body, up to 400px wide. An optional leading 16px icon: a Green check for a confirmation, a Red warning for a failure, whose message is then set in Red too. An optional ghost action sits at the right.
- **Placement:** bottom centre, 24px from the bottom edge (16px on phones, full width less 32px). Toasts stack 8px apart, newest at the bottom.
- **Behaviour:** it rises 8px and fades in over 300ms, stays 4 seconds (a failure stays until dismissed), and fades out over 300ms. It is announced through a `status` live region (`alert` for a failure). Toasts are quiet: one line, no title, never off-white or glowing.

### Extension popup

The popup (`extension-popup`): 360px wide, the canvas, 16px padding, `body-sm` Body, the logo lockup at the top. Below it, every state shows the page being saved as a Card row (12px radius, 12px padding): the page's title in `card-title` Primary (two lines at most) over its domain in `mono-sm` Tertiary. Under the row, 12px below, sits the state's line and any actions.

- **Saving:** the row's title and domain are known at once; the state line is a 16px spinner and "Saving…" in Secondary. The spinner turns on the spring at 900ms per turn and is replaced by "Saving…" alone under reduced motion.
- **Saved:** a 20px Green check and "Saved to your Library" in Green, with a ghost "Open Library" button. The row gains no glow: a new save is a confirmation, not a return.
- **Already saved:** "Already in your Library" in Primary with "saved 3 months ago" in `mono-sm` Tertiary, and the row carries the lit treatment: the Lit glow and the 6px off-white dot rising into its corner over 900ms. This is an Item coming back, the one place a glow appears in the popup. A ghost "Open in Library" button follows.
- **Error:** a 20px warning icon and the reason in Red ("Couldn't save this page. Check your connection."), with a secondary "Try again" button.
- **Signed out:** no page row. A sentence in Secondary saying what to do ("Paste your API key to start saving pages."), then a text input labelled "API key" and a primary "Save key" button 12px below it. The input's error and the key's "Saved." confirmation follow the input and success rules above.
- **Toolbar badge:** a save also shows on the toolbar icon: "✓" on Green for 3 seconds after a save, or "!" on Red until the next click, the badge's text set in the canvas colour on both.
- The options page uses the same signed-out content, centred in a 480px column on a full tab.

### Emails

The Welcome email, the early-access email and the Rediscover digest are dark like the product, built from what mail apps render: tables, inline styles and solid hex colours (no alpha, no CSS variables, no shadows). Every translucent token is written as its solid value over the canvas.

- **Dark ground** (`email-container`): the canvas (#131211) set twice, as `bgcolor` on the `body` and on the full-width wrapping table, and as an inline `background`, so clients that strip one keep the other. The head declares `<meta name="color-scheme" content="dark">`, `<meta name="supported-color-schemes" content="dark">` and `:root { color-scheme: dark; }`, so clients that respect it don't invert the message. The 600px column sits directly on the canvas with no card behind the copy.
- **Type:** everything in Resonory Primary with Helvetica and Arial as the fallbacks (`'Resonory Primary', Helvetica, Arial, sans-serif`); recorded values in `'Geist Mono', Menlo, Consolas, 'Courier New', monospace`. Most clients won't load the web fonts, so the fallbacks are the design, not an accident: sizes and weights are chosen to read well in Helvetica and Arial.
- **Heading:** 28px, weight 600 in the fallbacks (525 where Resonory Primary loads), line-height 1.2, in Primary (#FCFCFC), centred.
- **Body:** 15px, line-height 24px, Body as its solid value (#B7B7B6), centred, at most 480px wide inside the column. Links are Primary with an underline.
- **Button (bulletproof):** a single-cell table whose cell carries `bgcolor="#FCFCFC"`, a 10px radius and the link inside it, with 12px by 24px padding on the link itself, 15px Arial 600 in On White (#201F1D), no underline, so the whole area is clickable and still shows as an off-white button where radii are ignored. One per email, and only when the email asks the User to do something (the early-access email's "Open Resonory").
- **Signature:** the founder's name in Primary at 24px, weight 700, 32px below the body, and the role ("Founder, Resonory") 4px below in 13px Arial, Tertiary (#858585).
- **Rediscover digest Items:** each Item a row on Card (#1D1C1B, 12px radius, 16px padding, 12px apart): its title as a Primary link in 15px Arial 600, its source and saved date in 12px mono, Tertiary. A 120px-wide Thumbnail sits at the left of the row where the Item has one.
- **Fine print** (why the User gets the email, how to stop it): 12px Arial in Tertiary, on the canvas below the column's content.
- The logo lockup is a PNG at 152 by 29px with `alt="Resonory"`, the email's one image apart from digest Thumbnails.

### Logo

The mark is "a note and its echo": two identical pills, the second offset down and to the right, with their overlap cut out so the background shows through. It is a saved thing and the moment it comes back, drawn as one shape. The kit lives in `assets/Resonory-Logo-v2/` (its `README.txt` is the source of truth for construction).

- **Colours:** one solid colour only, from the palette. Off-white (#FCFCFC) on dark grounds, Ground (#131211) on light ones. No tints, greys, outlines, gradients, glows or effects; the Lit glow never touches the logo.
- **Variants** (in the symbol, horizontal and stacked folders): `light_transparent` (#FCFCFC mark, for dark surfaces, the default in the product), `dark_transparent` (#131211 mark, for light backgrounds outside the product), and `light_on-dark` and `dark_on-light`, which carry their own ground and clear space for places that need a filled tile.
- **Lockups:** the symbol alone (`01-Symbol`), the symbol beside the wordmark (`02-Horizontal-Lockup`, the default lockup in the top bar, the nav pill, the popup and emails), and the symbol above the wordmark (`03-Stacked-Lockup`, for square spaces). The wordmark is Resonory Primary at weight 600, -2% tracking, converted to outlines, so the files need no font.
- **Construction:** the pills are 151 by 67 with fully rounded ends; the second is offset 48 right and 43 down, giving a 199 by 110 mark. With x as the mark's height, clear space is half of x on every side, and the gap between the mark and the wordmark is half of x.
- **Minimum size:** the mark 16px wide, the horizontal lockup 88px wide. Below 88px use the symbol alone.
- **Cut-out:** the overlap is always a true cut-out (an even-odd fill), never a filled shape in the background colour, so the logo sits correctly on any surface or card.
- **App icon and favicon** (`04-App-Icon`, `05-Favicon`): the off-white mark on a Ground tile. The square 1024px master is for app stores; the rounded versions and the favicon set (ICO with 16, 32 and 48px, SVG, PNG 16 to 128px for the Chrome extension, a 180px Apple touch icon and 192 and 512px Android icons) are for the web and the extension.
- **In the product:** the symbol may be drawn as inline SVG in `currentColor` (the Cue's tile, the browser demo's extension button) so it takes Primary; anywhere else, use the kit's files.

### Icons

- **Library:** Phosphor (`@phosphor-icons/react`, already used by the waitlist), regular weight only. No other icon set, and no filled, bold or duotone weights, so icons share one stroke.
- **Sizes:** 16px beside `body-sm`, `label` and `mono` text (form messages, chips, toasts); 20px in buttons, icon buttons, the top bar and the popup's state lines. Nothing in between.
- **Colour:** `currentColor`, taking the colour of the text it sits with: Secondary in icon buttons, Primary on hover, On White on a primary button, Green or Red in a status line. An icon never glows: it is never the resurfacing signal.
- **Labelling:** a decorative icon beside text is `aria-hidden`; an icon alone in a button carries the button's `aria-label`.
- **Exceptions:** the wall's small stroked count icons and the Resonory symbol are drawn as inline SVG, because they depict the product rather than act in it.

## Do's and Don'ts

### Do:

- **Do** keep the off-white accent (#FCFCFC) to two jobs: the view's one primary fill (hover and press #DEDEDE, label #201F1D), and an Item coming back (the lit card's 1px edge and `0 0 28px rgb(252 252 252 / 0.22)` glow, its thread, its rising dot).
- **Do** focus every interactive element with a 2px solid #FCFCFC outline at a 2px offset.
- **Do** give every input, checkbox and field a 1px Control Edge (#F0F0F0 at 36%), and every error a #F85149 edge and message.
- **Do** separate surfaces by tone first: #131211, #181716, #1D1C1B, #201F1D.
- **Do** draw edges and hovers as translucent white over the surface (hairline white at 6%, Hover Layer white at 12%), and set running text in Body (#F0F0F0 at 74%).
- **Do** set meta on cards in Tertiary (#858585, `mono-sm` 11/16), and switch it to Secondary (#9E9E9E) on surface-strong.
- **Do** set every timestamp, source domain, URL, count and keycap in Geist Mono: 11/16 on cards, 13/20 elsewhere.
- **Do** set headlines in Resonory Primary at 525 with tightened tracking, and card titles and button labels at 550.
- **Do** nest rounded elements concentrically: a 14px panel with a 6px inset holds a 10px button.
- **Do** use `cubic-bezier(0.32, 0.72, 0, 1)` at 150, 300, 600 or 900ms for every transition; only the wall's drift (44s, `ease-in-out`) and the thread's spark (1.4s, `linear`) differ.
- **Do** press buttons to `scale(0.97)` and give every animation a still final state under `prefers-reduced-motion: reduce`.
- **Do** lay the Library out as `repeat(auto-fill, minmax(240px, 1fr))` with a 16px gap, on the 640, 1024 and 1440px breakpoints.
- **Do** set the emails' ground with `bgcolor="#131211"` and `color-scheme: dark`, with every translucent token written as its solid value over the canvas and Helvetica and Arial named as fallbacks.
- **Do** use Phosphor icons, regular weight, at 16 or 20px, in `currentColor`.

### Don't:

- **Don't** fill any control but the view's one primary action in off-white, or give anything but a lit card a glow.
- **Don't** add a brand hue: no blue, no amber, no rust, no tint on the greys.
- **Don't** set Tertiary (#858585) on surface-strong (4.46:1); use Secondary (#9E9E9E).
- **Don't** set Quaternary (#636363) below 24px or on any card (2.7 to 3.0:1); it is display-size text on the canvas only.
- **Don't** mark an interactive boundary with the hairline (white at 6%, 1.15 to 1.18:1); it is decoration.
- **Don't** use Red (#F85149) for anything but errors and destructive actions, or Green (#00C972) for anything but success.
- **Don't** put two filled off-white buttons in one view; the second is secondary (#201F1D with a Control Edge).
- **Don't** introduce a new grey, a new opacity of white, or a light theme; text is one of the five neutral tiers, and the system is dark only.
- **Don't** set human-facing sentences in mono, or slant a headline's words.
- **Don't** place an uppercase `label` (12/16, 0.04em) above a headline as an eyebrow; it is for tags, Item type badges, form labels and table headers.
- **Don't** add coloured shadows, glows other than the lit glow, or a blurred scrim; the scrim is flat `rgb(0 0 0 / 0.6)`.
- **Don't** use photographs on the waitlist wall (its pictures are the sun-over-ridge placeholder), or overlay text and badges on a Library Thumbnail.
- **Don't** animate layout properties, or use any easing but the spring outside the two exceptions.
- **Don't** use Caveat anywhere but the one sentence above the waitlist headline.
- **Don't** recolour, tint, outline, glow or redraw the logo, or fill its cut-out: it is one solid colour, #FCFCFC on dark or #131211 on light, from `assets/Resonory-Logo-v2/`.

### Known gaps

DESIGN.md is ahead of the code. These are known follow-ups, not mistakes to copy:

- **The palette and fonts moved** (December 2026) from the warm Rust and beige system with Spectral, Work Sans and JetBrains Mono to the neutral, off-white system and Resonory Primary and Geist Mono above. No app has moved yet: the waitlist, the web app, the UI package, the extension and the emails all still carry older values, and each moves in its own pass.
- **The font files** are in the repo, in `packages/ui/fonts/`: `Resonory-primary.woff2` (Resonory Primary, licensed by the founder, variable 200 to 800), `Geist-mono.woff2` and `caveat.ttf`. No app loads them yet: each surface needs an `@font-face` for them (family names `Resonory Primary`, `Geist Mono` and `Caveat`, matching the stacks above) when it moves, and `caveat.ttf` should be converted to WOFF2 first. Until then every surface falls back to the system fonts in the stacks.
- **The waitlist page** will be redesigned from scratch soon, so it will not be migrated piece by piece. Its theme stylesheet (`apps/waitlist/src/app/globals.css`'s `@theme`, mirrored in `apps/waitlist/src/brand/colors.ts`) and its Welcome email (`apps/waitlist/src/waitlist/welcome-email.ts`, whose colours are named as a frozen old palette) stay as they are until then. How the hero headline marks its key words is settled in that redesign.
- **The logo** has been redesigned (`assets/Resonory-Logo-v2/`), but no app uses it yet. The old files stay in place until each surface moves: the old kit in `assets/Resonory-Logo/`, the waitlist's drawn logo and icons (`apps/waitlist/src/brand/logo.ts`, `apps/waitlist/src/app/icon.tsx` and `apple-icon.tsx`), the extension's `resonory-logo.png` and `resonory-logo-extended.png` and its toolbar icons, and the emails' `email-logo.png`. The emails' lockup PNG should be re-exported from the horizontal lockup at the size the Emails section gives.
- **The UI package** (`packages/ui`: `Button` and `Card`) still has unstyled light-theme placeholders (#ccc and #e5e5e5 borders, 6px and 8px radii), and the web app (`apps/web`) has no Library shell yet: a 720px list on system fonts with `color-scheme: light dark`.
- **The extension** (`apps/extension/lib/apiKeyForm.css`, `apps/extension/lib/badge.ts`) still uses old colours, a 280px popup and green (#16A34A) and red (#DC2626) badges with white text. Today the popup only shows the signed-out API key form, and a save's only feedback is the toolbar badge; the saving, saved, already saved and error popup states above are the target, and "already saved" also needs the API to recognise a repeat save.
