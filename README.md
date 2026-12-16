# OPL prototype kit

The shared kit for OPL's hand-off prototypes. It is built from the Revised DS (Figma `ikHa4xRWz4IL9P6JEt9Srh`), with the finalized VD (`U4qbHETO3ayJTZyUeuVmnq`, node `2448:85526`) as the visual reference. Every prototype imports this kit, so the design language is decided once, here.

- **Rules:** [DESIGN.md](DESIGN.md) says which source wins, the standing rulings, client product rules, and what every screen ships with.
- **Loop:** [LEARNING.md](LEARNING.md) holds the signal log, baselines and open questions.
- **Library:** [paralleldigitalinc.github.io/opl-kit](https://paralleldigitalinc.github.io/opl-kit/) shows every token, component and state. It rebuilds on every push to `main`. Proposed tags are always shown there. To run it locally, use the `opl-kit` server in `.claude/launch.json` (port 4860).

## Layout

| Path | What it is |
|---|---|
| `tokens/revised-ds.json` | Snapshot of the DS variables, text styles, gradients and elevation, plus `kitOnly` values ruled in DESIGN.md. Re-pull from Figma rather than editing values. |
| `css/tokens.css` | Generated. CSS variables named like the DS: `--colorScheme-primary`, `--textTheme-bodyMedium`, `--radius-card`, `--shadow-card`, plus the `.t-<slot>` and `.w-<weight>` classes. |
| `css/base.css` | Fonts, reset, `.card` (r20), `.panel` (r12), `.sky`, `.glass-nav`, layout helpers. |
| `css/components.css` | Button, Icon button, Chip, Badge, Text field, Checkbox, Radio, Switch, Tabs, Avatar, Banner, Toast, Skeleton, Empty, AI Mitra, Dialog, plus the review state bar. |
| `js/ui.js` | Pure functions: props in, HTML out (`button({ label, variant, size })` and so on). |
| `js/core.js` | Behaviour: tabs and arrow keys, chips, dismiss, dialog (Esc, focus), toasts, `mountStates()` for the review state bar. |
| `js/icons.js` | Generated. `icon(name, size, label?)`, Solar Linear in currentColor. |
| `assets/fonts` | Manrope and Stack Sans Text as Latin-subset variable woff2 files (OFL), 60 KB together. |
| `assets/icons` | Generated. One SVG per icon, for developers. |
| `tools/` | `build-tokens.mjs`, `build-icons.mjs`, `lint.mjs`. |
| `js/hubs.js` | The platform: every hub, its folder, its views and which nav opens it. Add a hub here when it's ready. |
| `js/shell.js`, `css/shell.css` | The platform shell each hub page loads: hub menu in the presenter panel, footer and sidebar nav across hubs, Present mode (Shift+F), PageDown / PageUp through steps, hub-to-hub transitions and prefetch. |
| `js/port.js`, `css/port.css`, `ports/` | Prototypes OPL has already seen (onboarding round 4, the BMR intro v3, desktop Discovery go-live v2), copied as built into `ports/` and run inside a kit hub page (`screens/onboarding/`, `screens/bmr-intro/`, `screens/discovery-desktop/`) with the kit panel, frame and shell. See `ports/README.md`. |
| `app/` | The one link for OPL: opens the start hub in the presenter's last view. `?view=desktop`, `?hub=discovery`. |

## Commands

```bash
npm install          # once: pulls @iconify-json/solar
npm run build        # tokens + icons + lint
npm run lint         # kit lint: colour roles, radius scale, named shadows, textTheme, spacing scale
```

## Starting a prototype screen

Put screens in `screens/<feature>/`. The lint scans that folder.

```html
<link rel="stylesheet" href="../../css/tokens.css">
<link rel="stylesheet" href="../../css/base.css">
<link rel="stylesheet" href="../../css/components.css">
<script type="module">
  import * as ui from '../../js/ui.js';
  import { init, mountStates } from '../../js/core.js';
  init();
  mountStates([{ id: 'default', label: 'Default' }, { id: 'loading', label: 'Loading' }, { id: 'empty', label: 'Empty', proposed: true }], render);
</script>
```

To review a screen, add `?review` to the URL or press Shift+R. This shows the state bar and the purple **Proposed** tags on invented states. Link to a state with `?review&state=empty`.

## What is not settled yet

- **Proposed** (needs Shreya's approval):
  - focus ring
  - pressed and loading states on buttons
  - text field helper and error line
  - multiline box (r12)
  - Bold icons for on-states
- The `appColors/link` contrast question is open; see LEARNING.md.
