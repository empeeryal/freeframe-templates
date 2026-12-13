# Plotline

A ten-page HTML5 and Tailwind CSS v4 website for Plotline, a business intelligence tool that turns a team's
spreadsheets, databases and business apps into dashboards, scheduled reports and alerts, based in Roanoke, Virginia.
Includes a live analytics dashboard in the hero (7, 30 and 90 day ranges, tooltips, keyboard reading), a query bar
that turns typed questions into charts, a report scheduler and alert demo, a searchable integrations directory,
per-seat pricing with a seat slider, customer stories with charts, a dated changelog, a team and careers page, a
security page and a demo or trial request form that books a time slot. Every chart is drawn in inline SVG.

## Quick start

Open `index.html` in a browser, or serve this folder with `python3 -m http.server 8080`. Google Fonts need an
internet connection. No install or build is needed to view the site.

To rebuild the CSS after changing Tailwind classes (Node 24):

```sh
npm install
npm run build
```

See [DOCS.md](DOCS.md) for the content data, features, saved-state keys, date rules, form integration and
deployment.

## License

MIT. See `LICENSE.txt` in the download.
Pathway Extreme and Chivo Mono are provided by Google Fonts under the SIL Open Font License.
All included artwork is original. Business, product and personal details are fictional.
