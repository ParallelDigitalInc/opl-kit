# OPL · Design rules for prototypes

The living rulebook for every OPL prototype built in this kit. Read it before you build anything. LEARNING.md explains how this file changes.

Status: draft 0.1, 8 Dec 2026. The ten foundation rulings (section 3) are accepted as defaults. Shreya's exceptions are still to come.

---

## 1. Which source wins

When two sources disagree, the higher one wins. Flag the conflict in LEARNING.md; don't settle it silently.

1. **Shreya's rulings**: this file and the decision log in LEARNING.md.
2. **Revised DS, Figma `ikHa4xRWz4IL9P6JEt9Srh`**: tokens, type, components and elevation. Flutter-style names. Approved 1 Dec 2026.
   **The finalized VD is the visual reference**: Figma `U4qbHETO3ayJTZyUeuVmnq`, page "Refreshed VD // 27 Nov", frame `25` (`2448:85526`, mobile Finance Hub). When a screen and the VD differ on finish (depth, glass, sky, type colour), the VD wins.
3. **OPL MSME Hub skill (team plugin), product truth only**: personas, copy rules, compliance (RBI, DPDP), platform depth, state copy, review checklist. Its visual sections (2 to 5: indigo, Geist/Figtree, Phosphor, slate, 24px cards, card shadows) date from 20 Oct and are **superseded** by the Revised DS.
4. **impeccable, for process**: Operate mode (precision and restraint over expression), plus `critique`, `audit`, `harden`, `polish`, and the detector.
5. **minimalist-ui, as a taste check only where it agrees with 1 and 2**: flat surfaces, hairline borders, no heavy shadows, pale status fills, no slop words, realistic content.
6. **design-taste-frontend, its "one system" checks only**: one button pair, one card style, one radius scale, one link look, at most two boxes deep, no fade-in on scroll, tap sizes, contrast, verb-and-object buttons. The rest of that skill is for marketing sites, and OPL screens are app UI.

### Where the lower skills are overruled
| Skill says | OPL does | Why |
|---|---|---|
| Serif display headings (minimalist-ui) | Stack Sans Text Light for display and headline | Revised DS type decision |
| Phosphor icons (minimalist-ui, team skill) | Solar, Style=Linear, one stroke, one colour | Shreya's ruling, 4 Dec |
| No gradients (minimalist-ui) | The sky gradient and clouds stay, on the hero, the profile card and the go-live rail | "The sky accent was elevating the experience" (4 Dec); the finalized VD |
| No glassmorphism, shadows under 5% (minimalist-ui) | Glass on the AI Mitra button and the floating nav; depth on the primary button; elevation scale on cards and controls | The finalized VD (8 Dec correction) |
| Card radius at most 12 (minimalist-ui) | Cards use 20 | Part of the visual identity |
| #111 CTA, 4–6px radius (minimalist-ui) | `colorScheme/secondary` (navy) with `gradients/primaryButton` | Revised DS |
| Scroll-entry fade-ins on every block (minimalist-ui) | None. Motion only for state changes and reveals | Operate mode; taste skill ban |
| Indigo primary, slate content greys (team skill) | Blue `#2F7FE0` primary, neutral greys only | Revised DS, 1 Dec |

---

## 2. Standing taste rules (from Shreya's feedback)
- **Type roles on detail pages (Shreya, 11 Dec: "font size looks massive… we should define it properly").**
  - Page section title: `titleLarge` 16 Light (Stack Sans). Was 18; Shreya, 12 Dec: "still quite huge… yes, everywhere".
  - Card title: `titleLarge` 16 Light.
  - Page header title: `headlineSmall` 18 Light (was 20; Shreya, 12 Dec: "18 everywhere"). Lender and scheme headers (logo or long name) and the compact document header stay `titleLarge` 16 Light.
  - Collapsible row title (accordion header): `bodyMedium` 14 Medium in a 48px row, never `titleMedium` 16.
  - Row text: `bodyMedium` 14 Regular.
  - Labels: `bodySmall` 12 Medium, onSurfaceVariant.
  - Figures: `headlineMedium` 20 Light (hero figure `displayMedium` 30 Light).
- **Every card is an outlineVariant hairline plus `elevation/level1` (Shreya, 11 Dec).** That covers status, accordion, loan offer, Track, scheme and loan-match cards. Hover lifts to level2. Quick-action tiles keep `shadow/tile`.
- **No hairline grids inside figure cards.** Spacing separates the figures. Dividers that run edge to edge read sharp.
- **A note with an icon is a soft tinted panel** (warning / success / primary container, radius 16, 12/16 padding). The icon sits plain at 20px on the first line, with no circle behind it.
- **Step circles have no rings.** Connector lines run from circle to circle with no gap.

