# `DESIGN.md` — Book Storyboarding Studio

## 1. Product Vision & Aesthetic Direction

Build a **dynamic, high-craft book storyboarding studio** where authors map plots, rearrange scenes, link character arcs, and visualize narrative pacing.

* **Aesthetic Reference:** A blend of **Linear's** crisp dark-mode precision, **Figma's** fluid spatial canvas, and **A24 / Moleskine** editorial warmth.
* **Atmosphere:** A focused midnight drafting table—calm, deep neutral surfaces, razor-thin borders, subtle paper-grain texture, and warm literary accents that make story cards feel tactile and physical.
* **Brand Attribution:** Include a minimal, low-opacity footer/corner mark: `Ravoori Rithin 2026`.

---

## 2. Anti-AI-Slop Guardrails (STRICTLY ENFORCED)

* **NO generic AI palettes:** Banned: purple-to-blue/pink linear gradients, neon cyan glow blobs, blurred background orbs, or harsh `#000000` + `#FFFFFF` contrast.
* **NO cookie-cutter landing layouts:** Open directly into the **interactive workspace**.
* **NO boxy card overload:** Use open negative space, subtle hairline dividers (`1px solid rgba(255,255,255,0.06)`), and surface elevation to establish hierarchy.
* **NO generic typography:** Pair an editorial serif (`Newsreader`) with a sharp geometric sans (`Plus Jakarta Sans`) and a monospace (`JetBrains Mono`) for metadata.
* **NO dead chrome:** Every visible button, filter, toggle, drag handle, and search bar must be wired to real client-side/persisted state.

---

## 3. Visual System & Design Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#0E0F12` | Infinite drafting board background (with subtle dot grid `rgba(255,255,255,0.04)`) |
| `--bg-surface` | `#16181D` | Floating sidebars, toolbar dock, inspector drawer |
| `--bg-card` | `#1C1F26` | Scene cards, beat notes, act headers |
| `--bg-card-hover` | `#232730` | Active/hovered interactive cards |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Hairline separators and card edges |
| `--border-focus` | `#E2B86B` | Selected card ring and active focus state |
| `--text-primary` | `#F1EEE8` | Warm off-white titles and scene headings |
| `--text-secondary` | `#9CA0AA` | Synopses, labels, and secondary actions |
| `--text-muted` | `#636875` | Timestamps, word counts, keyboard hints |
| `--accent-amber` | `#E2B86B` | Primary action, active thread highlight, Save/Export |
| `--accent-terracotta` | `#D46A5B` | Tension/Conflict beats, climax markers |
| `--accent-sage` | `#6EA68A` | Resolution, worldbuilding, completed scenes |
| `--accent-slate` | `#6F8EB5` | Subplot/B-story, character development tags |
