# Design System: LetterLens Word Finder App
**Project ID:** `500490940512276965`

## 1. Visual Theme & Atmosphere

LetterLens is a free, phone-first word helper web app built for US users on mobile devices. It is designed to feel like an installed native app—fast, tactile, crisp, and focused—rather than a cluttered website. The visual philosophy balances playful physicality (chunky 3D letter tiles with a solid `7px` underside) with editorial clarity (generous breathing room, crisp `1px` structural outlines, and high-contrast Midnight Ink typography over pure White and Lavender Mist surfaces).

Instead of heavy diffused drop shadows, elevation and depth come from clean tonal layering and solid physical bottom edges on interactive tiles and primary pills.

## 2. Color Palette & Roles

### Light Theme (Default)
- **Pure Canvas White (`#FFFFFF`)** — Primary page background (`surface`) and raised letter-tile faces.
- **Lavender Mist (`#F1F0FF`)** — Soft tinted card and chip surfaces (`surface-container-low`), sticky length pills, and result list word pills.
- **Midnight Ink (`#17153B`)** — Primary headline, tile letter, and high-contrast body text (`on-surface`), plus text on amber helper tiles.
- **Slate (`#5D6178`)** — Secondary text, captions, helper subtext, and inactive navigation icons (`on-surface-variant`).
- **Lens Ultramarine (`#3346E8`)** — Primary actions, active focus rings, selected/active tiles, links, and active navigation states (`primary`).
- **Pure White on Primary (`#FFFFFF`)** — Text and icons placed on Lens Ultramarine surfaces (`on-primary`).
- **Deep Ultramarine Edge (`#1E2AA6`)** — Solid `4px`–`7px` bottom edge beneath active Lens Ultramarine buttons and tiles (`primary-edge`).
- **Lavender Hairline (`#E4E2F5`)** — Subtle `1px` structural borders on cards, dividers, navigation bars, and filled tiles (`outline`).
- **Tile Edge (`#D9D6F5`)** — Solid `7px` 3D underside on filled letter tiles (`tile-edge`).
- **Tile Edge Strong (`#8F89CF`)** — Higher-contrast `1px` outline and `7px` underside for empty input slots, text fields, empty helper guess tiles, and the `?` wildcard key so boundaries achieve at least 3:1 contrast against white (`--ll-tile-edge-strong`).
- **Tangerine (`#FF7A2F`)** — Strictly reserved for tiny visual highlights such as the magnifying lens ring in the brand mark and the decorative glint on the hero lens; never used for text.

### Dark Theme (`[data-theme="dark"]` / system dark preference)
- **Deep Indigo Night (`#0F0E26`)** — Primary dark canvas background (`surface`) and text on dark primary buttons (`on-primary`).
- **Twilight Indigo (`#1B1A3D`)** — Elevated card, chip, and dark input surfaces (`surface-container-low`).
- **Moonlight Lavender (`#EEEDFF`)** — Primary dark-mode headlines, tile letters, and body text (`on-surface`).
- **Soft Periwinkle Slate (`#B4B2D8`)** — Dark-mode secondary copy, hints, and inactive tab labels (`on-surface-variant`).
- **Periwinkle Ultramarine (`#8C99FF`)** — Dark-mode primary buttons, active tabs, links, and focus rings (`primary`).
- **Indigo Primary Edge (`#5966CC`)** — Solid underside on dark-mode primary buttons and active tiles (`primary-edge`).
- **Indigo Outline (`#2E2C5E`)** — `1px` borders on dark cards, nav bars, and word pills (`outline`).
- **Deep Tile Edge (`#2D2B5C`)** — `7px` 3D tile underside in dark mode (`tile-edge`).
- **Warm Tangerine (`#FF9A57`)** — Dark-mode small lens glint and mark highlight (`tangerine-dark`); never used for text.

### 5-Letter Helper Semantic States (Helper Tool Only)
- **Emerald Right Spot (`#1F7A48`)** with **White text (`#FFFFFF`)** — Letter is in the exact spot (`helper-right` / `on-helper-right`).
- **Warm Amber Wrong Spot (`#E2A72E`)** with **Midnight Ink text (`#17153B`)** — Letter is in the word in a different spot (`helper-wrong` / `on-helper-wrong`).
- **Cool Slate Miss (`#5D6178`)** with **White text (`#FFFFFF`)** — Letter is not in the word (`helper-miss` / `on-helper-miss`).

## 3. Typography Rules

LetterLens pairs geometric character in display and tile typography with calm, legible reading copy. Fonts are self-hosted (Latin subset) via `@fontsource-variable/unbounded` and `@fontsource-variable/lexend`.

