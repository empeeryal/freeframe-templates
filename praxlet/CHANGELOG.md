# Changelog

## [Unreleased]

## [1.0.4] - 2026-12-09

### Fixed

- US spelling in the contact form: it now sends the company name as `organization` (it was `organisation`).
  Update any rule in your form service that used the old name. In `main.js`, `analyse()` is now `analyze()` and
  `initCatalogue()` is `initCatalog()`, and in `data.js` the analog interface key is `analog` (it was
  `analogue`). The pages look and work the same.

## [1.0.3] - 2026-11-19

### Fixed

- After you go to another page and press Back, the search boxes and filters on the modules and field notes pages
  go back to what the list shows, and the kit box on the contact page follows the topic the browser puts back.

## [1.0.2] - 2026-11-05

### Changed

- Set in Nashua, New Hampshire, with American spelling, US dollars, US phone numbers and local details.
- Prices now show before sales tax, and replies and shipping are counted in business days.

## [1.0.1] - 2026-11-05

### Changed

- The guide, README and changelog use American spelling. The template itself is unchanged.

## [1.0.0] - 2026-10-20

### Added

- Nine complete HTML pages for modular educational robotics, with sixteen individually illustrated modules.
- A compatibility, power and cost kit configurator with named builds and module comparisons.
- Six practical projects, twelve field notes, three team profiles and validated inquiry success states.
- A kit quote request that carries the kit bench parts list, number of kits and total into the inquiry form and
  returns a quote reference with next steps.
- An ages 11+ and small-parts note wherever kits and modules are described.
- Original SVG artwork, Google Fonts typography and full customization documentation.
