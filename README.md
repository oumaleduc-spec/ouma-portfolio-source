# Acid Editorial — portfolio source showcase

A bilingual static portfolio demonstration derived from Ouma Leduc's [professional portfolio](https://ouma-portfolio.pages.dev/). AI-assisted design and implementation.

## Run locally

Requires Python 3.10+; no third-party packages.

```bash
python3 build.py
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000/ and switch between English and French.

## Architecture

- `build.py`: static HTML generation with escaped JSON content.
- `content/projects.json`: fictional bilingual project records.
- `assets/style.css`: extracted Acid Editorial stylesheet, using system fonts.
- `assets/demo.js`: search, category filtering, and return-to-top interaction.
- `assets/original-components.js`: reference source for the original interactive components, not loaded by the demo.

The live portfolio also uses Sveltia CMS, Cloudflare Pages, an interactive globe and additional data visualizations. Those integrations are not enabled in this standalone demo. No personal CVs, photographs, academic files, geographic dataset, or production configuration are included. Project records are fictional.

This snapshot requires local runtime verification before publication.
