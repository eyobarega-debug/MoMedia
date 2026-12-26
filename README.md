# MoMedia PLC — Official Website

Official website for **MoMedia PLC**, a branding, marketing, and advertising agency in Addis Ababa presenting **The Addis Show** on Arada FM 95.1.

## Project Structure

- `index.html` — Semantic single-page agency and broadcast showcase (`Hero`, `About`, `Services`, `The Addis Show`, `Partners & Sponsors`, `SMS 9040`, `Contact`).
- `styles.css` — Design system using the Addis Show OKLch color palette (`--bg`, `--surface`, `--red`, `--gold`) with custom MoMedia studio typography (`Syne`, `Barlow Condensed`, `DM Sans`), responsive breakpoints, and `prefers-reduced-motion` support.
- `js/main.js` — Lightweight vanilla JS controller for the hero broadcast wave canvas, scroll progress, intersection reveals, verified counters, service explorer, programme filters, clipboard copy, and campaign inquiry composer.
- `assets/images/` — Verified MoMedia vector marks (`momedia-mark.svg`, `favicon.svg`) and Addis Show / Awash Bank visual assets.

## Local Preview

Serve the directory with any static HTTP server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.
