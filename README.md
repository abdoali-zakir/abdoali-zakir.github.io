# Abdoali Mazhar Zakir, portfolio

A static site: plain HTML, CSS and JavaScript. No build step and no npm.

- `index.html` holds all the content.
- `assets/css/styles.css` starts with the design tokens (colours, type, spacing, motion).
- `assets/js/main.js` adds the theme toggle, the pipeline scroll, the tech graph, copy email and Sydney time. The page reads fine without it.
- `assets/fonts/` holds self-hosted Latin subsets of Inter, Newsreader and JetBrains Mono (SIL OFL 1.1, see `OFL.txt`).
- `legacy/` is the previous React and Vite version, kept for reference and not deployed.

Run it locally:

    python3 -m http.server

Deploy: `.github/workflows/deploy.yml` publishes the site on every push to `main`. It leaves out `legacy/`. In the repo settings, Pages > Source must be "GitHub Actions".

The tech graph is built from the "Show as a list" table in `index.html`. Edit the table and the graph follows.
