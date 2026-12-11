# How Claude learns on OPL

A feedback loop that turns each review round into rules, so the same note never has to be given twice.

## The loop, every round

1. **Load.** Read DESIGN.md, the open items below, and Claude's memory. Re-read any Figma frame Shreya may have edited since the last round.
2. **Build.** Follow DESIGN.md, in impeccable's Operate mode. Run `harden` for states.
3. **Self-check before showing anything.**
   - kit lint: tokens only, the radius scale (cards 20), Solar icons, shadows only from the named per-element tokens
   - `impeccable detect`
   - the team skill's checklist (section 10)
   - screenshots at the sizes the screen ships at
   - fix everything that check finds, then look once more
4. **Capture.** Log every piece of feedback in the signal log: what, where, Claude's read of the reason, and its class.
5. **Diff.** When Shreya edits a frame Claude made, compare the two and log each change as a signal. Edits teach more than comments.
6. **Promote.**
   - A signal seen twice, or one Shreya states as a rule → DESIGN.md
   - A taste preference → Claude's memory
   - A client product decision → DESIGN.md, section 4
   - Anything else stays in the log as a one-off
7. **Weekly.** Re-run the Figma consistency audit and compare it with the last baseline. Sort new client comments. Tidy up memory. Propose updates to the team skill.

## Signal classes

- **rule**: applies everywhere ("no shadows on controls")
- **taste**: direction that needs judgement ("finesse", "breathe some life")
- **client**: a product or content constraint from the client
- **one-off**: specific to one screen

## Audit baseline, 8 Dec 2026 (Figma `IdGuAqOhQwFqqAOKz3mUI5`, page `211:14671`)

| Metric | FTUE | Discovery Hub |
|---|---|---|
| Text on a `textTheme` style | 19% (411/2,166) | 83% (568/686) |
| Font size/weight combinations | 42 | 23 |
| Distinct radii | 14+ | 9 |
| Icon families | 4 | 2 |

## Open conflicts

- The team skill's visual sections (20 Oct) contradict the Revised DS. Anyone using that skill gets indigo, Geist/Figtree and Phosphor. The team skill needs a v2 of sections 2 to 5, approved by Shreya and published by the skill's owner.
- Discovery Hub is desktop only. The mobile pattern is still to be decided.

