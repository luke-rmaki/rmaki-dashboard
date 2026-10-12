# UI Contract

Single source of truth for the dashboard's cross-screen visual consistency. Every value references `src/lib/styles/tokens.css`; components never author raw colors or fixed sizes.

## Direction

- Product UI dials: `VARIANCE 3`, `MOTION 2`, `DENSITY 7`. Stable, compact operational dashboard with minimal ornamental motion.
- Follow Nielsen visibility-of-status and error-recovery heuristics: connection, streaming, stale, pending, conflict, and failure states remain visible in plain language.
- Follow Hick's Law and recognition-over-recall: keep four literal primary destinations visible; group session controls near the selected session.
- Follow Fitts's Law and WCAG 2.2 target guidance: primary and navigation targets use `--size-control-min` or larger.
- Follow Gestalt proximity/common-region: timeline entries group role, content, tool status, and controls in one region; larger gaps separate entries.

## Tokens (authority)

| Role                      | Token                                                     | Contract                                                          |
| ------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- |
| Page background           | `--color-background`                                      | App canvas.                                                       |
| Primary surface           | `--color-surface`                                         | Navigation, composer, cards.                                      |
| Muted surface             | `--color-surface-muted`                                   | Secondary controls and tool output.                               |
| Primary text              | `--color-text`                                            | Body and headings.                                                |
| Secondary text            | `--color-text-muted`                                      | Metadata only.                                                    |
| Action                    | `--color-accent`                                          | Single project accent for links, selected state, primary actions. |
| Action emphasis           | `--color-accent-strong`                                   | Primary action hover/pressed state.                               |
| Positive/warning/negative | `--color-positive`, `--color-warning`, `--color-negative` | Always paired with text or icon, never color alone.               |
| Border                    | `--color-border`                                          | Hairlines and common-region boundaries.                           |
| Focus                     | `--color-focus`                                           | Global focus-visible ring.                                        |

## Spacing scale

Use only `--space-1` through `--space-6`. Within-group spacing uses `--space-2`/`--space-3`; between groups uses `--space-4`/`--space-5`; page gutters use `--space-4` on phone and `--space-6` on tablet/desktop.

## Type scale

| Use                 | Tokens                                   |
| ------------------- | ---------------------------------------- |
| Metadata            | `--font-size-xs`, `--line-height-normal` |
| Secondary/body      | `--font-size-sm`, `--line-height-normal` |
| Input/body emphasis | `--font-size-md`, `--line-height-normal` |
| Section heading     | `--font-size-lg`, `--line-height-tight`  |
| Page heading        | `--font-size-xl`, `--line-height-tight`  |

Use `--font-family-sans` for UI and `--font-family-mono` only for command/tool output. Font weight uses `--font-weight-medium` or `--font-weight-strong`.

## Elevation

- Navigation and ordinary cards: border only.
- Floating composer and dialogs: `--shadow-surface`.
- Overlay backdrop: `--color-overlay`.

## Component invariants

| Component           | Recipe                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| App shell           | Background `--color-background`; content width `--size-content-max`; phone bottom nav and tablet/desktop side nav. |
| Card                | Surface `--color-surface`; border `--size-border` + `--color-border`; radius `--radius-md`.                        |
| Button              | Minimum block size `--size-control-min`; radius `--radius-sm`; visible text verb; primary uses accent tokens.      |
| Input/composer      | Persistent accessible label; surface/border/focus tokens; no placeholder-only labeling.                            |
| Message             | Assistant uses surface card; user uses accent-muted card; tool lifecycle uses muted common region and mono output. |
| Status              | Text plus symbol/label; never decorative dot alone.                                                                |
| Interactive request | Persistent warning-region card until answered or cancelled; one primary answer and subordinate alternatives.       |
| Session list        | Selected session exposes `aria-current`; metadata remains visible; new-session action stays singular.              |
| Mobile nav          | Four literal destinations, fixed safe-area-aware bottom placement, selected destination text and icon treatment.   |

## Motion

Use `--duration-fast`, `--duration-normal`, and `--ease-standard` only for state feedback and panel transitions. Under `prefers-reduced-motion: reduce`, set transitions and animations to `--duration-none`.

## Anti-slop guardrails

- One cool-neutral temperature and one blue accent; no gradients or glows.
- System sans is retained for accessibility and platform familiarity, not an Inter default.
- Zero visible em-dash or en-dash separators.
- No fake dashboard screenshots or decorative status dots.
- Loading, empty, disconnected, uncertain, approval, clarification, and failure states ship with the success state.
- One radius scale: small controls, medium common-region surfaces, round only for compact semantic badges.
