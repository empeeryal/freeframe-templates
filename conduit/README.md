# Conduit

A ten-page HTML5 and Tailwind CSS v4 website for Conduit, an AI workflow automation product from Switchyard Labs in
Medford, Oregon: teams wire triggers, AI agent steps, tool calls and human approvals into workflows that run on
their own. Includes an interactive workflow canvas that runs a scripted workflow with a live log and an approval you
click, a guardrail playground and eval gate, a searchable integrations directory, a workflow gallery with shareable
dialogs, pricing with a usage estimator, a changelog with a status widget, security and company pages, and a demo
booking form with time slots shown in the visitor's own time zone. Dark by default, with a saved light theme.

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
Exo 2 and Inconsolata are provided by Google Fonts under the SIL Open Font License.
All included artwork is original. Business, product and personal details are fictional.
