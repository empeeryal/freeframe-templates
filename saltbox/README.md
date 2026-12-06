# Saltbox

A ten-page HTML5 and Tailwind CSS v4 recipe and home-cooking blog for Saltbox, written by a home cook in
Lafayette, Louisiana, with recipes from guest cooks across Acadiana. Every recipe card scales from 1 to 48
servings with real fractions, switches between US and metric measurements, checks off ingredients and steps,
runs step timers, prints cleanly and opens a cook mode that keeps the screen on where the browser allows. It
also has a dinner picker, an in-season-now panel from the Louisiana produce calendar, a filtered recipe index,
saved recipes, a seven-day meal planner with a combined shopping list, two long recipe stories with step
drawings and comments, an about page, and cooking classes with a booking form. Warm, illustrated design with
drawn food art instead of photos.

## Quick start

Open `index.html` in a browser, or serve this folder with `python3 -m http.server 8080`. Google Fonts need an
internet connection. No install or build is needed to view the site.

To rebuild the CSS after changing Tailwind classes (Node 24):

```sh
npm install
npm run build
```

See [DOCS.md](DOCS.md) for the recipe data, scaling and unit rules, features, saved-state keys, date rules,
form integration and deployment.

## License

MIT. See `LICENSE.txt` in the download.
Yeseva One, Alegreya Sans and Nothing You Could Do are provided by Google Fonts under the SIL Open Font License.
All included artwork is original. Business, product and personal details are fictional.
