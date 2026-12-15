# Changelog

All notable changes to the Hearth template (HTML + Tailwind CSS) are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the template uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.10] - 2026-12-14

### Fixed

- After you change the dates on a rooms page link that already had dates in it (from a room card or the home page),
  go to another page and press Back, the dates, guests, dogs and room now match the prices and the inquiry summary
  beside them. The home page "Check a stay" form starts empty again after Back or a reload.
- When the room you picked is booked and you choose "any room", the inquiry summary below now says "Any room"
  instead of still naming the booked room and its price.
- The status no longer says "Morning at the Hart" on a Monday afternoon before the bar opens: it says "Afternoon at
  the Hart". From May to September, when the fire isn't lit, the open status reads "The doors are open" instead of
  "The fire's lit" (new `FIRE_MONTHS` setting).
- The food page opens on the dinner menu on Mondays, when there is no lunch, and the dinner menu lists Sunday supper
  hours too.
- The next event on the home page reads "Thursday, Dec 17, 8pm", with a comma after the weekday.
- The food, trails and events pages have a heading for their menus, trail list and events list, so screen reader
  headings no longer jump from the page title to the cards.
- Guest book names and towns that other templates already used are replaced, and an FAQ question says
  "cater to allergies".
- `DOCS.md` names the current version and describes the new settings.

## [1.0.9] - 2026-12-09

### Fixed

- US spelling in the booking inquiry on the rooms page: the form is `rooms.html#inquiry` (it was `#enquiry`), with
  the ids `inquiry-title`, `inquiry-success` and `inquiry-name` and so on, and the room buttons use
  `data-inquire` (it was `data-enquire`). If your own links point at the old anchor, update them. The helper that
  works out the time at the inn is now `nowLocal()` (it was `nowLondon()`, though it always used Eastern time).
  The page looks and works the same, and a half-written inquiry saved in the browser is kept.

## [1.0.8] - 2026-11-19

### Fixed

- After you go to another page and press Back, the gift certificate preview, total and mailing fields on the
  vouchers page now match the choices and words the browser puts back. Pressing a form's send button while a
  field above it shows a message no longer misses the click: the message used to push the button out from under
  the pointer.

## [1.0.6] - 2026-11-05

### Changed

- Set in Woodstock, Vermont, with American spelling, US dollars, US phone numbers and local details.
- The Fallow Hart is now a New England country inn with a tavern, in Eastern time, with US dates, Vermont trails in
  miles and feet, and a redrawn trail map. Seasons follow Vermont (high season July to October), and prices show as
  before tax.
- Gift vouchers are now gift certificates that don't expire, sent by mail or email. Dogs stay in the snug and at the
  porch tables rather than the tavern, and service animals are welcome everywhere.

## [1.0.5] - 2026-11-05

### Changed

- The guide, README and changelog use American spelling. The template itself is unchanged.

## [1.0.4] - 2026-11-04

### Fixed

- A change you make is kept for the visit when the browser can't save it, for example when its storage is full, instead of going back to the old value.

## [1.0.3] - 2026-10-23

### Fixed

- The room inquiry, gift voucher, contact and newsletter confirmations no longer tell guests the form is a demo
  and nothing was sent. The inquiry and contact panels confirm the message reached the inn, promise a reply
  within a day (as the pages already say) and show a reference like FH-7K2Q; the voucher panel confirms the
  order with a reference and says how the voucher will arrive; the newsletter panel asks subscribers to look
  out for a confirmation email. `DOCS.md` describes the reference, and its version line now reads 1.0.3.

## [1.0.2] - 2026-10-19

### Fixed

- The logo link's accessible name now includes its visible text (WCAG 2.5.3).

## [1.0.1] - 2026-10-17

### Fixed

- Seasonal one-off events (lantern walk, bonfire, wreath workshop, carols, ceilidh, wassail, Burns Night, beer
  festival) come back a year later once they have passed while `KEEP_DEMO_CURRENT` is `true`, on the same date or,
  with `sameWeekday: true`, the same weekday, so the events list never runs out of specials.

## [1.0.0] - 2026-10-17

### Added

- Eight pages for The Fallow Hart, a fictional inn with rooms in Kirkby Malham, Yorkshire Dales: home, rooms
  and prices, food and drink, walks from the door, dogs and good to know, what's on, gift vouchers, contact and
  getting here, plus a 404 page.
- "Fire's lit" status, today's bar, kitchen and breakfast hours, and the next event, all worked out from the
  opening hours in UK time (Europe/London).
- Stay checker with date, guest and dog validation, a Saturday two-night minimum, seasonal nightly rates priced
  night by night, a dog fee, demo availability and a booking inquiry form.
- Booking inquiry draft (dates, guests, dogs, room and contact details) saved in the browser, validated on every
  read and kept in memory when storage is blocked.
- Menus for breakfast, lunch, dinner and Sunday roast in accessible tabs, with a vegetarian, vegan and
  gluten-free filter and a chalkboard of specials for each day of the week.
- Eight walks filtered by length and difficulty (kept in the URL), an SVG route map and saved walks.
- Upcoming events from recurring rules (weekly quiz, folk sessions, supper club) and one-off dates, with a type
  filter kept in the URL.
- Gift voucher builder with a live preview, character counter, postage option and total.
- Contact form with the topic from the URL, opening hours with today highlighted, and a newsletter form.
- Woodcut-style SVG illustrations, a PNG social image, an accessible mobile menu, scroll reveals that respect
  reduced motion, a back-to-top button, and SEO and Open Graph tags on every page.
