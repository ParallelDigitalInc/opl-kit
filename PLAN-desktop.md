# Finance Hub desktop: plan

Branch `finance-hub-desktop` · worktree `~/Documents/OPL/opl-kit-desktop` · preview `opl-kit-desktop` (port 4182)
Ships to the same live link as mobile: `paralleldigitalinc.github.io/opl-kit/screens/loan-application/`

## 1. What we start from

| Source | What it gives us | What it does not |
|---|---|---|
| **Mobile prototype on main** (`screens/loan-application`) | The truth for flow order, copy, data, states and rulings (amount step before apply, live sending progress, KFS → verification → sanction → NeSL → disbursal, the SIDBI branch, and the new subsidies flow) | A desktop layout |
| **Figma 240:206743** "Loans" (playground 7) | The only desktop frame in the new VD: sidebar, top bar, page header with tabs, hero cloud panel, CIBIL card, loan cards, debt profile, repayment trend, term loans | Any other desktop screen |
| **Old desktop** (`opl-finance-hub-prototype`, `#device=desktop`; Figma page 357:54674) | Desktop structure that was already worked out: offers list, compare table, applications, application detail, KFS, NeSL, subsidies, the calculate modal; hover/focus rules; 14 logged flags | The new VD, the new flow order, the new subsidy logic. Treat its look as evidence only, never as the source to copy. |
| **Go-live prototype** (`opl-go-live-prototype`) | A desktop shell already in the new VD (rail, sky) | It isn't in the kit, so check our shell against it so the two desktops match |

**What the gap means:** one frame is drawn and about 25 desktop states need building. Most of the work is translating screens, not designing new ones. The risk is drift: each screen inventing its own desktop pattern. The plan below exists to stop that.

## 2. Architecture: one link, two views

- **The same routes and the same presets.** Every `#hash` that works on mobile works on desktop. The view is a query param, `?view=desktop#offers`, and `app.js` already keeps `location.search` when it rewrites the hash.
- **The presenter panel gets a View switch** (pills: Mobile · Desktop), following the presenter-panel pattern. On desktop the phone frame is replaced by a 1440 canvas, scaled to fit, and the panel can be collapsed.
- **State and data are shared, rendering is separate.** New files `desktop.js` and `desktop.css` live in `screens/loan-application`. Desktop renders `D[route]` from the same `S` state, the same lender and scheme data, and the same `go()`/`back()`. A route with no desktop screen yet shows the shell plus "Open in mobile view" (the old prototype did the same).
- **The seam.** One small, additive commit to `app.js` that exports `S`, the data, `go`, `back` and `PRESETS`, so the other two sessions don't hit merge conflicts. Moving the data into `data.js` waits until the Subsidies and Loan sessions are quiet.
- **Shell components go into the kit** (`css/components.css`) rather than staying page-local: sidebar, top bar, page tabs, popover, modal, drawer. The next desktop prototype (Discovery Hub, My business) reuses them.

## 3. Desktop translation rules (decided once, applied everywhere)

| Mobile pattern | Desktop pattern | Used for |
|---|---|---|
| Bottom tabs inside a section | Page tabs under the H1 (as in 240:206743) | Overview · Loan offers · Compare · Applications · My loans |
| Short pick sheet | Popover anchored to its trigger | Sort, unit location (2+ GSTINs), refine chips |
| Multi-group filter sheet | Popover, 400 wide, with Apply | Filters |
| Task sheet (a few inputs and a result) | Centred modal, 560 wide | Loan amount, explore for a new unit, calculate estimate |
| Detail sheet | Right drawer, 480 wide | Loan details, benefit details |
| Full-screen reader | Page with a sticky right aside for the action | KFS document |
| Milestone sheet | Centred modal, keeping the same reveal motion | Sanctioned |
| Full-width card stack | 3-up grid at 1440, still 3-up at 1280 | Loan matches, schemes |
| Pinned footer CTA | The CTA sits inline at the end of its section; nothing pinned | All |

**Each desktop screen also gets:**
- hover, focus-visible and press states on every control
- the loading, empty, error and offline states the mobile screen has
- a check at 1440 and at 1280 with the nav open
- a collapsed-sidebar check at 1024

## 4. The per-screen loop (where the hygiene comes from)

1. **Read the mobile screen on main.** Its behaviour, copy, data and states come over unchanged.
2. **Read the old desktop screen.** It shows the layout precedent and the affordances desktop needs (tables, hover, popovers).
3. **Measure:**
   - **Shell and cards:** use the numbers measured from 240:206743, never by eye.
   - **Undrawn screens:** use kit tokens only, and mark the layout "proposed" in the presenter notes.
4. **Build, then screenshot** at 1440 and 1280 with animations off, and walk every state of the whole page.
5. **Check:** run `npm run lint`, then `impeccable detect` on the changed files.
6. **Log** signals and rulings in LEARNING.md.