- **Desktop dialogs (Shreya, 13 Dec: "set some consistency and standards we can follow elsewhere"; refs Contra, OpenAI, Emergent, Vercel).** Built by `dialog()` in desktop.js from the mobile sheet; styles in desktop.css `.dsk-modal*`.
  - **One content edge:** title, every body block, notes and the back action all start 24px in. Nothing is centred except a celebration dialog's moment or an illustration.
  - **Head:** the title (`headlineSmall` 18 Light) plus at most a one-line description (`bodyMedium`, onSurfaceVariant). The ✕ is a 40px icon button centred on the title's first line, with its glyph on the right content edge. No actions in the head: a button there moves to the footer.
  - **Body:** 20px below the title, 16px between blocks. A summary is a flat hairline panel (`--stroke-card`, no elevation), because the dialog is the only raised object. Helper notes sit on the content edge (`bodySmall`, onSurfaceVariant, optional 16px icon). An acknowledgement is a tinted panel (`surfaceContainerLow`, `radius-panel`, 12/16 padding) with the checkbox on its first line.
  - **Foot:** no divider, 24px from the bottom. The primary button sits at the right. A back action (ghost, left arrow) sits at the left with its arrow on the content edge. **No Cancel:** the ✕ closes (Shreya: "Do we need cancel if we have a close button?"). A Close button stays only when it is the dialog's only action.

- **Two weights only (Shreya, 9 Dec).** Stack Sans Text is always Light. Manrope is Regular or Medium. No SemiBold or Bold anywhere, buttons and badges included. Show emphasis with size, colour and position, not weight.
- **Hygiene and logic beat novelty.** Check the micro elements first, then the zoomed-out screen, then decide whether each element earns its place on this page.
- **Remove before adding.** Boxed or tinted hierarchy passes "look worse". One bounded white card per object: hairline, no nested fills.
- **Avatars are a photo/logo or initials on a brand accent.** Never plain white and never a shadow. Accents come only from the blue, navy and teal families, picked from the name so a business keeps the same colour everywhere. (Shreya, 8 Dec)
- **Cards get a subtle stroke as well as the shadow.** Every white card has a 1px `outlineVariant` hairline inside the shape (`--stroke-card`) on top of `shadow-card`. Inset panels and flat rows get no stroke. (Shreya, 8 Dec)
- **The sky always has clouds.** `.sky .sky--clouds`: the skyHero gradient with two static cloud layers in hard-light. Only on the hero, the profile card and the go-live rail. No drifting clouds, never the gradient alone. (Shreya, 8 Dec)
- **Sky on listings, not on task screens (Shreya, 9 Dec).** The top sky and the sky-band trust footer belong to browse and listing pages: Finance Hub home, Loans overview and Loan offers ("it can be there on loan offers"), along with the sheets that open over them. Task screens deeper in, like Compare loans, sit on plain `surface` with Ghost header icons and no footer ("we don't need these blue blue patches on screens which're deep inside").
- **Status colours are calm, not neon.** Success, warning, error and highlight alias the `palette/muted/*` steps in the Revised DS (updated in Figma, 8 Dec), not the Tailwind ramps. Strong roles stay 4.5:1 on white except warning (icons only), containers are near-white tints, text on fills is 7:1+. (Shreya, 8 Dec)
- **The primary button gradient is barely there.** Navy #1E2A3F → #141B28 with a 10% top highlight (`gradients/primaryButton`, `effects/innerHighlight`, both updated in the Revised DS); the depth comes from the shadow, not a visible sheen. (Shreya, 8 Dec)
- **Hygiene must not strip the signature.** The sky gradient and clouds with a white inner panel, light Stack Sans titles, 20px cards and depth on the navy primary button all survive every cleanup.
- **Depth comes from the elevation scale, never from ad-hoc shadows.** Raised white objects on the page get a soft ink-tinted shadow from `elevation/level1–4`. A shadow is "in the wrong place" when it's ad-hoc, heavier than its level, or on something flat (text, dividers, inset panels, table rows). The VD has shadows; it isn't flat.
- **No glows or halos in motion.** A reveal changes the object itself: faded mono → soft colour fill → shine, with feathered edges.
- **Controls are 36px in toolbars.** 40–48 reads as bulky.
- **Secondary and tonal buttons are neutral grey** (`surfaceContainer`), never navy-tinted.
- **Chips have two selected tones.** Blue (`primaryContainer`) is the default. Charcoal (`inverseSurface` with `onInverseSurface`) is for filter rows that need more weight. Use one tone per row. Unselected chips look the same in both. (Shreya, 8 Dec)
- **A secondary action that adds something is a button**, not bare blue text.
- **Hierarchy order:** where am I (page title) → navigation (tabs) → content. Section titles stay small; group by proximity.
- **AI is subtle:** no background, and a clear rule for when it appears.
- **One BMR representation everywhere.** BMR is the key trust marker. No "GST verified" in phase 1.
- **Badge is not BMR.** The RANK BADGES mark on a logo is the business's badge; BMR is the "BMR 2" pill, as in the profile snippet (Business card · Connect 1306:118793). Never label the badge as BMR.
- **Presence:** a green `appColors/success` dot (surface ring) on avatars marks an active profile, in message lists and the chat header.

---

## 3. Foundation rulings (audit of 8 Dec, defaults accepted)