- **Display & Tile Face — `Unbounded` (weights `600`–`700`, `600` default across scale):**
  - `display-lg`: `36px` / `42px` line height, `-0.5px` tracking (desktop hero H1)
  - `display-lg-mobile`: `28px` / `34px` line height, `-0.4px` tracking (phone hero H1)
  - `headline-lg`: `26px` / `32px` line height, `-0.3px` tracking (tool & pattern page H1)
  - `headline-md`: `20px` / `26px` line height, `-0.2px` tracking (wordmark and medium headings)
  - `headline-sm`: `16px` / `22px` line height, `0px` tracking (section & card titles)
  - `tile-lg`: `22px` / `24px` line height, `0.5px` tracking (large rack and 5-letter helper tiles)
  - `tile-md`: `18px` / `20px` line height, `0.5px` tracking (medium rack tiles)
  - `tile-sm`: `13px` / `16px` line height, `0.5px` tracking (result list tiles and pattern word chips)
- **Body & Control Face — `Lexend` (weights `400`–`600`, `400` body / `500` labels):**
  - `body-lg`: `17px` / `25px` line height, `0px` tracking (primary reading copy)
  - `body-md`: `15px` / `22px` line height, `0px` tracking (descriptions and FAQ answers)
  - `body-sm`: `13px` / `18px` line height, `0px` tracking (helper captions and footers)
  - `label-lg`: `16px` / `20px` line height, `0px` tracking (primary buttons, nav items)
  - `label-md`: `14px` / `18px` line height, `0px` tracking (chips, filters, tab controls)
  - `label-sm`: `12px` / `16px` line height, `0.2px` tracking (bottom tab labels, small counts)

## 4. Component Stylings

* **Buttons:**
  * *Primary Action Pill:* Full pill-shaped (`9999px` radius), minimum `56px` tall, `24px` horizontal padding, Lens Ultramarine (`#3346E8`) fill with white `label-lg` text and a solid `4px` bottom edge in Deep Ultramarine (`#1E2AA6`). Presses downward `2px` (`translate-y-0.5`) in `80ms` `ease-out`.
  * *Icon Button:* Circular (`9999px` radius), minimum `48px × 48px` tap target, `1px` outline (`#E4E2F5` light / `#2E2C5E` dark), crisp hover surface tint (`#F1F0FF` light / `#1B1A3D` dark).
* **Letter Tiles & Inputs:**
  * *3D Letter Tile:* Tactile rounded square (`14px` radius), crisp face (`#FFFFFF` light / `#1B1A3D` dark), `1px` border, and solid `7px` bottom edge (`#D9D6F5` for filled tiles, `#8F89CF` strong edge for empty slots and the `?` wildcard tile, `#1E2AA6` when active/focused).
  * *Single Text Input Backing:* Accessible `<input>` (max 15 chars, max 2 `?` wildcards) driving an `aria-hidden` visual tile-slot layer with an active caret tile after the last character.
  * *Standard Text Inputs:* `48px` minimum height, `14px` tile radius, Lavender Mist background (`#F1F0FF`), `1px` Tile Edge Strong border (`#8F89CF`) shifting to Lens Ultramarine (`#3346E8`) with a `2px` focus ring.
* **Cards & Containers:**
  * *Elevated / Action / Interactive Cards:* Generously rounded corners (`20px` radius), tonal Lavender Mist (`#F1F0FF`) or crisp White (`#FFFFFF`) background with a `1px` hairline border (`#E4E2F5`) and no drop shadows. Minimum `64px` height for interactive link rows.
* **Chips & Pills:**
  * *Filter & Sort Chips:* Full pill-shaped (`9999px` radius), minimum `48px` touch height, compact `16px` horizontal padding (`10px` radius `'DEFAULT'` or `8px` `'sm'` for dense pattern word pills and keyboard keys).
* **Motion & Micro-interaction:**
  * `tile-press`: `80ms ease-out` tactile depression into the tile's bottom edge.
  * `surface-enter`: `200ms cubic-bezier(0.2, 0, 0, 1)` for drawers, toasts, and panels.
  * `surface-exit`: `150ms cubic-bezier(0.3, 0, 1, 1)` for dismissals.
  * Always honor `prefers-reduced-motion: reduce` by showing states immediately without animation.

## 5. Layout Principles

* **Mobile-First Frame (`390 × 844`):** Single-column fluid layout with `16px` horizontal page padding (`page-margin`), `16px`–`24px` vertical section rhythm, and `48px` minimum touch targets across every button, link, chip, and tile slot.
* **Thumb-Zone Ergonomics:** On phone screens, primary controls—the letter rack, `Find words` pill CTA, shortcut chips, and 5-letter keyboard—sit within natural lower-half thumb reach, anchored by a fixed 4-tab bottom bar (`Unscramble`, `5-Letter`, `Finder`, `More`) with `padding-bottom: env(safe-area-inset-bottom)` and `viewport-fit=cover`.
* **Desktop Shell (`1280px+`):** Transitions cleanly to a persistent `256px` (`w-64`) left sidebar navigation (`Unscramble`, `5-Letter`, `Finder`, `More`) plus a centered content workspace (`max-w-5xl`, 12-column responsive grid) with multi-column tool/result layouts and dedicated sidebar columns for filters, A–Z grids, and `300×250` reserved ad containers.
* **Voice & Brand Neutrality:** Direct, plain US English in sentence case for UI copy and uppercase for word tiles. Never mention third-party game trademarks (`Wordle`, `Scrabble`, `Spelling Bee`, `Words With Friends`).
