# Lintel

A nine-page HTML5 and Tailwind CSS v4 portfolio website for Lintel, a six-person architecture practice in Decorah,
Iowa, that designs houses, renovations, cabins and small civic buildings across northeast Iowa. Includes a projects
index with type and status filters, four sorts, starred projects and a county map, a project page with a drawing
viewer (plan, section and elevation, numbered room hotspots, a graphic scale and a materials schedule) for each of
eleven projects, a practice page with drawn monograms, the six phases of working with an architect, a journal and a
six-step project brief builder that works out a phased timeline, budget and capacity checks and first meeting times
from today. Designed like an architect's drawing set, with a dark blueprint mode.

## Quick start

Open `index.html` in a browser, or serve this folder with `python3 -m http.server 8080`. Google Fonts need an
internet connection. No install or build is needed to view the site.

To rebuild the CSS after changing Tailwind classes (Node 24):

```sh
npm install
npm run build
```

See [DOCS.md](DOCS.md) for the project data, how the drawings are generated, features, saved-state keys, date
rules, form integration and deployment.

## License

MIT. See `LICENSE.txt` in the download.
Tenor Sans and Inria Sans are provided by Google Fonts under the SIL Open Font License, and Syncopate under the Apache License 2.0.
All included artwork is original. Business, client and personal details are fictional.