| # | Area | Ruling |
|---|---|---|
| 1 | Type | Every text on `textTheme/<slot>/<weight>`. No scaled or fractional sizes. |
| 2 | Greys | Neutral only, always on a token. No slate, no teal-greys. |
| 3 | Legacy variables | No `base/*`, `sidebar/*` or `tailwind colors/*`. Use `colorScheme/*` and `appColors/*`. |
| 4 | Radius | Pill for pills; the DS radius steps for everything else. **Cards are 20 on every platform** (ruled 8 Dec), including the mobile VD cards drawn at 24. A child's radius is smaller than its parent's: inset panels in a card use 12. Never 5 or 10. |
| 5 | Elevation | Only the DS effect styles (table below). No raw shadows. The AI Mitra button stays glassy, as in the VD. _Corrected 8 Dec: the first version said "overlays only, flat orb", which was wrong._ |
| 6 | Icons | Solar Linear only, colour from a token. |
| 7 | Status pills | The DS Badge (success or warning), never hand-built. |
| 8 | Success green | `appColors/success` only. |
| 9 | Dark CTA | `colorScheme/secondary`. |
| 10 | Blues | `appColors/link`, `primary`, `primaryContainer`. The sky glow `#81B4FF` stays as part of the visual identity. |

Exceptions: none (Shreya, 8 Dec).

### Elevation (ruling 5 in detail)

All shadows are ink `#0C1416` with negative spread: a soft key shadow plus a 1–2px contact shadow.

| Style | Value | In the VD |
|---|---|---|
| `elevation/level1` | 0 1 2 @3% | filter chips (drawn as 0 1 3 @4%) |
| `elevation/level2` | 0 1 2 @3% + 0 6 16 −6 @5% | quick-action tiles (exact); cards (drawn as 0 6 20 −8); header icon buttons (drawn as 0 4 12 −4); logo rings (drawn as 0 2 8) |
| `elevation/level3` | 0 1 3 @4% + 0 8 24 −6 @8% | floating bottom nav (exact, plus glass) |
| `elevation/level4` | 0 2 4 @5% + 0 14 30 −10 @12% | trust seal (drawn blue-tinted `#1F3F75` @10%) |
| `effects/innerHighlight` | inner 0 1 white @18% | primary button top edge |

**Two signature treatments, kept on purpose:**
- **Primary button depth:** navy gradient pill, drop 0 8 18 −6 @22% plus `innerHighlight`.
- **AI Mitra button:** radial gradient, blue-tinted drop 0 7 16 −5 `#1F5FBF` @24%, a white inner highlight on top, an inner `#EAF1FC` glow at the bottom, glass 17. The floating nav is white @90% with glass 100 and level3.

**Ruled 8 Dec: keep the VD shadows as drawn.** Each element keeps its own tuned value; nothing snaps to the four levels. These are the canonical values per element:

| Element | Shadow |
|---|---|
| Card (loan, subsidy; r20, drawn at 24 in the VD) | 0 1 2 @3% + 0 6 20 −8 @5% |
| Quick-action tile (62, round) | 0 1 2 @3% + 0 6 16 −6 @5% (= level2) |
| Header icon button (44, round) | 0 1 2 @3% + 0 4 12 −4 @5% |
| Avatars and logo rings | **none** (ruled 8 Dec: no shadow; photo/logo or initials on a brand accent, never plain white) |
| Filter chip | 0 1 3 @4% |
| Floating nav | 0 1 3 @4% + 0 8 24 −6 @8% (= level3) + glass 100, white @90% |
| Trust seal | 0 2 4 `#1F3F75` @5% + 0 14 30 −10 `#1F3F75` @10% |
| Primary button | 0 8 18 −6 @22% + `effects/innerHighlight` |
| AI Mitra button | 0 7 16 −5 `#1F5FBF` @24% + inner 0 4 4 white + inner 0 −7 14 `#EAF1FC` + glass 17 |

Ink is `#0C1416` unless a colour is given. In the kit each row becomes a named token (`shadow-card`, `shadow-iconButton`, …) so developers get names instead of raw values. Adding matching effect styles to the Revised DS file is a separate step for Shreya to approve.

---

## 4. Product rules from the client (Dishika, 7–8 Dec)

- **Visibility options.** BMR: Public / Connections / On request. Everything else, badges included: Public / Connections / No one.
- **Mandatory profile fields:** Experience, Enterprise type, Sector, Constitution.
- **Certificates and licences** need an upload with privacy settings.
- **The business catalogue** needs privacy and visibility settings.
- **Heavy pages** are broken into expandable sections.

---

## 5. Every screen ships with

- **States:** default, loading or skeleton, empty, error, offline, disabled, long text, Hindi, and success where it applies. A state Claude invented carries a "Proposed" marker until Shreya approves it.
- **A 1440 desktop layout**, checked at 1280 with the nav open. Mobile at 360, working at 320, when the flow has a mobile version.
- **The team skill's review checklist (section 10)** run before sharing.
