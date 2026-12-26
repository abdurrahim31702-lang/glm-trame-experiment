# TRAME — The Unbroken Thread (GLM Experiment)

Separate experimental repo/site. Does **not** touch AIRO Studio's website.

Concept from GLM-5.3 test (26 Dec 2026): a fictional couture atelier whose entire
site is one live silk thread — loader, scrollbar, navigation and narrative device.
Scrolling pulls the thread through a dark atelier until it knots around a
commission card sealed once in madder red.

## Palette (four colours only)
- Loom Black `#131110`
- Silk Ivory `#EFE9DD`
- Patina Brass `#B08D57`
- Madder Red `#8E3B2F` — used exactly once (wax seal)

## Scenes
1. Hero — huge SILK mega-type, script accent, floating spec chips,
   abstract raw-silk jacket, tailor's chalk, pluckable thread
2. Pinned stages (Mitti-style scroll film) — sticky stage, jacket layers
   explode apart with leader-line labels, hold, then reassemble;
   stage copy/dots/meter + thread progress rail track scroll
3. Manifesto — inside the weave
4. Commissions — five cloth panels on a rail (drag/scroll)
5. Atelier — Drape / Cut / Stitch / Bind
6. Commerce release — Release Nº 01 card, size chips, reserve
   (concept only: sends/charges nothing)
7. Retention automation experiment — dashboard with 5 flows (abandoned enquiry, welcome, review, repeat, win-back), WhatsApp/email templates, consent opt-in/opt-out, 90-day timeline simulator, demo-labelled metrics. No real sending/storage.
8. Finale — thread path forms the monogram, commission card + wax seal

## Tech
Static HTML/CSS/JS, canvas-2D thread (damped scroll lerp, cursor pluck ripple,
needle-tip glow), IntersectionObserver reveals, magnetic CTAs, drag rail.
No build step. Mobile single-column; `prefers-reduced-motion` disables canvas,
loader and animation. Form validates locally, stores/sends nothing.

## Run
Open `index.html`, or serve the folder: `python3 -m http.server`
