# Tumbletree

A nine-page HTML5 and Tailwind CSS v4 website for Tumbletree, a fictional state-licensed child care center and
preschool in Ames, Iowa, for children from 6 weeks to 8 years: infants, toddlers, preschool, pre-K and a before-
and after-school club. It shows what every room is doing right now, switches between each room's daily
schedule, estimates tuition from a birth date (and remembers it), books Tuesday and Thursday morning tours that
skip holidays and closures, takes waitlist requests for up to three children with an outlook for the chosen
month, and has this week's menu, a twelve-month calendar of closed days and family events, and a searchable
parent handbook. Soft, rounded design in sage, clay and butter with hand-drawn art instead of photos.

## Quick start

Open `index.html` in a browser, or serve this folder with `python3 -m http.server 8080`. Google Fonts need an
internet connection. No install or build is needed to view the site.

To rebuild the CSS after changing Tailwind classes (Node 24):

```sh
npm install
npm run build
```

See [DOCS.md](DOCS.md) for the rooms, tuition and menu data, the date rules, features, saved-state keys, form
integration and deployment.

## License

MIT. See `LICENSE.txt` in the download.
Baloo 2 and Andika are provided by Google Fonts under the SIL Open Font License.
All included artwork is original. Business, product and personal details are fictional.
