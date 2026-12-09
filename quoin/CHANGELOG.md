# Changelog

## [Unreleased]

## [1.0.4] - 2026-12-09

### Fixed

- US spelling in the forms: the delivery guide on the visit page and the delivery ZIP code at checkout now send
  `zip` (it was `postcode`), and the checkout's error message id is `zip-error`. Update any rule in your form
  service that used the old name. The pages look and work the same.

## [1.0.3] - 2026-11-19

### Fixed

- After you go to another page and press Back, the search boxes and filters on the stock and care pages go back
  to what the page shows, and the price on a lot page follows the preparation the browser puts back.

## [1.0.2] - 2026-11-05

### Changed

- Set in Troy, New York, with American spelling, US dollars, US phone numbers and local details.
- The delivery guide now takes 5-digit ZIP codes (optional +4) with bands around Troy, opening days follow US federal
  holidays by rule in Eastern time, sizes and weights are in inches and pounds, and prices exclude sales tax.

## [1.0.1] - 2026-11-05

### Changed

- The guide, README and changelog use American spelling. The template itself is unchanged.

## [1.0.0] - 2026-10-20

### Added

- Ten-page architectural salvage website with sixteen individually drawn lots, each with its provenance.
- Stock filters, preparation options, a basket priced in pieces, pairs, sets and packs, and a project board.
- Reservation request checkout with collection day or delivery guide, a QN reference and a 48-hour hold.
- Contact form, delivery guide and opening days that skip bank holidays and the Christmas break.
- Material care library, illustrated yard team and complete documentation.