There's a **review gate at the end of every phase**, not after every screen.

## 5. Phases

| # | Phase | Screens | Gate |
|---|---|---|---|
| 0 | Setup | Worktree ✓, branch ✓, preview ✓; the seam commit; a measured spec sheet from 240:206743; the Figma rulings below | Rulings answered |
| 1 | Shell + Loans overview | Sidebar, top bar, tabs, hero panel + AI row, CIBIL card, top matches (chips, sort, filter), 3 cards, debt profile, repayment trend, term loans; skeleton, empty, error, offline | Pixel review against 240:206743 |
| 2 | Browse and compare | Loan offers tab (list, sort/filter popovers, compare tray, amount nudge with A/A2/B pills), Compare tab (2–3 lenders), Loan details drawer | Review |
| 3 | Apply | Loan amount modal → Applications tab with sending progress (a live checklist in place) → offers ready | Review |
| 4 | After applying | Application detail: KFS ready → KFS reader → verifying → sanctioned modal → NeSL hand-off → disbursal; the SIDBI branch | Review |
| 5 | Subsidies | **Built 13 Dec** (home, listing for your unit and a new unit, scheme detail, estimate, every sheet as a dialog; layouts from old desktop frames 2289:329882/331249/331605). Only what mobile has today: home, unit location, one GSTIN, refine, View all, explore for a new unit, explore listing. Then detail, benefits, calculate and estimate, as each lands on mobile. **Desktop stays one step behind mobile and never runs ahead of the mobile rulings.** | Review |
| 6 | Harden and ship | 1024, 1280 and 1440; keyboard and focus order; reduced motion; full presenter panel; `/impeccable audit`; LEARNING update; push | Go-live OK |

**Pushing:** the View switch stays hidden until Phase 1 is approved, so pushing early can't break the live mobile link. Each push follows the Subsidies routine:
1. fetch, then merge `origin/main`
2. lint, then a browser check
3. `git push origin HEAD:main`, never forced
4. tell the other two sessions

## 6. Rulings needed from Figma 240:206743 (audit)

**Update, 12 Dec:** the full measurement is in DESKTOP-SPEC.md. That pass found more mechanical drift: SemiBold, Stack Sans Regular, Geist, slate and stone colours, four card treatments, and a grid that falls 9px short. Those, plus items 4, 5, 9, 10, 11 and 13 below, are applied by default as hygiene fixes, each one citing its rule.
- **Still needs your call:** items 1, 2, 6, 7, 8 and 12.
- **Item 3** is built with the kit default for now. That's light blue, which is what mobile uses. The DS Chip component description says "Selected = inverse surface", so either that description or the kit needs to change.

1. **The tab says "Applications".** The 23 Nov ruling says "Track Loans" everywhere, and mobile says Track. Which wins on desktop?
2. **The CIBIL MSME Rank card shows the BMR badge** ("2 BMR"). These are different scores: show a CMR mark, or move this card to BMR?
3. **The selected chip "Collateral-Free" is charcoal.** The 9 Dec ruling says selected chips are light-blue `primaryContainer`.
4. **"₹1.20 L"** should be "₹1.20 Lakh" under the Lakh/Crore expansion ruling.
5. **"Due on 31 Nov 2026"** is not a real date.
6. **The debt profile doesn't add up.** 05 sanctioned, ₹4.65 Lakhs utilised and ₹2.80 Lakhs available don't reconcile with My Loans (an old flag carried over). Proposal: use the kit data.
7. **The three loan cards look the same.** All three show ₹50 Lakhs at 9.45%, and Citi and BoB share an EMI. Proposal: use the mobile lender data.
8. **Both AI rows ask the same question.** Proposal: a question per context, rotating (the old `D.mountAi` precedent).
9. **"total available limit"** is lowercase where the rest is sentence case.
10. **The Sort trigger** has a right-arrow icon instance but draws a down chevron. Use Alt Arrow Down.
11. **The page header sits at x 33, the content at x 32.** Align both to 32.
12. **There's no Finance Hub home on desktop.** Proposal: mobile `#home` maps to Loans overview. Also, the sidebar says "Govt. subsidies" where mobile says "Subsidies".
13. **Status tags** (Lowest interest, Collateral-free, Needs collateral) need the calm status colours. Those come from the DS library, which hasn't been published since 4 Dec.

## 7. Decision: code-first for all (Shreya, 12 Dec)

- Every desktop screen besides 240:206743 is built straight in code. No Figma frames are drawn first.
- **What keeps that precise:**
  - The spec sheet (`DESKTOP-SPEC.md`) measured from 240:206743 is the only source of desktop numbers. Undrawn screens compose from its parts and kit tokens, never new values.
  - Any layout with no precedent in the frame or the old desktop is marked "proposed" in the presenter notes and called out at the phase review.
  - Figma frames for desktop, if the team wants them, come after approval (code → Figma), not before.