- **Link colour fails AA at body size (8 Dec).** `appColors/link` = blue600 is 4.0:1 on white. Options: point link at blue700 (#1F5FBF, 6.1:1, same as onPrimaryContainer) in the DS, or keep blue600 for 16px+ semibold only. The kit keeps the DS value until ruled.
- **Solar `sidebar-minimalistic` is not in the npm Solar set.** The kit aliases it to `panel-left`. Swap it for the Figma export if the difference shows.

## Lessons about how Claude learns

- **8 Dec · overgeneralised from one note.** One note about a primary-button shadow on 4 Dec ("shadows in wrong places") became a rule of "no shadows except overlays", and the AI Mitra orb lost its glass. The finalized VD shows a full elevation system and a glassy Mitra. **Fix: before promoting a signal to a rule, check it against the finalized VD and the DS. A note about one element is not a rule about a whole category.** This also means the FTUE audit's "137 small shadows" are mostly the elevation scale, applied unevenly. They're not a defect in themselves.

## Signal log

| Date | Source | Where | Signal | Read | Class | Promoted |
|---|---|---|---|---|---|---|
| 11 Dec | Shreya | all cards (loan detail, offers, Track, Home, Subsidies) | "for all these cards, use outlineVariant (lighter border) and level1 shadow (simple)" | one card recipe: outlineVariant hairline + level1. The status and accordion cards already had it; offer, Track, scheme and loan-match cards moved off level2 | rule | DESIGN.md §2 |
| 11 Dec | Shreya | loan application detail (all states) | "Those dividers are too sharp… this note… so misaligned… look at the whole page once for this and all states to fix the hierarchy and hygiene. This is disappointing"; "Branch Details, Sanction letter font size looks massive… We should define it properly" | I'd fixed single elements on request and never audited the page. Before reporting a screen done, walk every state and check micro elements against one system: type roles, note style, dividers, icon treatment. Roles are now in DESIGN.md §2 | rule | DESIGN.md §2 |
| 11 Dec | Shreya | loan status card timeline | "data is a bit crammed… especially the top part. Not a fan of a stroke around the progress thing. Would like the line and circle to not have that gap" | step circles have no rings (light fill and dark mark only); connector lines run edge to edge from circle to circle; status cards get 24px top padding and 24px between the title block and the content | rule | LEARNING.md |
| 11 Dec | Shreya | loan stepper (Track, detail timeline) | "these colors aren't working well… The warning tag color is still ok, but this is too dark-ish" | status nodes follow the tag scheme: light container fill, dark mark, faint ring. Never 30%+ mixes of the strong status colour, which read muddy. Progress lines are softened too (success at 55%) | rule | LEARNING.md |
| 8 Dec | Shreya | process | "Ten rulings: yes, with exceptions" | defaults accepted | rule | DESIGN.md §3 |
| 8 Dec | Dishika | 229:9185 | BMR visibility options differ from everything else | product rule | client | DESIGN.md §4 |
| 8 Dec | Dishika | 219:1676 | "page feels too heavy" | expandable sections | client | DESIGN.md §4 |
| 8 Dec | Shreya | ruling 5 | "Shadows is incorrect… AI Mitra was glassy and nowhere near flat" | the VD has an elevation scale plus glass signatures | rule | DESIGN.md §2, §3 |
| 8 Dec | Shreya | radius | Cards: one value everywhere, 20 (not the VD's 24) | the card radius is an identity token shared across platforms; the VD's finish wins on depth but not on this | rule | DESIGN.md §3 ruling 4 |
| 8 Dec | Shreya | elevation | Off-scale VD shadows: "Keep them as drawn" | per-element finish beats a tidy scale; don't normalise the VD for the sake of the system | rule | DESIGN.md §3 elevation table |
| 8 Dec | Shreya | chips | "Keep a black / charcoal variation for chips also" | charcoal selected tone on inverseSurface, next to blue; one tone per row | rule | DESIGN.md §2, `.chip--charcoal` |
| 8 Dec | Shreya | card | "These cards should also have a subtle stroke" | hairline outlineVariant inside the shape, on top of the VD shadow; shadow alone was too soft on the light page | rule | DESIGN.md §2, `--stroke-card` |
| 8 Dec | Shreya | avatar | "photo or accent colour in the BG, never plain white… shouldn't have a random shadow" | two looks: photo/logo or initials on a brand accent (stable per name); shadow-avatar removed. Overrides the "keep VD shadows as drawn" row for avatars | rule | DESIGN.md §2, §3 elevation |
| 8 Dec | Shreya | process | "Yes, build them" (Avatar, Sky in the DS) | new pages Avatar (Size × Fill, 28 variants, Initials text prop, photo as image fill) and Sky (Desktop 1440×400, Mobile 390×320, clouds hard-light, scale constraints), placed with the same maths as the kit CSS | rule | Figma pages Avatar, Sky |
| 8 Dec | Shreya | process | "Do 1 to 4 now" (sync kit → Revised DS) | gradient + innerHighlight softened, shadow/* effect styles, card-stroke spec, Chip Tone=Blue/Charcoal pushed to Figma. Found and fixed a DS bug on the way: selected-chip hover layer at 100% hid the label. Always screenshot every state of a set you touch | rule | Figma ikHa4xRWz4IL9P6JEt9Srh |
| 8 Dec | Shreya | library | "remove unnecessary copy added everywhere" (on the Colour intro) | rules boxes already carry the guidance; intros, part blurbs, how-to cards, eyebrows and per-swatch asides repeated it. Say a thing once, in the rules or a two-word label | rule | library.html |
| 8 Dec | Shreya | button | "This gradient can be slightly subtle, looks tacky" | a visible top-to-bottom sheen on the navy button reads cheap; keep the step small and let the shadow carry depth | rule | DESIGN.md §2, kit override |
| 8 Dec | Shreya | sky | "Clouds are missing in BG patterns" | the clouds are part of the sky, not decoration on top; a pattern section must show the signature as shipped | rule | DESIGN.md §2, `.sky--clouds` |
| 8 Dec | Shreya | colour | "accent colors are oversaturated… looks neon" | the DS status hexes are Tailwind-bright; calm same-hue values, now `palette/muted/*` in the Revised DS. Check saturation, not only contrast | rule | DESIGN.md §2, `kitOnly.overrides` |
| 8 Dec | Shreya | process | "None, start the kit" | no exceptions to the ten rulings | rule | DESIGN.md §3 |

## Kit baseline, 8 Dec 2026 (kit v0.1)

- `node tools/lint.mjs`: kit CSS 0 findings. Planted-violation test catches colour, palette, radius, shadow, type and spacing.
- `impeccable detect` on library.html: 3 findings.
  - Cyan gradient ×2: these are the DS `aiTeal` and `tealBright` swatches on the library page. Not product UI. No action.
  - Low contrast: `appColors/link` #2F7FE0 is 4.0:1 on white and 3.8:1 on surfaceContainerLow. That fails AA for 14px text. **Open: needs Shreya's call** (see Open conflicts).
- Other ratios checked: onPrimaryContainer #1F5FBF on white 6.1:1; onSurfaceSubtle #737373 on white 4.7:1; error #DC2626 on white 4.8:1; warning #D97706 on white 3.2:1, so it is icon-only and text uses onWarningContainer.
