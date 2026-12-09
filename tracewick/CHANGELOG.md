# Changelog

## [Unreleased]

## [1.0.4] - 2026-12-09

### Fixed

- US spelling in the pricing estimate: the Organization plan's value is now `organization` (it was
  `organisation`), in the plan menu and in `PLANS` in `main.js`. An estimate saved with the old value is still
  read. The pages look and work the same.

## [1.0.3] - 2026-11-19

### Fixed

- After you go to another page and press Back, the search boxes and filters on the console, docs and status
  pages go back to what the page shows, the pricing estimate goes back to its starting workload, and the budget
  fields follow the service the browser puts back.

## [1.0.2] - 2026-11-05

### Changed

- Set in Cary, North Carolina, with American spelling, US dollars, US phone numbers and local details.
- Status and maintenance times now show on a 12-hour clock in Eastern time, and dates use the US format.

## [1.0.1] - 2026-11-05

### Changed

- The guide, README and changelog use American spelling. The template itself is unchanged.

## [1.0.0] - 2026-10-20

### Added

- Nine complete HTML pages for an observability platform, including the service console, pricing, engineering guides, reliability and contact.
- Fourteen service illustrations, trace and service-map artwork, team portraits and social artwork.
- Saved service watchlists, per-service alert budgets and usage estimates with storage fallbacks.
- A trace waterfall dialog for every workbench trace, with spans across services, the slow or failed span marked
  and attributes for the selected span.
- Current component status, 90-day uptime bars and a dated incident history on the reliability page.
- Rolling maintenance windows, accessible interaction patterns and full documentation.
