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
  meta:
    fontFamily: "'Resonory Primary', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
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
    typography: "{typography.meta}"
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

The system is tonal by construction. Surfaces separate by small steps (canvas, surface-soft, surface-card, surface-strong), and edges, hovers and the disabled fill are translucent white layers laid over whatever surface they sit on. A 1px hairline is a decorative edge only, never the thing that tells a User where to click or type: interactive boundaries carry their own control border. Type is one family for language and one for records. Resonory Primary, a variable sans, carries every sentence and every headline, from the hero to a button label. Everything the product records about an Item (when, where from, how much was read) is set in the same family, at the meta size.

Density is calm, with air. Motion is slow and springy: one curve, a handful of durations, and a still final state for every animation under reduced motion.

**Key Characteristics:**

- A near-black canvas (#131211) with tonal surface steps; dark only, emails included. There is no light theme.
- Neutral text, from an off-white (#FCFCFC) down through #9E9E9E and #858585 to #636363, with body copy as #F0F0F0 at 74%; every tier at 4.5:1 or better where it is allowed.
- Translucent white for edges, hovers and the disabled fill, so they sit right on any surface.
- One accent, off-white (#FCFCFC), with two meanings only: the primary action's fill, and an Item coming back. No blue, no amber, no brand hue.
- Resonory Primary for everything: language and recorded values alike. There is no monospace.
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

**The No Hue Rule.** The system has no brand hue: no blue, no amber, no rust. Green means success and Red means an error or a destructive action, and neither is used for anything else. The one exception is inside the waitlist's feature illustrations: real photographs, browser window controls and illustrated covers keep their own colours, and the interface around them stays neutral.

**The Errors Are Red Rule.** Errors and destructive actions are Red, and red means nothing else.

**The Borders Are Steps Rule.** Surfaces separate by tonal steps first. The hairline is decoration; anything a User acts on carries the Control Edge, and anything focused carries the Primary ring.

**The Translucent Layers Rule.** Edges, hovers, body copy and the disabled fill are translucent white (the hairline, the Control Edge, the Hover Layer, Body, Unlit), so one value sits right on every surface. Surfaces, the accent and status colours are solid. Emails, which can't render alpha, use each layer's solid value over the canvas.

## Typography

**Sans:** Resonory Primary (with ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif), self-hosted under the founder's licence from `packages/ui/fonts/Resonory-primary.woff2`

**Character:** The family is chosen by what the words are. Resonory Primary, a variable sans (weights 200 to 800), sets every sentence a person reads: headlines at a medium 525 with slightly tightened tracking, the interface and running text at 400, card titles and button labels at 550. What the product records about an Item (its source domain, its URL, when it was saved, how far it was read) is set in Resonory Primary at the meta size, never in a monospace.

### Hierarchy

- **Display XL** (display-xl, Resonory Primary 525, clamp(36px, 8.4cqi, 56px), line-height 1.06, -0.01em): the waitlist and marketing hero headline only. Never in the app.
- **Display** (display, Resonory Primary 525, 32/38, -0.005em): page titles, empty states and the wordmark.
- **Heading** (heading, Resonory Primary 525, 20/26): section headings and panel titles.
- **Body lead** (body-lead, Resonory Primary 400, 17/28): the paragraph under a hero headline, capped at about 30em.
- **Body** (body, Resonory Primary 400, 15/24): running text, field text and dialog copy.
- **Body small** (body-sm, Resonory Primary 400, 13/20): supporting copy, toasts, the Cue, the extension popup.
- **Card title** (card-title, Resonory Primary 550, 14/20, -0.015em): Item titles on cards (clamped to whole lines, never cut mid-word) and button labels.
- **Label** (label, Resonory Primary 500, 12/16, 0.04em, uppercase): tags, Item type badges, form labels and table headers. Nothing else.
- **Meta** (meta, Resonory Primary 400, 12/16): the meta line, recorded values and counts, in the Library, the popup and the digest ("December 5 2026").

### Named Rules

**The One Family Rule.** Every line, recorded values included, is Resonory Primary. A timestamp, a domain, a count or a keycap is set at `meta` (12/16) or `body-sm`; nothing in the product or on marketing pages is monospace, because mono reads as robotic against the brand's calm voice.

**The No Slant Rule.** Emphasis inside a headline is never italic. Headlines are upright Resonory Primary at 525.

**The Label Is Not an Eyebrow Rule.** The uppercase label style is for tags, Item type badges, form labels and table headers only. It is never placed above a headline as a kicker or eyebrow; headings stand unboxed.

**The No Script Rule.** No surface uses a handwritten or script face. The Caveat line that once sat above the waitlist headline is retired; emphasis comes from weight and the off-white tier.

## Layout

Every surface sits on the 4px spacing scale (4, 8, 12, 16, 24, 32, 48, 64, 96) and nothing else; the one off-scale value is the 6px `inset` that keeps a button concentric inside its panel. Layout is calm and spacious: content groups breathe at 24 to 48px, related controls sit 8px apart, and floating palettes stack 8px apart.

### Breakpoints

- **Below 640px:** phones. One column, 16px side gutters (20px on the waitlist).
- **640px (`sm`):** tablets and landscape phones. Desktop component and type sizes switch on here.
- **1024px (`lg`):** desktop. Side-by-side layouts (the waitlist's two columns, the Library's rail beside the grid) start here, and the Item view is a modal rather than a sheet.
- **1440px:** the widest frame. Content stops growing and centres; extra width becomes margin.

Base text is 15px on phones and 16px from 640px on the marketing pages; the app keeps the 15px body everywhere.

### Waitlist and marketing pages

The waitlist is a scrolling page in four parts on the canvas: a header, the hero, the features section and a closing call to action, then the footer. Content is centred, capped at 1280px, with side gutters of clamp(20px, 5.56vw, 80px). The design lives on the Resonory Waitlist canvas in Claude Design.

- **Header:** the logo symbol alone (no wordmark), 22px tall, on the left, 24px from the top. Nothing on the right.
- **Hero:** one centred column, 640px at most, as tall as its content (it no longer fills the viewport), 72px top and 48px bottom padding. Top to bottom: a single forgotten-save card (an Item card: a 44px photo, a `card-title` and a meta line, "Saved 8 months ago · never opened"), 28px of space, the `display-xl` headline, the `body-lead` paragraph (30em at most), 40px, the email field (480px at most), and 16px below it the privacy line in `body-sm` Tertiary with "private to you" in Primary at 500. There is no signup count or avatar row.
- **Features:** a section heading (`display`, centred) and a one-line intro, 48px above a bento grid of six feature cards: from 1024px, six columns with rows of at least 232px and 16px gaps, the Resurfacing card three columns wide and two rows tall, One-click save and Search by meaning three columns each beside it, then the Cue, Reminder and Private cards two columns each. From 640px it is two columns (the large card spanning both), and one column on phones.
- **Closing call to action:** a centred 560px column: a small pile of four overlapping 56px save photos, the heading "Stop losing the things you save" (`display` at clamp(32px, 3.4vw, 44px)), the two-email promise, a second email field with the same "Join the waitlist" button, and "Works in all Chromium-based browsers." in `body-sm` Tertiary 16px below.
- **Rhythm:** the gap between sections is the same throughout: about 192px of air between the hero and the features, and between the features and the call to action. No divider separates them.
- **Footer:** a full-width dashed rule (10px dashes, 10px gaps, white at 16%) above one row: "© 2026 Resonory" in `body-sm` Tertiary on the left and the Privacy link on the right.

The secondary pages (privacy, 404) are a single 640px reading column under the same header.

### Web app: the Library

The app shell is a sticky top bar over a scrolling Library, all on the canvas.

- **Errors are toasts, never text in the page** (every web screen; the root layout mounts the one Toaster). A failure is an error toast that stays until closed. Anything the User can try again (sign out, save, start Google sign-in, the Session check, the Library's first load) gives each try a toast of its own: a new try takes the last try's toast away, so retries never stack, and a retry that fails at once still shows (a toast raised under the id of one being removed went with it). It is taken away when the action works. A failed Session check ("We couldn't check that you're signed in just now") is an error toast with a ghost "Try again" action while the page area stays empty, and a failed first load of the Library ("We couldn't load your Library just now") is the same: the action loads it again, and the page stays blank until a try works. A failed or invalid save is an error toast too. A background look failing leaves the page as it is, with no toast.

- **Top bar** (`app-topbar`): 56px tall, 24px side padding (16px below 640px). The logo mark alone (22px tall: the symbol, no wordmark, linking to the dashboard) on the left; on the right the profile `button-icon` (the User's avatar alone, no name beside it), which opens the profile menu. There is no Save button: V1 capture is the Chrome extension (ADR 0007), so the bar carries no primary action. The bar's header has an optional second row under the logo and profile button, empty by default (it takes no room while empty); the Library draws its search into it (below), so the search is pinned with the bar. One 1px hairline under the whole header shows only once the page has scrolled.
- **Search row** (built): a field on its own row inside the sticky header, under the logo and profile button, centred and up to 640px wide, full width on a phone, 40px tall. The header is 56px tall without the row and 108px with it (56px bar, the 40px field, 12px under it); the row is what the rail's sticky offset is measured from. The field is a `type="search"` input with a leading 20px Phosphor magnifier, 14px radius, Card fill with a 1px Control Edge stepping to Raised on focus, the shared Primary outline on keyboard focus, placeholder "Search your Library", and the browser's own clear button hidden. A `/` keycap in Resonory Primary shows while it is empty and unfocused; once there is text a 16px × clear button (28px target) takes its place. `/` focuses the field from anywhere that is not a field (a key press with a modifier, or while a dialog is open, is left alone); Escape clears a non-empty query and, on an empty field, leaves it. It matches every whitespace-separated word, case-insensitively, as a substring of the Item's title, description, address (the Source URL's domain without `www.` and its ending, and its path; a word with a dot also matches the whole address, and a pasted URL matches the Source URL as saved) or Tags (each Tag counts as its Tag name and as the words in it, so "machine learning" finds `machine-learning`), as the User types, in the browser over the whole Library (root ADR 0008). Items found by meaning join the grid below the word matches, closest first and 20 at most, shortly after the User pauses (the server is asked 300ms after the last change, for 3 characters or more). They look like any other card: nothing marks how an Item was found. If that search fails, nothing is said and the word matches stay. The query is held in the page only: not in the address or in storage. With no Items there is no search row and no rail. Without the shell's row (a page rendered alone) the field is drawn inline.
- **Tag rail** (built): from 1024px a 240px rail on the left, sticky under the 108px header (`top: 108px`) and the rest of the viewport tall with its own scroll. Top to bottom: a "Find a Tag" field (36px, 10px radius; typed text is lowercased with spaces turned to hyphens and matched anywhere in the Tag name; "No Tag matches “…”." when none does), "All Items" and "Untagged" rows, a "Tags" label, then the Tag rows: 36px, 10px radius, the Tag name left (truncated), the count right in `body-sm`. Hover lays the Hover Layer; the selected row takes the Raised fill and a heavier label, with no glow or bright edge. Tags are ordered by count, then name. The filter is one of all, untagged or one Tag, one at a time (choosing the selected one again is not a toggle). Counts are of the Items matching the search; a Tag no matching Item carries is left out unless selected. Below 1024px the rail becomes a "Tags" pill button (`aria-expanded`) at the right of the heading row that opens the same list in a 14px-radius Raised panel above the grid, at most 60% of the viewport tall with its own scroll; picking a row closes it, and it closes when the screen goes to 1024px or wider so it doesn't come back open on shrinking again. The heading row reads "All Items", "Untagged", the Tag name or `Results for “<query>”`, with the count, "in <filter>" when a search and a filter are both on, and a quiet "Show all" / "Clear search" / "Clear". Nothing matching keeps the heading row, reduced to the count ("0 Items", in the same polite status region, so the fall to zero is announced) and the Tags button below 1024px, and shows under it "Nothing here." with `No Items match “<query>” in <filter>.` (or "No Items match this yet.") and "Clear search" or "Show all" (the row's own clear control gives way to it, so there is one on screen). The rail is not on the empty Library.
- **Item grid** (built): a masonry in a column beside the rail (or the full width below 1024px), inside a 1440px-wide, centred area with 24px side padding (16px below 640px) and 24px between rail and grid. The page itself, not the shell, sets that width and padding. Columns: as many as fit with a 280px minimum and a 16px gap (at least one), measured from the grid's own width before the first paint (no cards are drawn until it is known, so they never rise in a one-column guess) and kept current on resize; the cards keep their own heights. Items are newest first (in a search, Items found by meaning come after the word matches, closest first) and placement keeps that reading order left to right: each Item in turn goes into the column with the smallest running height, which then grows by the card's estimated height plus the gap. The estimate is worked from the card's parts (the 16:9 picture, the badge row, the title's and description's lines at a rough character width, the Tag row, the meta line, which wraps when a failure message is long), not measured after render. A sparse Library (1 to 5 Items) stays masonry and fills the left columns at the same card width. The first ten cards rise 12px into place over 280ms on the spring, 24ms apart; changing the search or the filter re-mounts the grid so they rise in again; Items found by meaning that arrive after the word matches are simply there, below them, and the cards already shown keep their place and finish their own rise; reduced motion removes it. Deleting an Item deals the rest into columns again, so some cards may change column: the rise is for the first draw only, so they do not rise a second time, and a card's error toast stays on screen through it. Known cost: the Items sit in column stacks, so the DOM and tab order run down each column, not across.
- **Item view** (built): opening an Item shows it in a modal over the Library, a full-screen sheet below 1024px. See [Item view](#item-view).

### Web app: sign-in

`/sign-in` is a signed-out visitor's first screen, on the canvas with the whole viewport (it sits outside the Library's shell). It is chosen from three prototyped directions (a quiet centred card, this split screen, and a type-led row); the split screen won because it shows Resurfacing at the first signed-out moment.

- **Layout:** one column below 1024px (16px gutters, 24px from 640px), two equal columns from 1024px, capped at 1440px. Left: the logo symbol (22px), then 48px (64px at `lg`) below it the `display-xl` headline "You saved it. Resonory brings it back.", a `body-lead` sentence, 24px apart, then the one primary button and, 16px below it, the privacy line in `body-sm` Tertiary. Right: a picture of the app, 520px wide from 1024px; below that, in the stacked layout, its 358px compact design, centred.
- **The button** is the view's one `button-primary`, "Continue with Google", with Google's own four-colour G (unaltered, 18px) before the label, as Google's sign-in button guidance asks; the label is Resonory Primary rather than Google's Roboto. While it waits it reads "Opening Google" with a spinner and is disabled (and a screen reader hears "Opening Google to sign in"). After a cancelled or failed sign-in, or when Resonory can't be reached, the calm message arrives as an error toast (the Toast below) and the button reads "Try again", the retry; nothing is written into the page. The retry repeats what failed: after a cancelled or failed Google attempt it starts Google again, but when it was asking who is signed in that failed (Resonory couldn't be reached), it asks again first, showing the "Checking you're signed in" state: a User who turns out to be signed in goes on to the dashboard without Google, one who isn't gets the screen, and if it still can't be reached the toast comes back. A signed-in User is sent to the Library and never sees the screen: while the API is asked who is signed in, the same calm "Checking you're signed in" loading state the signed-in pages use (logo, a spinner and that line) stands in for it, and the screen appears only once the answer is that nobody is.
- **The picture** is a miniature of the Chrome extension at work, drawn with the Stageshow kit in this file's own dark look and in the browser the waitlist's Save and Cue illustrations draw (tab strip, toolbar and window body steps, the extension button, the same colour photographs, the popup as the waitlist writes it, a Raised Cue with no edge and a soft drop shadow), on the one easing curve. The browser is pinned a 12px gutter from the top and sides, cropped hard off its foot, and the stage grows to fill its pane (up to 600px; a redesigned 358px crop below 1024px). It loops about 17 seconds and tells the Cue story on two pages written for it: the User saves an essay about forgetting what they read (the cursor presses the toolbar button and the popup opens on "Resonory / Saved" with a green tick); the window steps back while "2 days later" rolls to "7 days later", and under that card the page clears, so the browser that comes forward is empty (a blank tab with no page, no address and no site swatch, the chrome and the extension button still there); they type "how to remember what I read" in the empty address bar and a guide on spaced repetition opens; a Cue says "You saved this 7 days ago" with the Item's photograph, its title (the essay's headline, exactly) and an Article badge and holds (Resurfacing from outside Resonory, which ADR 0002 sends only the query and page title); then the close-window shortcut shows its keys, the window drops out of the crop and, unseen, is reset, and rises again on the essay, where the loop begins. The pages carry real words (a kicker, a headline, two short paragraphs in Body) and then filler bars that fade into the crop; no publication, person, price or count is named. No monospace, no outline or glow. It is decorative (`aria-hidden`); its reduced-motion and thumbnail frame is the held Cue.

### Web app: Settings

`/settings/api-key` is the Settings area's one page for now, reached from "Settings" in the profile menu. It sits in the signed-in shell, so it has the app top bar and the Session check; a signed-out visitor is sent to sign in like any other signed-in page. It is chosen from three prototyped directions (a quiet single card with the key shown inline, this guided setup, and a compact row with a reveal dialog); the guided setup won because it tells a first-time User what to do next.

- **Layout** (Guided setup): one column, at most 640px wide, 16px side padding (24px from 640px), 40px below the top bar. The page heading "API key" in `heading` Primary, then a `body` Body sentence 8px below ("Your API key lets the Resonory extension save Items for you. Three steps connect it."). While the key is fetched, a `body-sm` Secondary line, "Checking for your API key…".
- **The path:** a Card, 24px padding, holding three numbered steps 24px apart: "Create an API key", "Copy it" and "Paste it into the extension". Each step is a 28px round marker, 16px before its title in `card-title` Primary, with its content 8px below in `body-sm` Secondary. A marker holds the step's number on Raised in Secondary; once the step is done it turns to a Green check on a Green wash, and a screen reader hears "(done)". With no key, step 1 says "You can have one at a time. It works for a year and can only save Items." over a primary "Create API key" button 12px below, which reads "Creating…" and is disabled while it runs; step 2 says the key appears there once, right after creating it. Right after a create, step 2 holds the key. With a key but not just created, step 1 and 2 are done and step 2 says it was shown once. If a create's answer never arrives, the page asks for the key again; when one was made after all, step 2 says "We couldn't confirm your API key reached you, so its value is lost" and to revoke it under Manage and create a new one, and Create stays hidden. Step 3 is always plain guidance: open the extension, choose Options, paste the key into the API key field. After a revoke, focus moves to step 1's title, since Revoke left the page.
- **The one-time reveal:** the full key in a read-only text input (selected when focused; one font, since a key is not monospace) with a Copy icon button beside it, 8px apart, then a Green "Copied" line and the note "This is the only time your key is shown, and it won't be shown again. Copy it before you leave this page. If you lose it, revoke it and create a new one." The copy button swaps its icon for a check and the line says "Copied" for 2 seconds. The key lives in page memory only: it is gone when the User leaves or reloads, and then only the key's start is known (the API keeps a hash). A copy the browser refuses is an error toast that says to select the key and copy it by hand. A polite live region announces that the key is ready.
- **Manage:** for a key that exists, a "Manage" heading (`card-title` Primary) 40px below the path, and under it a Card, 12px below, holding a list of what is safe to show: "Starts with" (the key's first characters and an ellipsis, left out if the API did not store them), "Created" (the day, "March 5 2026"), "Expires on" (the day, "March 5 2027": a key lasts a year; left out for a key with no expiry) and "Last used" (a relative time, or "Not used yet"), and a ghost "Revoke" 16px below. Once the key has expired, and until a request carrying it makes the API delete it (after which the page shows the no-key state), the label reads "Expired on" and a `body-sm` Secondary line 12px under the list says "This key no longer works. Revoke it, then create a new one."; Create stays hidden until it is revoked. Revoke only opens the delete-confirm dialog ("Revoke this API key?", "The extension will stop saving until you add a new key.", a danger "Revoke" that reads "Revoking…" while it runs). Once revoked the page returns to the no-key state, so the User can create a new key.
- **One key:** the page offers Create only while the User has no key, and the API agrees: a second create is a 409. When that happens (a second tab made a key first) the page raises an error toast, "You already have an API key. Revoke it under Manage to create a new one.", looks again and shows the key that exists, as a key that was shown once (never as a lost one).
- **Errors** are toasts, never text in the page: a failed load ("Try again" action), create or revoke (the key stays shown and is said to be still active), each in plain words. An ended Session signs the User out through the Session check, as elsewhere.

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
- **Scrim** (`background: rgb(0 0 0 / 0.6)`): the full-screen layer under a dialog or the Item view. Flat black, no blur.
- **Lit glow** (`box-shadow: 0 0 0 1px #FCFCFC, 0 0 28px rgb(252 252 252 / 0.22)`; a 22px blur on phones): an Item that has come back. The only light in the system.
- **Pile edges** (`box-shadow: 0 5px 0 -2px #1D1C1B, 0 5px 0 -1px rgb(255 255 255 / 0.1), 0 10px 0 -5px #1D1C1B, 0 10px 0 -4px rgb(255 255 255 / 0.08)`): a stacked card on the waitlist wall, two card edges peeking out below it. It depicts the pile of Items and is used only on stacked Item cards.

### Named Rules

**The Only Light Is the Lit Card Rule.** Shadows are black and soft. There are no glows anywhere except the soft white Lit glow on an Item that has come back, and its thread. Focus is an outline, never a glow. The waitlist does not use the Lit glow at all: a save coming back there is shown by its colour returning, a small lift and the rising dot.

### Motion

Movement is how depth changes, so it lives here. Everything moves on one curve, the spring: `cubic-bezier(0.32, 0.72, 0, 1)`, a quick start that settles slowly. Only opacity and transform animate (plus colour, border and shadow on hover), never layout.

- **150ms:** hover and colour changes: a button's fill, a chip's text, an edge brightening.
- **300ms:** small state changes: the 0.97 press scale and its release, a chip being selected, a toast, a dialog or the Item view's modal fading and scaling in from 0.98.
- **600ms:** surfaces arriving: the Item view's sheet sliding up from below, the Cue's fade, the joined card replacing the waitlist form.
- **900ms:** Resurfacing: a card lighting up, its thread drawing in, its dot rising, the Cue moving into place, and the waitlist's forgotten save rising in on load. Rest is slow on purpose; this is the moment the product exists for.

Three motions run on their own timing, and they are the only exceptions to the spring: the card wall's drift (44s, `ease-in-out`, alternating, a few pixels to and fro), the spark that runs along a drawn thread (1.4s, `linear`, repeating) and the spinner's turn (900ms, `linear`, repeating: a continuous rotation must not ease on every turn, which would stop and start it). A looping skeleton pulse on a Processing card uses the spring at 900ms, alternating.

**Scroll.** The waitlist site scrolls through Lenis (`apps/waitlist/src/motion/smooth-scroll.tsx`) on the window's own scroll: a wheel or trackpad scroll eases to rest (`lerp` 0.1, a quick start that settles slowly, like the spring) instead of stepping. Touch keeps the device's native scroll. Under reduced motion Lenis is not mounted and the page scrolls natively.

**Scroll reveal.** Each part of the waitlist page arrives once: the hero on load, as a CSS keyframe (`hero-rise` in `apps/waitlist/src/app/globals.css`) so its words and form are in the server's HTML visible and show without JavaScript; everything below it as a fifth of it scrolls into view (`apps/waitlist/src/motion/reveal.ts`): surfaces arriving, 600ms on the spring, transform and opacity only, parts 60ms apart in reading order. The features heading and intro rise 16px; then the six feature cards rise 24px, one after another. In the closing call to action the four saves drop onto the pile from 12px above (scale 0.96 to 1, 80ms apart), the picture of the pile being built, then the heading, the promise, the form and the fine print rise 16px beneath them. In the hero the headline, the paragraph, the form and the privacy line rise 16px one after another, starting 100ms after load, so the words are readable while the forgotten save is still rising in grey on its own slower timing; the save coming back stays the moment the hero lands on. The nav and the footer never move.

**Reduced motion.** Under `prefers-reduced-motion: reduce` nothing animates or transitions, and every part shows in its final, still state: the wall in place without drift, a lit card already lit with its thread drawn (no spark) and its dot risen, the Cue in place, skeleton bars at full opacity, panels and dialogs present without a slide or fade, the page scrolls natively without Lenis, and the hero and every section below it are already in place. State still changes; it just changes at once. Nothing that carries meaning is conveyed by motion alone.

## Shapes

Everything is soft-cornered and nested concentrically: an element inside a rounded container takes the container's radius minus the inset between them, so the curves stay parallel. A 14px panel with a 6px inset holds a 10px button; that is the canonical pairing, and it is why the waitlist field and the nav pill pad 6px on their button side and more on their text side.

- **Pill** (`rounded.pill`, 9999px): things that frame the screen or toggle a filter: the nav pill, the footer pill, buttons inside a pill, tag chips, the browser demo's address bar.
- **Panel** (`rounded.panel`, 14px): surfaces a User reads or types into at length: the waitlist email field and its joined card, the Cue, dialogs and the Item view's modal (its sheet fills the screen and has square corners).
- **Card** (`rounded.card`, 12px): Item cards, the browser demo's window, toasts.
- **Button inset** (`rounded.button-inset`, 10px): buttons, text inputs and icon buttons.
- **Tile** (`rounded.tile`, 8px): small tiles: a Thumbnail inset inside a card, the Related Items thumbnail, the Cue's logo tile, icon tiles.
- **Keycap** (`rounded.keycap`, 6px): keycaps and Item type badges. Favicons take 4px and skeleton bars 2 to 3px.

The same radius holds at every breakpoint.

**Borders are 1px**, always: a hairline where the edge is decoration, a control-border where it marks something a User types into or ticks, Red on a field in error. Nothing is drawn with a 2px border; the 2px line in the system is the focus outline.

### Imagery

- **On the waitlist,** saves carry real photographs (licensed stock until the product has its own), cropped with `object-fit: cover` and rounded to the Tile radius. Each photo matches its save's title and is readable at the size it is shown. The page carries no photo credit line. Feature illustrations may use real third-party site icons, never drawn look-alikes.
- **In the Library,** Item cards show the Item's real Thumbnail, cropped with `object-fit: cover` to a 16:9 frame that runs edge to edge across the top of the card and shares its 12px top corners. An Item without a Thumbnail shows no picture area and no placeholder: its card is text only, and the grid's rows absorb the difference. Thumbnails are never overlaid with text or badges.

## Components

Every component below is built from the frontmatter tokens; the token names in brackets are its frontmatter entries. Every interactive component shares one focus treatment: on `:focus-visible`, a 2px solid Primary (`text-heading`) outline at a 2px offset, following the component's radius. It appears at once, without a transition, and it never glows.

### Buttons

Quiet, solid and tactile. Every button is 40px tall (36px inside a pill), labelled in `card-title` (Resonory Primary 550, 14/20), with a 10px radius (a pill inside a pill), and a 20px icon where it has one, 8px from the label.

- **Primary** (`button-primary`): Off-white fill, On White label. The one filled off-white button per view: the action the view exists for (Save in the Library, "Join the waitlist" on each waitlist form, the email's call to action). It may carry a trailing ↵ keycap.
- **Primary, hover and press** (`button-primary-active`): the fill steps to Pressed White on hover (150ms) and stays there while pressed.
- **Primary, disabled** (`button-primary-disabled`): Unlit fill, Secondary label, no hover, no press scale, a default cursor. A busy button ("Saving…", "Joining…") takes the disabled look, swaps its label and drops its keycap.
- **Secondary** (`button-secondary`): Raised fill, Primary label, a 1px Control Edge. Hover brightens the edge to Tertiary (#858585). Used for every action that is not the view's primary.
- **Ghost** (`button-ghost`): no fill, no edge, Body label, 12px side padding. Hover lays the Hover Layer over it and lifts the label to Primary. For low-weight actions: Cancel, "Open Library", inline actions in a toast.
- **Danger** (`button-danger`): Raised fill, Red label and a 1px Red edge, so it reads as destructive on any surface. Hover steps the fill down to Card, where Red still holds 5.1:1; the label and edge stay Red. Used only to confirm a destructive action (Delete in the delete-confirm dialog; "Revoke" in the same dialog on the API key page), never for the action that opens that dialog, which is a ghost or icon button (the API key page's "Revoke" is a ghost).
- **Icon** (`button-icon`): a 36px square, 10px radius, no fill, a 20px icon in Secondary. Hover lays the Hover Layer over it and lifts the icon to Primary. It always has an `aria-label`, and a tooltip on hover from 640px. Disabled, the icon drops to Tertiary, since an enabled one is already Secondary.

**States, for every button:** hover changes colour over 150ms on the spring; press scales to 0.97 over 300ms and springs back on release; focus is the shared Primary outline; disabled removes hover and press and sets the label in Secondary (an icon button's icon in Tertiary). A disabled button stays in the tab order only when its reason is explained nearby.

### Keycap (signature)

A small key etched into the interface, purely decorative (`aria-hidden`), set in `meta` (Resonory Primary 12/16).

- **Standalone** (`keycap`): Raised fill, Secondary glyph, a 1px hairline edge, 6px radius, 22px tall with a 22px minimum width and 6px side padding. For keyboard hints beside text ("↵ to save").
- **Inside a button:** the keycap takes the button's label colour (On White on a primary): its edge is that colour at 18% and its fill that colour at 7%, so it reads as a key pressed into the button. 6px radius in a 10px button, a 26px circle in a pill button, 8px from the label and 6px from the button's trailing edge. It hides below 360px wide.

### Inputs and fields

- **Text input** (`text-input`): Card fill, a 1px Control Edge, 10px radius, 40px tall, 12px side padding, `body` text in Body, placeholder in Tertiary. Its label sits 8px above it in `label` style, Secondary; help text sits 8px below in `body-sm`, Tertiary.
- **Search field, the waitlist email field** (`input-search`): Card fill, a 1px Control Edge, 14px radius, `body` text in Primary, padding 6px on the button's side and 16px on the text's, with the primary button docked inside on the right at a 10px radius. The waitlist's field has no leading icon and is capped at 480px.
- **Hover:** the edge brightens to Tertiary (#858585) (150ms).
- **Focus:** the shared Primary outline, 2px at a 2px offset, round the whole field (`:focus-within` for the search field, whose drop shadow stays). The edge does not glow. The waitlist's email field is the one exception: on focus its Control Edge brightens to #F0F0F0 at 60% and its fill steps to Raised, with no outline.
- **Error:** the edge turns Red and a message row below (8px gap) shows a 16px warning icon and the message in `body-sm`, both Red. The field gets `aria-invalid` and is described by the message. The error clears on the next edit.
- **Disabled:** Muted fill, hairline edge, Tertiary text, no hover.
- **Success, the waitlist's joined card:** the form is replaced (600ms) by a panel of the same shape on Card: a 24px Green check, the confirmation in `card-title` Primary and the follow-up in `body-sm` Secondary.

### Tag chips

- **Unselected** (`tag-chip`): Muted fill, a 1px hairline edge, the Tag name in `label` style (uppercase, 0.04em) in Secondary, a pill 28px tall with 12px side padding. Hover lifts the text to Primary (150ms).
- **Selected** (`tag-chip-selected`): Raised fill, a 1px Control Edge, Primary text and a leading 16px check icon 4px from the name, so selection reads by edge, icon and text, never by the barely-visible tonal step alone.
- A chip in the filter row is a toggle button with `aria-pressed`; "All" is selected when no Tag is. The Item view's chips are in the unselected style, 8px apart, wrapping; a long Tag name wraps inside its chip, so their radius is 14px, half a one-line chip's height, rather than a full pill.
- **The Item view's ×:** each chip there ends in an always-visible 16px Phosphor × in Secondary that takes the Tag off, in a 26px round button filling the chip's end. Its press area is 36px, reaching past the chip to the middle of the gap. Hovered it takes the Hover Layer and the icon lifts to Primary; the shared Primary focus outline is drawn inside it. It has the button press scale. Its accessible name and tooltip name the Tag ("Take off memory"). While its Tag is coming off the whole chip is at 50% opacity (150ms) and the × does nothing. Library cards show their Tags without a ×.
- **"Add Tag":** after the last chip, on its own when there is none: a button 28px tall with a 14px radius, a 1px Control Edge, no fill, a 16px Phosphor plus 4px before "Add Tag" in 12/16 at 500, Secondary. Its press area is 36px. Hovered it takes the Hover Layer and the text lifts to Primary; the shared Primary focus outline and the button press scale. Pressed, it turns into the Tag field.
- **Tag field:** in the button's place, a text input as tall as the chips, so nothing moves: 28px, 180px wide, 14px radius, 12px side padding, Card fill, a 1px Control Edge, 14/20 text in Primary, "Tag name" as its placeholder in Tertiary, and the shared focus outline. Its list is a menu's panel (14px radius, Raised, 6px inset, the Palette shadow, no edge), 260px wide and at most 300px tall with its own scroll, 6px from the field and at least 16px from the window's edges. It is drawn over the view, so the view's scroll doesn't clip it. Rows are `body-sm` Primary, 36px tall from 1024px and 44px below, 10px radius, the Hover Layer when highlighted by pointer or keyboard; a long Tag name wraps. A row whose Tag is on its way is at 50% opacity. It opens in 150ms on the spring, from the field's corner (scale 0.96 and a fade); closing is immediate.

### Item type badges

- **Style** (`type-badge`): the Item type's name in `label` style, Secondary on a Raised fill (Tertiary fails on Raised), 6px radius, 2px by 6px padding. Text only: no icon and no per-type colour, so the five read as one family.
- **Labels:** ARTICLE, POST, LINK, VIDEO, AUDIO, and in the same way IMAGE, PDF, CODE and FILE for the other Item types. A badge always shows the Item's type, never its card style (an Instagram save is a POST).
- **When:** on every Ready or Failed Item's card and in the Item view, before the source domain. A Processing Item has no type yet, so it has no badge.

### Item card (signature)

The unit of the Library and of the waitlist's illustrations, and the brand's main material.

- **Library** (`item-card`, built): a plain `article`: Card fill, 12px radius, a 1px hairline edge. The whole card opens the [Item view](#item-view): a link to the Item's address lies over all of it, named by the title (the Source URL when there is none), so Enter opens it and the browser's own new-tab clicks work. The source link and the "More actions" button sit above that link, not inside it, and keep their own clicks. Hovering the card steps its fill to Raised and lifts the meta line and "+N" from Tertiary to Secondary over 150ms; focus draws the shared Primary outline around the whole card. The Thumbnail, when there is one, runs edge to edge across the top in a 16:9 frame (`object-fit: cover`, an empty alt, a plain lazy `img` because the link is signed and short-lived, Items ADR 0008), sharing the card's top corners; with none the card is text only, with no picture area and no placeholder. Below it, 12px padding and 8px between rows: the type badge and the source domain on one row (the badge in `label` style, Secondary, uppercase and without a fill; the source domain as a link (`body-sm` 500 Primary, underlined, with a 14px Phosphor arrow-up-right after it, a leading `www.` removed, truncated) that opens the Source URL in a new tab and takes the shared Primary focus outline; an Item with no type yet shows no badge); the title in `card-title` Primary clamped to three whole lines (an Item without a title shows its Source URL in `meta`, truncated); the description in `body-sm` Secondary clamped to two lines; up to three Tags as small `label` chips on the Hover Layer (a long Tag name truncates on one line) with a quiet "+N" for the rest; and the meta line in `meta` Tertiary, the exact day it was saved with the year ("December 5 2026", in the User's time zone). Tags show as their Tag name and do not yet say whether the AI or the User put them there. Library cards do not scale on press.
- **Delete** (built): at the end of the header row, pushed to the right edge, sits a quiet "More actions" button, always visible (never hover-only): a 20px Phosphor three-dots icon in Secondary, in a 40px circle pulled 10px into the 20px row so the card does not grow. Hovered or open it takes the Hover Layer and the icon lifts to Primary; the shared Primary focus outline on focus. Its accessible name says which Item it acts on ("More actions for <title>", or the Source URL when there is no title). It is on every card, whatever the Item's status. It opens the **Item menu**: the profile menu's panel (14px, `surface-strong`, 6px inset, the Toast's shadow, no edge), 192px wide, right-aligned under the button 4px below it, with one 36px row, a Red "Delete Item…" with a 16px Phosphor trash icon (the Hover Layer when highlighted, by pointer or keyboard). It opens in 150ms on the spring, growing from the button's corner (scale 0.96 and a fade); closing is immediate; under reduced motion it simply appears. Choosing it closes the menu and then opens the delete-confirm dialog (the dialog opens once the menu has closed, because the menu holds focus while it is open and would pull it out of the dialog): "Delete this Item?", "This Item, its Thumbnail and its Tags go for good. This can't be undone." and a danger "Delete Item" that reads "Deleting…" while it runs. Cancel and Escape leave the Item and return focus to the "More actions" button. On success the card leaves at once, with no reload, the other cards keeping their order, and focus moves to the next card's "More actions" button in the order the grid shows them (newest first, or while searching, word matches and then the Items found by meaning, closest first), not the page's, where columns interleave (the previous card's when the last one went); deleting the last Item shows the empty Library and focus moves to its heading. An Item already gone (404) leaves the same way with no message. Any other failure is an error toast carrying the API's message, or, when the answer has none (a proxy's 502, a request that never arrived), "We couldn't delete this Item just now. It is still in your Library. Check your connection and try again."; the card stays and the dialog stays open and not busy, so the User can try again. An ended Session signs the User out. The control was chosen from three prototyped placements (a corner icon over the card, this overflow menu, and a bottom action row); the overflow menu won because it keeps the card calm and leaves room for later actions. Built in `apps/web/src/app/(library)/item-menu.tsx`.
- **Processing** (built): the card of an Item still being Processed has the same shape and fill; its meta line reads "Processing" and pulses between 100% and 45% opacity every 1.6s. It has no type badge yet, and shows a Thumbnail, title or description as soon as the Item has them. There are no skeleton bars. (The skeleton treatment drawn in earlier versions of this spec is not built.)
- **Failed** (built): the card's meta line shows the Item's failure message ("Couldn't save this page" when there is none), with the rest of the card as for any Item. No Retry button yet.
- **Waitlist** (marketing illustrations): Raised fill, 12px radius, no edge, a soft dark drop shadow, 8 to 12px padding: a real photo, a `card-title`-weight title (12 to 14px) and a meta line in Resonory Primary, Secondary ("psyche.co · May"). No type badge, no description line.
- **Lit** (an Item that came back, in the Library): the card goes fully opaque, gains the Lit glow (a 1px off-white edge and the soft 28px white glow), rises 4 to 6px and scales to 1.035, and a 6px off-white dot rises into its top-right corner. Every change is opacity or transform, over 900ms on the spring. Lit is the only state that glows, and it never changes the card's text colours.

### Navigation

- **Waitlist header:** the logo symbol alone, 22px tall, in a 44px-tall link on the left. No pill, no button, nothing on the right. The secondary pages use the same header.
- **App top bar** (`app-topbar`): the canvas, 56px tall, `body-sm` Primary, laid out as in Layout. It has no fill change or shadow of its own; a hairline appears under it once the Library scrolls. The profile button is a 40px circle holding the 32px avatar (the initial on a chip when there is no picture), pulled 4px right so the avatar meets the page's edge; hovered or open it takes the Hover Layer. Its accessible name carries the User's Display name ("Profile menu, <name>"), since the name is not shown beside it. It opens the **profile menu**: a 14px panel in `surface-strong` with a 6px inset, 224px wide (never wider than the viewport less 16px each side), the Toast's shadow and no edge, right-aligned under the button 6px below it. It holds the User's Display name (`body-sm` at 550, Primary) and email (13px, Secondary), each on one truncated line, a hairline, and two 36px rows, "Settings" (a link to the API key page, [Web app: Settings](#web-app-settings)) above "Sign out" (each `body-sm` Primary, 10px radius, the Hover Layer when highlighted, whether by pointer or keyboard). It opens in 150ms on the spring, growing from the button's corner (scale 0.96 and a fade); closing is immediate; under reduced motion it simply appears. Enter or Space on the button opens it with focus moved into the menu, Escape or a press outside closes it and returns focus to the button. Choosing "Sign out" asks the API to end the Session, then goes to `/sign-in`; if the API can't, the User stays on the page with an error toast ("We couldn't sign you out just now. Check your connection and try again.") and can choose it again.
- **Footer** (the waitlist): a full-width row under a dashed rule (10px dashes and gaps, white at 16%): "© 2026 Resonory" in `body-sm` Tertiary on the left, and on the right a "Privacy" link in Secondary with a 1px underline 4px below the text in Secondary at 50%, solid on hover.

### Feature cards (waitlist)

Six cards on Card (#1D1C1B) with a hairline edge, 12px radius and 24px padding: an illustration, then a `heading` title and a `body` description in Secondary. A card lifts 2px and steps to Raised on hover, and its illustration plays one short story; every card shows its finished state at rest, so a screenshot or a touch screen never sees an empty card.

- **Your saves come back on their own** (large): three stacked app windows. Hover eases your draft back and brings a saved article forward, with a "Fits your draft" tag.
- **Save any page in one click:** a browser with tabs and the Resonory extension button. Hover clicks it and a small popup says "Saved".
- **Search by what it's about:** a search field holding a question and two result cards whose titles share none of its words. Hover deletes and retypes the question; the results fade out and ease back in.
- **A nudge while you browse:** a browser that searches and opens an article; the Cue arrives from the top-right corner ("You saved this 4 months ago").
- **Bring it back on a date:** an open date picker. Hover picks the 14th (Raised fill, Control Edge) and the save due that day rises in.
- **Private to you:** six translucent saves behind a "Only you can see your library" pill. Hover fades them further behind the lock.

Window controls (red, yellow, green) and photographs are the only colours, as the No Hue Rule allows. Text in these illustrations is Resonory Primary only, in sentence case.

### Cue (signature)

- **Style** (`cue`): Raised at 94% with a 16px backdrop blur, a hairline edge, 14px radius, 10px by 12px padding, the Cue shadow. A 32px canvas tile (8px radius) holds the logo symbol; beside it, 12px away, "You saved something like this" in `card-title` Primary with a `meta` "now" stamp in Secondary at the right, the quoted Item title in `body-sm` Secondary (two lines at most), and a `meta` line in Secondary naming the type and when it was saved ("X post · saved 3 months ago").
- **Entry:** it fades in over 600ms and moves into place over 900ms on the spring, sliding in from the right on desktop and from above on phones, after the lit card it names has begun to light. The Cue and the lit card always name the same Item.
- **Use:** only for a Cue in the glossary's sense, Resurfacing triggered by what the User is doing outside Resonory. It is never a generic notification; quiet confirmations are toasts.

### Item view

One Item, over the Library. The Column design was picked from five prototyped ones (Column, Lightbox, Index card, Book and Command).

- **Container:** from 1024px a centred modal, 720px wide and at most the viewport less 32px above and below, on Card with a 14px radius and the Dialog shadow over the Scrim. Below 1024px a sheet that fills the screen. All nine Item types share one layout.
- **Bar:** 56px, fixed at the top of the view on Card over a 1px hairline, with 16px side padding. On the left the close `button-icon` (a cross on the modal, a back arrow on the sheet; "Close" either way) and, 8px after it, two `button-icon`s side by side, "Previous Item" and "Next Item" (caret left and right). The one with no shown Item on its side is disabled, as at the first or last Item. On the right "Open source", a 36px ghost link with a 20px arrow-up-right that opens the Source URL in a new tab.
- **Column:** everything under the bar is one scroll, in this order. The Thumbnail, whole (never cropped) in an edge-to-edge 16:9 frame on the canvas; then, with 24px padding (16px at the sides below 640px) and 24px between groups: the type badge, source domain and saved date on one `body-sm` Secondary line (a long domain truncates) over the title in `heading`, 12px apart; the whole description in `body`; every Tag as a chip; and the Text. A part the Item doesn't have leaves no hole: no Thumbnail, or one that won't load, means no frame. An Item without a title shows its Source URL there. Long words, addresses and Tag names wrap.
- **Player:** a Video or Audio Item from YouTube, Spotify or SoundCloud has a primary "Play" button with a 20px play icon in the middle of the media frame, over the Thumbnail, or on the bare canvas when there is none. Pressing it puts the provider's own player in the Thumbnail's place in the same 16:9 frame, so nothing below moves. Nothing is asked of the provider before that. YouTube (on its no-cookie domain) and SoundCloud fill the frame and start at once; Spotify's player sits in the middle of it, 352px tall (152px in a frame under 626px wide), and waits for its own play button. Focus moves beside the player, so the next Tab enters it, and Tab comes back out to the bar. Escape closes the view unless focus is inside the player, which keeps its own keys. Closing the view or moving to another Item takes the player away. Every other Video and Audio Item, and an address there that isn't something to play, has its Thumbnail alone, with "Open source" in the bar.
- **File player:** a Video or Audio Item whose Source URL is a media file (`.mp4`, `.m4v`, `.mov`, `.webm`, `.mkv`, `.mp3`, `.m4a`, `.aac`, `.ogg`, `.wav`, `.flac`) has the same "Play" button, which puts our own player in the same frame and starts it: the video, whole, or the Thumbnail for an audio file. A 16px spinner in Secondary holds the middle while the player loads. The controls are a 48px strip along the foot of the frame, Ground at 90%: play or pause and mute as `button-icon`s, and between them the timeline (a 4px Hover Layer track, its played part and the 12px thumb over it in Secondary: off-white is not for a control) and the time in 12px Body. Over a playing video the strip fades out over 300ms unless the pointer is on the picture or the keyboard is on a control; a press on the picture plays or pauses. On the timeline the left and right arrow keys seek by 5 seconds. A file that won't play gives the frame back to the Thumbnail, without "Play", and a plain toast says "This file won't play here. Try opening its source."; focus stays in the view.
- **Text:** a label in `card-title` Primary, 12px over the Text in `body` Body, its paragraphs 16px apart. The label says what the Text is: "Article", "Post", "Captions" (a Video), "Transcript or show notes" (an Audio), and "Text" for any other type. The card's details show at once and the Text fills in below them when it arrives, the modal growing around its centre to fit; an Item with no Text has no section. The answer also brings the Item as it is now, and the view and its card take that over at once, without the cards rising again. A failed load is an error toast, "We couldn't load this Item's Text just now. Check your connection and try again.", with "Try again"; for an Item deleted elsewhere it says "This Item is no longer in your Library. It may have been deleted.", with nothing to try. Either goes when the view closes.
- **Adding Tags:** "Add Tag" ([Tag chips](#tag-chips)) is there whether the Item is Processing, Ready or Failed. The field takes focus and offers the User's Tags, most recently used first, without those on the Item. Typing narrows them to the ones with the text anywhere in the Tag name, read as a Tag name is written ("Machine Learning" finds `machine-learning`), and a name the User has no Tag by gets a last row, "Create “deep-work”". A name already on the Item gets a Secondary line instead, "“deep-work” is already on this Item."; with nothing to offer the line says "Type a name to create a Tag.", or "Loading your Tags…" until they arrive.
  - **Keyboard:** no row is highlighted until the User picks one with the up and down arrow keys or the pointer. Enter adds the highlighted row, or else exactly what was typed. The left and right arrow keys move the cursor, not the view. Escape closes the field, with focus on "Add Tag"; the next one closes the view. A press elsewhere in the view or on the Scrim, or Tab, closes only the field; the next press on the Scrim closes the view.
  - **Adding:** the chip shows once the API confirms, and the card, the Tag rail, the search and the filter follow. The field then clears and stays open with focus, no row highlighted, and a polite live region says "memory added". What the User has typed since, or a row they have gone to, stays as it is, and a highlight stays on its Tag when the rows change. An Item the filter or search no longer matches, such as after its first Tag under "Untagged", stays open. Moving to another Item drops half-typed text, but not a Tag already asked for.
  - **Failures:** the typed text stays, also while the toast is closed, and an error toast gives the API's message, or, when it has none, "We couldn't add “memory” to the Item just now. Check your connection and try again." If the User's Tags don't load, a toast says "We couldn't load your Tags just now. You can still add one by typing its name."
- **Taking a Tag off:** a chip's × ([Tag chips](#tag-chips)) takes the Tag off at once, with no confirmation or undo, whoever put it on and whether the Item is Processing, Ready or Failed. The chip dims until the API confirms, then goes, and the Item's card, the Tag rail, the search and the filter follow. Focus moves to the next chip's ×, or to "Add Tag" when there is none, and a polite live region says "memory taken off". Moving to another Item or closing the view doesn't stop a change. A failure leaves the Tags as they were and is an error toast with the API's message, or, when it has none, "We couldn't take “memory” off the Item just now. Check your connection and try again."; when the Item or Tag is gone it says "That Item or Tag is no longer there. It may have been deleted." Each change that fails, adding or taking off, has a toast of its own, which trying that change again replaces; one that fails after the User has moved on still shows. They all go when the view closes or moves to another Item. An ended Session signs the User out.
- **Processing and Failed:** a `body-sm` Secondary line under the title says "Processing", pulsing as on the card, or gives the failure message. While the Item is Processing the view looks again every five seconds (not in a hidden tab) and fills in when it is Ready or Failed; a look that fails changes nothing.
- **Address:** `/dashboard?item=<id>`, kept with the browser's history API. Opening adds a history entry, so Back closes the view, Forward opens it again and a reload keeps it open; the Library stays as it was, with its search and Tag filter. An address for an Item that isn't in the Library shows the Library with a plain toast, "That Item isn't in your Library. It may have been deleted.", and the address goes.
- **Moving between Items:** the two buttons and the left and right arrow keys go through the Items the search and Tag filter show, in the grid's order (the list's, not the masonry's columns: newest first, then any found by meaning, closest first), one Item for a held key. The new Item starts at its top, without motion, and replaces the address in the same history entry, so one Back still closes the view. The arrow keys stay with a player, once Play is pressed, or a dialog on top of the view while it has focus; on the Play button itself they still move. An Item the search or filter hides (reopened with Forward, say) keeps its place: both ways lead to the nearest shown Item on that side of it in that order, and a button is disabled only when none is shown there.
- **Taking off the filtered Tag:** when the Library is filtered by a Tag and that Tag comes off the open Item, the view moves to the next Item the search and filter show, or to the previous one when none follows, as "Moving between Items" describes, so the User can work through a Tag. With none left it closes on the no-match state, with focus on its heading. Either way "memory taken off" is still announced: the live region belongs to the Library, and the modal view takes it in while it is open (`aria-owns`). It waits for the API to confirm, and does nothing if the User has left that Item by then. A delete confirmation open over the Item goes with it. Taking off any other Tag, or an Item no longer matching the search or "Untagged", leaves the view where it is.
- **Behaviour:** it is a modal `dialog`. Focus starts on the view itself, so the up and down arrow keys and Space scroll it at once, and Tab stays inside, but for a [toast](#toast) on screen; the Library behind doesn't scroll or change width. The close button, Escape and a press on the Scrim close it, and focus returns to the shown Item's card (to the Library's heading when a search or filter hides the card). The page moves only when that card is off screen, as after moving far.
- **Delete:** at the right end of the bar, after "Open source", a 36px `button-icon` with a 20px trash icon ("Delete"). It opens the [delete-confirm dialog](#delete-confirm-dialog) over the view, with a Scrim of its own; cancelling returns to the view, with focus on the button. Once the Item is deleted the view closes, its address goes from the browser's history, and focus moves to the neighbouring card as it does from the card menu; if a search or filter hides the Item's own card, that is the nearest card still shown. A failure is an error toast, with the view and the confirmation left open; it goes when the view closes.
- **Motion:** the modal fades in and scales from 0.98 over 300ms; the sheet slides up over 600ms; the Scrim fades over 300ms. Closing is immediate. Under reduced motion it simply appears.
- **Built** in `apps/web/src/app/(library)/item-view/`.

### Related Items

A section at the foot of the Item view: the heading "Related Items" in `heading` Primary, 24px above a list of up to five rows, 4px apart. Each row is a link: a 48px Thumbnail tile (8px radius; a Raised tile with the type's 20px icon in Tertiary when the Item has no Thumbnail), and beside it, 12px away, the title in `card-title` Primary (two lines at most) over the source domain in `meta` Tertiary. Rows have 8px padding and a 10px radius; hover fills them Raised and lifts the source domain to Secondary. With no Related Items the section is not shown at all, rather than saying "none".

### Empty state

When the Library has no Items, or a search or Tag filter matches none, the grid's place holds a centred column up to 400px wide, 96px from the top (48px below 640px): one line in `display` (Resonory Primary 525, 32/38) in Primary, then a sentence in `body` Secondary 12px below saying what to do next.

- **Empty Library, first run** (a new User): "Nothing saved yet." and a sentence saying Items are saved with the Resonory extension for Chrome, then a secondary "Add to Chrome" button 24px below, and, 40px below that, one line in `body-sm` Tertiary on Resurfacing ("Later, Resonory brings back the ones you forgot, at the moment they're useful."). The four parts rise 12px in turn on arrival, 600ms on the spring, 60ms apart; under reduced motion they are simply there. The whole column, first run or the quieter "Nothing here.", sits centred both ways in the space under the top bar (not in the viewport: the bar's height is taken off first); a Library that holds Items is not centred, it starts at the top. The button opens the extension's Chrome Web Store listing in a new tab; until a listing exists (`CHROME_WEB_STORE_URL` in `apps/web/src/app/(library)/extension-link.ts` is null) pressing it raises a plain toast, "The Resonory extension isn't on the Chrome Web Store yet.", and writes nothing into the page.
- **Empty Library, had Items** (a User who deleted them all): the quieter version, still: "Nothing here.", one line ("Items you save with the Chrome extension will show up here.") and a ghost "Get the extension" button. No Resurfacing line. The two are told apart per browser: the Library remembers, in `localStorage` under the User's id, that it has shown an Item (`had-items.ts`); another browser or device, or cleared storage, shows the first run again.
- **Nothing matches** (built): a Library that has Items but a search or filter shows none of them: "Nothing here.", then `No Items match “<query>” in <filter>.` (the "in <filter>" only when a Tag or Untagged is selected) or, with no search, "No Items match this yet.", and a quiet "Clear search" (while searching) or "Show all" button 12px below. The search field and rail stay, so the User can change either; the heading row is replaced by this column.
- **Searching** (built): no word matches, and search by meaning hasn't answered yet: one quiet line, "Searching…", in `body` Secondary where "Nothing here." would start, with no spinner or motion and no button. The count is left empty meanwhile, so "0 Items" is neither shown nor announced just before Items appear. "Nothing here." follows only once both searches have found nothing. Focus on this line, as after the only card shown is deleted, moves to the results' heading when Items arrive, unless the User has moved it.
- **No Tag match:** "Nothing tagged that yet." and its sentence, with no button.

No illustration, no icon in a circle. The Library's list replaces the empty state as soon as an Item exists: the empty Library looks again when the window regains focus and every 10 seconds.

### Delete-confirm dialog

- **Style** (`dialog`): Card, 14px radius, 400px wide (at most the screen width less 32px), 24px padding, the Dialog shadow over the Scrim. The title in `heading` Primary ("Delete this Item?"), the consequence 8px below in `body` Body ("This Item, its Thumbnail and its Tags go for good. This can't be undone."), and the actions 24px below, right-aligned 8px apart: a ghost "Cancel" and a danger "Delete Item". Below 640px the actions stretch to full width, Delete on top.
- **Behaviour:** it is a modal `alertdialog`: focus moves to Cancel when it opens and is trapped inside; Escape and a click on the Scrim cancel; focus returns to whatever opened it. It fades in and scales from 0.98 over 300ms on the spring, with the Scrim fading over the same 300ms. While the action runs, the confirm is busy ("Deleting…", "Revoking…") and Cancel, Escape and the Scrim do nothing.
- **Built** (`apps/web/src/components/delete-confirm-dialog.tsx`), with the title, the consequence and the confirm and busy labels as props. It is used to revoke the API key ([Web app: Settings](#web-app-settings)) and to delete an Item ([Item card](#item-card-signature)); its copy is set out under Item card.

### Toast

- **Style** (`toast`): Raised, 12px radius, 10px by 14px padding, the Palette shadow, `body-sm` Body, up to 400px wide. An optional leading 16px icon: a Green check for a confirmation, a Red warning for a failure, whose message is then set in Red too. An optional ghost action sits at the right.
- **Placement:** bottom right, 24px from the bottom and right edges (on phones, 16px from the bottom, full width less 32px). Toasts stack 8px apart, newest at the bottom.
- **Behaviour:** it rises 8px and fades in over 300ms, stays 4 seconds (a failure stays until dismissed), and fades out over 300ms. It is announced through a `status` live region (`alert` for a failure). Toasts are quiet: one line, no title, never off-white or glowing. A toast lies over a dialog and stays in reach of the keyboard there: Tab goes from the dialog's last control to the toast, its close button and its action, and back to the dialog's first control. Escape in a toast steps back to the dialog and closes neither, and when the toast that has focus goes, the dialog takes it.

### Extension popup

The popup (`extension-popup`): 360px wide, the canvas, 16px padding, `body-sm` Body, the logo lockup at the top. Below it, every state shows the page being saved as a Card row (12px radius, 12px padding): the page's title in `card-title` Primary (two lines at most) over its domain in `meta` Tertiary. Under the row, 12px below, sits the state's line and any actions.

- **Saving:** the row's title and domain are known at once; the state line is a 16px spinner and "Saving…" in Secondary. The spinner turns at a steady 900ms per turn (`linear`, one of the motion exceptions) and is replaced by "Saving…" alone under reduced motion.
- **Saved:** a 20px Green check and "Saved to your Library" in Green, with a ghost "Open Library" button. The row gains no glow: a new save is a confirmation, not a return.
- **Already saved:** "Already in your Library" in Primary with "saved 3 months ago" in `meta` Tertiary, and the row carries the lit treatment: the Lit glow and the 6px off-white dot rising into its corner over 900ms. This is an Item coming back, the one place a glow appears in the popup. A ghost "Open in Library" button follows.
- **Error:** a 20px warning icon and the reason in Red ("Couldn't save this page. Check your connection."), with a secondary "Try again" button.
- **Signed out:** no page row. A sentence in Secondary saying what to do ("Paste your API key to start saving pages."), then a text input labelled "API key" and a primary "Save key" button 12px below it. The input's error and the key's "Saved." confirmation follow the input and success rules above.
- **Toolbar badge:** a save also shows on the toolbar icon: "✓" on Green for 3 seconds after a save, or "!" on Red until the next click, the badge's text set in the canvas colour on both.
- The options page uses the same signed-out content, centred in a 480px column on a full tab.

### Emails

The Welcome email, the early-access email and the Rediscover digest are dark like the product, built from what mail apps render: tables, inline styles and solid hex colours (no alpha, no CSS variables, no shadows). Every translucent token is written as its solid value over the canvas.

- **Dark ground** (`email-container`): the canvas (#131211) set twice, as `bgcolor` on the `body` and on the full-width wrapping table, and as an inline `background`, so clients that strip one keep the other. The head declares `<meta name="color-scheme" content="dark">`, `<meta name="supported-color-schemes" content="dark">` and `:root { color-scheme: dark; }`, so clients that respect it don't invert the message. The 600px column sits directly on the canvas with no card behind the copy.
- **Type:** everything in Resonory Primary with Helvetica and Arial as the fallbacks (`'Resonory Primary', Helvetica, Arial, sans-serif`); recorded values too. Most clients won't load the web fonts, so the fallbacks are the design, not an accident: sizes and weights are chosen to read well in Helvetica and Arial.
- **Heading:** 28px, weight 600 in the fallbacks (525 where Resonory Primary loads), line-height 1.2, in Primary (#FCFCFC), centred.
- **Body:** 15px, line-height 24px, Body as its solid value (#B7B7B6), centred, at most 480px wide inside the column. Links are Primary with an underline.
- **Button (bulletproof):** a single-cell table whose cell carries `bgcolor="#FCFCFC"`, a 10px radius and the link inside it, with 12px by 24px padding on the link itself, 15px Arial 600 in On White (#201F1D), no underline, so the whole area is clickable and still shows as an off-white button where radii are ignored. One per email, and only when the email asks the User to do something (the early-access email's "Open Resonory").
- **Signature:** the founder's name in Primary at 24px, weight 700, 32px below the body, and the role ("Founder, Resonory") 4px below in 13px Arial, Tertiary (#858585).
- **Rediscover digest Items:** each Item a row on Card (#1D1C1B, 12px radius, 16px padding, 12px apart): its title as a Primary link in 15px Arial 600, its source and saved date in 12px Arial, Tertiary. A 120px-wide Thumbnail sits at the left of the row where the Item has one.
- **Fine print** (why the User gets the email, how to stop it): 12px Arial in Tertiary, on the canvas below the column's content.
- The logo is the v2 horizontal lockup as a PNG (`apps/waitlist/public/brand/email-logo.png`, exported at 3x), shown 152px wide and 19px tall to keep the lockup's ratio, with `alt="Resonory"`: the email's one image apart from digest Thumbnails.

### Logo

The mark is "a note and its echo": two identical pills, the second offset down and to the right, with their overlap cut out so the background shows through. It is a saved thing and the moment it comes back, drawn as one shape. The kit lives in `assets/Resonory-Logo-v2/` (its `README.txt` is the source of truth for construction).

- **Colours:** one solid colour only, from the palette. Off-white (#FCFCFC) on dark grounds, Ground (#131211) on light ones. No tints, greys, outlines, gradients, glows or effects; the Lit glow never touches the logo.
- **Variants** (in the symbol, horizontal and stacked folders): `light_transparent` (#FCFCFC mark, for dark surfaces, the default in the product), `dark_transparent` (#131211 mark, for light backgrounds outside the product), and `light_on-dark` and `dark_on-light`, which carry their own ground and clear space for places that need a filled tile.
- **Lockups:** the symbol alone (`01-Symbol`), the symbol beside the wordmark (`02-Horizontal-Lockup`, the default lockup in the nav pill, the popup and emails; the web app's top bar and sign-in screen show the symbol alone), and the symbol above the wordmark (`03-Stacked-Lockup`, for square spaces). The wordmark is Resonory Primary at weight 600, -2% tracking, converted to outlines, so the files need no font.
- **Construction:** the pills are 151 by 67 with fully rounded ends; the second is offset 48 right and 43 down, giving a 199 by 110 mark. With x as the mark's height, clear space is half of x on every side, and the gap between the mark and the wordmark is half of x.
- **Minimum size:** the mark 16px wide, the horizontal lockup 88px wide. Below 88px use the symbol alone.
- **Cut-out:** the overlap is always a true cut-out (an even-odd fill), never a filled shape in the background colour, so the logo sits correctly on any surface or card.
- **App icon and favicon** (`04-App-Icon`, `05-Favicon`): the off-white mark on a Ground tile. The square 1024px master is for app stores; the rounded versions and the favicon set (ICO with 16, 32 and 48px, SVG, PNG 16 to 128px for the Chrome extension, a 180px Apple touch icon and 192 and 512px Android icons) are for the web and the extension.
- **In the product:** the symbol may be drawn as inline SVG in `currentColor` (the Cue's tile, the browser demo's extension button) so it takes Primary; anywhere else, use the kit's files.

### Icons

- **Library:** Phosphor (`@phosphor-icons/react`), regular weight only, in the product. No filled, bold or duotone weights, so icons share one stroke. The web app installs it (`@phosphor-icons/react`, used for the Library's search magnifier and clear button and the Tag field's magnifier); the waitlist installs none. The waitlist's illustrations take the few interface icons they need (search, lock, arrows, the check) from `lucide-react`, the waitlist's only icon package.
- **Sizes:** 16px beside `body-sm`, `label` and `meta` text (form messages, chips, toasts); 20px in buttons, icon buttons, the top bar and the popup's state lines. Nothing in between.
- **Colour:** `currentColor`, taking the colour of the text it sits with: Secondary in icon buttons, Primary on hover, On White on a primary button, Green or Red in a status line. An icon never glows: it is never the resurfacing signal.
- **Labelling:** a decorative icon beside text is `aria-hidden`; an icon alone in a button carries the button's `aria-label`.
- **Exceptions:** the Resonory symbol and the waitlist illustrations' icons are drawn as inline SVG, because they depict the product rather than act in it.

## Do's and Don'ts

### Do:

- **Do** keep the off-white accent (#FCFCFC) to two jobs: the view's one primary fill (hover and press #DEDEDE, label #201F1D), and an Item coming back (the lit card's 1px edge and `0 0 28px rgb(252 252 252 / 0.22)` glow, its thread, its rising dot).
- **Do** focus every interactive element with a 2px solid #FCFCFC outline at a 2px offset.
- **Do** give every input, checkbox and field a 1px Control Edge (#F0F0F0 at 36%), and every error a #F85149 edge and message.
- **Do** separate surfaces by tone first: #131211, #181716, #1D1C1B, #201F1D.
- **Do** draw edges and hovers as translucent white over the surface (hairline white at 6%, Hover Layer white at 12%), and set running text in Body (#F0F0F0 at 74%).
- **Do** set meta on cards in Tertiary (#858585, `meta` 12/16, Resonory Primary), and switch it to Secondary (#9E9E9E) on surface-strong.
- **Do** set every timestamp, source domain, URL, count and keycap in Resonory Primary (`meta` 12/16 on cards, `body-sm` elsewhere).
- **Do** set headlines in Resonory Primary at 525 with tightened tracking, and card titles and button labels at 550.
- **Do** nest rounded elements concentrically: a 14px panel with a 6px inset holds a 10px button.
- **Do** use `cubic-bezier(0.32, 0.72, 0, 1)` at 150, 300, 600 or 900ms for every transition; only the wall's drift (44s, `ease-in-out`), the thread's spark (1.4s, `linear`) and the spinner's turn (900ms, `linear`) differ.
- **Do** press buttons to `scale(0.97)` and give every animation a still final state under `prefers-reduced-motion: reduce`.
- **Do** lay the Library out as a masonry of columns at least 280px wide with a 16px gap, beside the Tag rail from 1024px, on the 640, 1024 and 1440px breakpoints.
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
- **Don't** set anything in a monospace, or slant a headline's words.
- **Don't** place an uppercase `label` (12/16, 0.04em) above a headline as an eyebrow; it is for tags, Item type badges, form labels and table headers.
- **Don't** add coloured shadows, glows other than the lit glow, or a blurred scrim; the scrim is flat `rgb(0 0 0 / 0.6)`.
- **Don't** overlay text and badges on a Library Thumbnail.
- **Don't** animate layout properties, or use any easing but the spring outside the three exceptions.
- **Don't** use Caveat or any other script face; it is retired.
- **Don't** show a waitlist count, avatar row or other social proof: the waitlist shows no signup count at any size.
- **Don't** recolour, tint, outline, glow or redraw the logo, or fill its cut-out: it is one solid colour, #FCFCFC on dark or #131211 on light, from `assets/Resonory-Logo-v2/`.

### Known gaps

DESIGN.md is ahead of the code. These are known follow-ups, not mistakes to copy:

- **The palette and fonts moved** (December 2026) from the warm Rust and beige system with Spectral, Work Sans and JetBrains Mono to the neutral, off-white system and Resonory Primary above. The waitlist app (page, share image and Welcome email) has moved; the web app, the UI package and the extension still carry older values, and each moves in its own pass.
- **The font files** are in the repo, in `packages/ui/fonts/`: `Resonory-primary.woff2` (Resonory Primary, licensed by the founder, variable 200 to 800) and `caveat.ttf`. The waitlist loads Resonory Primary through `next/font/local` in `apps/waitlist/src/app/layout.tsx` and sets nothing else; the web app loads Resonory Primary the same way in `apps/web/src/app/layout.tsx` (the `--font-resonory-primary` variable the shared theme reads). Its share image needs a static TTF (`ImageResponse` reads neither WOFF2 nor variable fonts), so `apps/waitlist/src/brand/fonts/resonory-primary-display-525.ttf` is an instance of Resonory Primary at the headline setting (opsz 48, weight 525), cut from the WOFF2 with fontTools; its name table still carries the source file's naming, so the licence for shipping that cut should be confirmed. Every other surface needs an `@font-face` for them (family names `Resonory Primary` and `Caveat`, matching the stacks above) when it moves, and `caveat.ttf` should be converted to WOFF2 first. Until then every surface falls back to the system fonts in the stacks.
- **The waitlist** (`apps/waitlist`) is built to the layout, feature cards and rules above. Its tokens are not declared in the app: it imports the shared theme (`packages/ui/src/theme.css`, with the dark canvas and reduced-motion rule in `packages/ui/src/base.css`) from `apps/waitlist/src/app/globals.css`, which keeps only the hero's `hero-rise` keyframe and its scroll rules. The theme declares the tokens above by their frontmatter names, mirrored in `apps/waitlist/src/brand/colors.ts` and held to this file by `colors.test.ts` and, for the theme itself, `packages/ui/src/theme.test.ts`. beUI's Card (`apps/waitlist/components.json`, `src/components/motion/card.tsx`) frames the feature cards, with its shadcn token names mapped onto these tokens in `globals.css`. At 390px the Private card's tile titles wrap past their tiles, as on the canvas. Two of its photos (the Lofoten fjord and the Faroe road, from Wikimedia Commons under CC BY-SA 3.0 and CC BY 2.0) ask for a visible credit, which the page no longer shows; replacing them with photos that need none, or crediting them elsewhere, is still open.
- **The logo** has been redesigned (`assets/Resonory-Logo-v2/`). The waitlist uses it everywhere: the symbol in the header and the feature cards (inline SVG, `apps/waitlist/src/brand/logo-mark.tsx`), the favicon and Apple touch icon (the kit's `05-Favicon` files, as `apps/waitlist/src/app/favicon.ico`, `icon.svg` and `apple-icon.png`), the share image (the horizontal lockup, read from the kit at build time) and the Welcome email's `email-logo.png`. The kit's horizontal and stacked SVGs set their viewBox at the wordmark's baseline, so the "y" descender (down to 138.11 in the horizontal file's 110-unit frame) is clipped wherever they render as an image; the share image widens the frame, and the files should be re-exported with it. The old files stay in place until each other surface moves: the old kit in `assets/Resonory-Logo/` and the extension's `resonory-logo.png` and `resonory-logo-extended.png` and its toolbar icons.
- **The UI package** (`packages/ui`) now holds the shared theme (`theme.css`, the Tailwind v4 `@theme` tokens) and base styles (`base.css`: dark canvas, selection, reduced motion), imported by the waitlist and the web app. Its `Button` (variants `primary`, `secondary`, `quiet`, the spec's ghost, and `danger`; `type` defaults to `button`) and `Card` are built to the specs above with Tailwind classes over the shared tokens (`packages/ui/src/button.tsx`, `card.tsx`). The web app (`apps/web`) has Tailwind, the dark canvas and both fonts, and the signed-in pages sit in a shell with the app top bar (the logo mark on the left and the profile button on the right, with an optional second row under them that a page fills through a portal into an element the shell provides by context (`header-row.tsx`); the header is 56px without the row and 108px with a 40px field in it; one hairline under the whole header once scrolled), behind a loading state while the Session is checked; the shell's content area is as wide as the app (1440px) with no padding, and each page sets its own (the empty Library keeps its 400px column with its own side padding). With no avatar, or one that won't load, the User's initial sits on a round chip. The sign-in screen (`/sign-in`, `apps/web/src/app/sign-in/`) is built to "Web app: sign-in" above; its picture uses the vendored Stageshow kit (`apps/web/src/components/stageshow/`), which draws icons with `lucide-react` rather than Phosphor. A shared component's Tailwind classes are found by the importing app only if that app lists the package as a `@source`; `apps/web/src/app/globals.css` has that `@source`; the shared `theme.css` must not carry one, as it would add a stray utility to the waitlist.
- **The Settings API key page** (`apps/web/src/app/(library)/settings/api-key/`) is built to "Web app: Settings" above, with these differences from the specs: its one text input (the read-only key) has a Raised fill rather than Card, an `aria-label` rather than a label above it, and none of the hover, error or disabled states; its Copy button is a 40px square with no tooltip, not the 36px icon button; the Settings area has no navigation of its own, only the profile menu's "Settings" row. The text input, danger button, delete-confirm dialog and Copy button are otherwise built (the dialog and danger button in `packages/ui/src/button.tsx` and `apps/web/src/components/delete-confirm-dialog.tsx`), so they are no longer spec only. One API key per User is enforced by the API ([Auth ADR 0002](docs/contexts/auth/adr/0002-one-api-key-per-user-with-a-year-of-life-and-create-only-scope.md)), which the page follows.
- **The extension** (`apps/extension/lib/apiKeyForm.css`, `apps/extension/lib/badge.ts`) still uses old colours, a 280px popup and green (#16A34A) and red (#DC2626) badges with white text. Today the popup only shows the signed-out API key form, and a save's only feedback is the toolbar badge; the saving, saved, already saved and error popup states above are the target, and "already saved" also needs the API to recognise a repeat save.
