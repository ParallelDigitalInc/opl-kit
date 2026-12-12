# Finance Hub desktop: measured spec

Source: Figma 240:206743 "Loans" (playground 7, `1Dw5LVosea98IGxNHyn7aB`), measured 12 Dec with get_design_context.
This file is the only source of desktop numbers. Undrawn screens use these parts and kit tokens, never new values.
**Bold** marks a Figma value that is mapped onto a kit token or rule rather than copied (see "Hygiene fixes").

## Canvas

| Part | Measure | Kit token |
|---|---|---|
| Frame | 1440 wide | — |
| Sidebar | 229 wide, padding 20 / 16, group gap 16, bg surfaceContainerLow | `--colorScheme-surfaceContainerLow`, `--spacing-s20`, `--spacing-s16` |
| Main column | padding-inline 32, content width 1147 | `--spacing-s32` |
| Section rhythm | **32** between sections, **16** heading → content, **24** between cards | `--spacing-s32`, `-s16`, `-s24` |
| Grid | **12 columns, 24 gutter**: hero 8 cols (760), side card 4 cols (362), loan cards and debt tiles 4 cols each, chart and term loans 6 cols each | — |

## Sidebar (240:206744)

- **Business switcher card:**
  - Container: surface, 1px outlineVariant, radius 16, padding 12 / 12 / 12 / 8.
  - Avatar: 24px, tertiaryContainer, initials 11/16.
  - Company name: 14/20, ellipsis.
  - Chevron: 16px.
- **Group label:** 28 high, pl 10, 12/16, **onSurfaceSubtle, Medium**.
- **Item:**
  - Box: 36 high, px 10, gap 10, radius 8 (`--radius-sm`), icon 16 (Solar Linear).
  - Label: 14/20 Medium, onSurfaceVariant.
  - Gap between items: 2.
- **Active item:** primaryContainer background, label in `secondary` (navy). One at a time.
- **Footer:** **outlineVariant** hairline, then Help & Support and Settings, gap 6. It's pinned to the bottom.
- **Items:**
  - Know your business: Dashboard · BMR insights · GST · Taxes · Bank
  - Get financing: **Loans** · Govt. subsidies · Equity · Insurance
  - Grow business: Discovery Hub · News

## Top bar (240:207268)

- **Height:** 64, py 12. Sidebar toggle (20 icon) on the left.
- **Search field:** centred in the content column.
  - Box: 360 × 40, pill, surface, 1px outlineVariant, px 12, gap 8.
  - Icon 16. Placeholder "Search everything…" in bodyMedium, onSurfaceSubtle.
- **Actions** (gap 4):
  - Icon buttons, 40px with a 20px icon: Support, Notifications, Messages. An unread dot (8px) sits at 24 / 8.
  - Language toggle: surfaceContainer pill, padding 2, segments 40 × 32, selected segment on surface. EN in 12/16 Medium; हिं in Noto Sans Devanagari 12.

## Page header + tabs (240:207846)

- **Spacing:** pt 24, gap 16.
- **H1:** displayMedium Light, 30/36, −0.3, onSurface.
- **Tab:**
  - Box: 44 high, px 20, gap 6, icon 16, label 14/20.
  - Selected: onSurface, 2px onSurface underline, **Medium**.
  - Not selected: onSurfaceVariant over a 1px outlineVariant baseline that runs the full width.
- **Tabs and icons:** Overview (widget) · Loan offers (banknote-2) · Compare (sidebar-minimalistic) · Applications (clipboard-list) · My loans (wallet-2)

## Hero: Get a loan (240:207905)

- **Panel:** **radius 24** (`--radius-xxl`), 169° gradient from #C0D9FF (17.6%) to white (146.7%). Two cloud layers in colour-dodge (80% / 40%), using the cloud pattern.
- **Title:**
  - At 24 / 24 from the panel edge.
  - "Get a loan": bodyLarge Medium 16/24.
  - Amount: displayMedium **Light**, 30/36.
- **Glass panel:**
  - Inset 6 from the sides, 112 from the top.
  - White at 70%, a 1px white border at 80%, blur 2, **radius 12**.
- **Fact cells:**
  - Three, equal width, padding 24, gap 12.
  - Icon chip: 44 white pill holding a 20 icon.
  - Label: bodyMedium Medium, onSurfaceVariant.
  - Value: headlineSmall 18/24, **Light**.
  - Dividers: **outlineVariant**.
- **AI row:**
  - Box: padding 12, gap 6.
  - AI Mitra glass button: 24px, mark 9.6.
  - Question: 13/20 Medium, onSurface.

## CIBIL MSME Rank card (272:209308)

- **Card:** surface, 1px outlineVariant, radius 20, elevation level2.
- **Header strip:**
  - Box: surfaceContainerLow, padding 16.
  - Title: 16/21 **Light**, with a 16px info icon.
  - "Updated 25 Sep 2026": 12/18, onSurfaceVariant, right-aligned.
- **Badge:** 88 × 102 image with a rank glyph, plus a risk pill (px 10, py 4, pill, **calm status: success**).
- **AI row:** pinned to the bottom, top hairline.

## Section heading (272:209548)

- Title: 20/28 **Light**, onSurface. Count "(7)": bodyMedium, onSurfaceSubtle.
- **View all:** 36 high, px 4, 14/20 **Medium**, `--appColors-link`, chevron 16, right-aligned.

## Filter row (272:209557)

- **Chips:** 36 high, px 12, gap 8, label 14/20 Medium. The selected chip uses the **kit default (primaryContainer)**, as on mobile.
- **Sort and Filters triggers:**
  - Same chip box: leading 16 icon, trailing **alt-arrow-down** 14, gap 10 between the two.
  - Sort shows "Sort by" plus the value in **Medium**.

