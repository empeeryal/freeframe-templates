# Changelog

All notable changes to the Roast template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.11] - 2026-12-09

### Fixed

- US spelling on the wholesale page: the link to the inquiry form is now `wholesale.html#inquiry` (it was
  `#enquiry`), on the wholesale and contact pages, and the form heading's id is `inquiry-title`. If your own links
  use the old anchor, update them. The page looks and works the same.

## [1.0.10] - 2026-12-08

### Fixed

- On tablets and wider screens, the message under the footer's Monday letter sign-up (for example, an email address
  that doesn't look right) now shows below the email field and the Sign up button, instead of squeezing between
  them and shrinking the field.

## [1.0.9] - 2026-11-19

### Fixed

- Pressing Place order while the card's expiry date is wrong no longer loses the click when that field's message
  appears: the form now checks every field at once. After you go to another page and press Back, the bag size
  and quantity on a coffee page, the brew guide and the wholesale estimate now match the figures shown.

## [1.0.8] - 2026-11-12

### Fixed

- The brew guide page no longer stops working when its address ends in a broken #link: it opens the first guide, and the cart button still shows how many items are in your cart.
- The "View cart" button in the added-to-cart message is now read out by screen readers as "View cart", instead of taking the header cart button's label.

## [1.0.7] - 2026-11-07

### Changed

- Bag sizes are now in ounces and pounds, with temperatures in Fahrenheit.
- American wording throughout, including US terms for checkboxes, business days, schedules and units.

## [1.0.6] - 2026-11-05

### Changed

- The sample copy uses American spelling, as the template is set in the US.

## [1.0.5] - 2026-11-05

### Changed

- The guide, README and changelog use American spelling. The template itself is unchanged.

## [1.0.4] - 2026-11-04

### Fixed

- A change you make is kept for the visit when the browser can't save it, for example when its storage is full, instead of going back to the old value.

## [1.0.3] - 2026-10-23

### Fixed

- The checkout, subscription, wholesale, contact and newsletter confirmations no longer say the shop is a demo
  and nothing was sent. The checkout confirms the order with an order number like FC-7K2Q (instead of five
  digits; the contact form's order-number field and placeholder follow), says a confirmation email is on its
  way and that the coffee is roasted on Monday and shipped on Tuesday. The subscription, wholesale and contact
  confirmations show a reference and say what happens next; the newsletter asks subscribers to look out for a
  confirmation email. The "demo" labels on the checkout (eyebrow, banner, "Place order" button) and the footer
  line are replaced with shop copy, the checkout banner says payments are in test mode and keeps the test card
  number, and the subscription terms checkbox no longer mentions a demo shop. `DOCS.md` and `template.json`
  describe the new wording.

## [1.0.2] - 2026-10-19

### Fixed

- The home page's coffee artwork links and the product photo buttons are no longer named by text that leaves out the words on the artwork (WCAG 2.5.3).

## [1.0.1] - 2026-10-16

### Fixed

- The cart now works when the browser blocks localStorage (in a sandboxed iframe, like the
  freeframe.dev demo, or with strict privacy settings): the state is kept in memory for the page view.
  Before, adding a coffee left the badge at 0 and the cart empty.

## [1.0.0] - 2026-10-10

### Added

- Initial release with 10 pages: Home, Shop, Product, Subscribe, Checkout, Brew guides, Wholesale,
  Our sourcing, Contact & FAQ, 404.
- Shop filters for roast, origin and process, with sort, live count and shareable URLs
- Product pages with bag sizes, grinds, tasting profile and a brew recipe per coffee
- Subscription builder with price per cup, monthly estimate and next delivery dates
- Cart drawer with quantities, free-shipping progress and a focus trap
- Cart and plan saved in localStorage, validated and repaired on every read
- Three-step checkout with inline validation and card formatting (demo only)
- Brew guides in accessible tabs with a recipe scaler
- Wholesale volume estimator and inquiry form
- Coffee bags and beans drawn in SVG from the product data
- Accessible mobile menu, skip link, reduced-motion support and scroll reveals
- Full documentation in `DOCS.md`.