## Loan card (272:209682)

- **Card:** 4 cols, px 20, py 6, **radius 20, 1px outlineVariant, elevation level2**.
- **Body** (pt 14, pb 18, gap 18):
  - Top row: logo 48 (circle on surfaceContainer) and tag (px 10, py 4, pill, 11/1.4 Medium, **calm status colours**).
  - Lender name: 17/1.3 **Light**. Product: 13/1.4 Medium, onSurfaceVariant.
- **Figures** (top hairline in **outlineVariant**, pt 16, pb 12, gap 36):
  - Label: 12/1.4 Medium.
  - Value: 20/1.2 Light, −0.2, followed by "p.a." at 12.
- **Details** (py 16, gap 12): rows at 14/20, label Regular in onSurfaceVariant, value Medium in onSurface. Rows: Tenure · Est. EMI · Processing fee.
- **Actions** (pb 16):
  - Compare: checkbox 20, with label 14.
  - Apply now: **Secondary sm** (36, surfaceContainer, px 16, label **Medium**, chevron 16).

## Debt profile tiles (280:209860 / 874 / 884)

- **Tile:** 4 cols, 93 high, **radius 20**, 1px #E9F1FC hairline, soft blue wash, padding 24.
- **Figure:** 20/1.2 Light, −0.2. Label: 12/1.4 Medium.
- **Illustration:** 80 box on the right, multiply blend. Files: `img/desktop/debt-*.png`.

## Repayment trend + Term loans (280:209896)

- **Cards:** 6 cols each, **radius 20, outlineVariant, elevation level1**.
- **Trend card:**
  - Title: 18/28 **Light**, onSurfaceVariant, info 20 (**Linear**, not Duotone).
  - Figure: **displayLarge Light** 40/44. Caption "Amount due today": 14/24.
  - Area chart, full bleed (`img/desktop/repay-line.svg`).
  - Tooltip: surfaceContainerLow, radius 8, value 14, month 12.
- **Term loans card:**
  - Header: title 18/28 **Light** with a count pill (surfaceContainerLow, 20px), and View all.
  - Rows (py 12, gap 16):
    - Icon tile: 48, radius 12, surfaceContainer, icon 20.
    - Name: 16/24 **Medium**. Due date: 12/16 Medium.
    - Amount: 20/28 **Light**, right-aligned, 120 wide.

## Assets saved (Figma localhost URLs expire)

`screens/loan-application/img/desktop/`, PNGs downsized to 2× display size:

| File | Size |
|---|---|
| debt-sanctioned.png | 28 KB |
| debt-utilised.png | 36 KB |
| debt-available.png | 43 KB |
| cmr-badge.png | 39 KB |
| cmr-glyph.svg | — |
| repay-line.svg | — |
| repay-dot.svg | — |

The cloud image and AI Mitra mark are already in the kit (`assets/img/cloud.webp`, `ai-mitra.svg`).

## Hygiene fixes applied by default (Figma drift → kit rule)

These are mechanical, so I apply them without asking. Each one cites the rule it follows.

1. **Weights:**
   - 12 SemiBold texts become Medium.
   - 7 Stack Sans Regular texts become Light.
   - One Geist text ("Term Loans") becomes Stack Sans Light.
   - Rule: two weights (Stack Sans Light; Manrope Regular/Medium).
2. **Colours:** non-DS colours become colorScheme tokens.
   - Slate: #64748B, #475569, #0F172A, #F1F5F9.
   - Stone: #E7E5E4, #F5F5F4.
   - Other: #5C6466, #0F1517, black.
   - Tag colours become calm status tokens.
3. **Cards:** four card treatments become one.
   - The four: r24 with a custom shadow, r20 with level2, r24 with a gradient, r16 with shadow-xs.
   - The one: radius-card (20), outlineVariant hairline, level2 for offer cards, level1 for data cards.
   - Rule: elevation ruling and the 11 Dec detail-card ruling.
4. **Grid:**
   - The bottom row ends 9px short (1138 vs 1147).
   - Debt tile gaps are 24 and 26.
   - The hero and the CIBIL card differ in height (263 vs 256).
   - Section gaps are 32, 34, 18 and 16.
   - All of this moves onto the 12-column grid and the rhythm above.
5. **Alignment:** the page header at x 33 moves to 32.
6. **Icons:**
   - The Sort trigger's right-arrow becomes alt-arrow-down.
   - The Duotone info icon becomes Linear.
   - The odd GST sidebar item (14px icon, slate text) becomes a standard item.
7. **Invisible hairlines:** the nav footer divider is surfaceContainerLow on surfaceContainerLow. It becomes outlineVariant.
8. **Non-token radius:** the glass panel's 13 becomes 12.
9. **Lakh expansion:** "₹1.20 L" becomes "₹1.20 Lakh", per the Lakh/Crore ruling.
10. **Sentence case:** "total available limit" becomes "Total available limit".
11. **Off-scale type:** the AI question at 13px becomes bodyMedium 14 Medium.
12. **View all colour:** link blue becomes navy `secondary`, the mobile ruling (11 Dec).
13. **Card elevation:** every card uses level1, with level2 on hover (DESIGN.md, 11 Dec). This replaces the level2 offer cards noted above.
14. **Debt tile hairline:** #E9F1FC becomes `primaryContainer` (#EAF1FC).
15. **Chart pin:** the downloaded dot uses old indigo #3858E3, so it's drawn in CSS with `primary`.
