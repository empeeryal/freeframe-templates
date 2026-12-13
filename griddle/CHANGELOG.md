# Changelog

All notable changes to the Griddle template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-13

### Added

- Initial release: a nine-page site for Mullet Moon, a fictional Gulf Coast food truck and caterer in Pensacola,
  Florida: Home, Find the truck, Menu, Order ahead, Catering, About, Reviews, Contact & FAQ and a 404 page.
- "Where's the truck?" status in Central time on every page, worked out from the weekly rotation (serving now,
  opening later, done for the day, next stop), with holidays worked out for any year. `?now=` previews any date
  and time.
- This week's stops on the home page and a weekly rotation with a stylized stop map (`?place=`) and `.ics`
  calendar files for every weekly stop and special event.
- Twenty special events in date order with type (`?type=`) and month filters. While `KEEP_DEMO_CURRENT` is on
  they move forward by whole weeks, so the list is always upcoming.
- A menu of twenty dishes with gluten-free, vegetarian and spicy filters (`?diet=`, `?available=1`), sold-out and
  few-left badges, two combos and an add-to-order dialog with modifiers.
- Order ahead: stops on today's and the next serving day, pickup times every 10 minutes that leave 15 minutes to
  cook, a cart saved in localStorage, tip choices, 7.5% sales tax (Florida plus Escambia County) and a
  confirmation with an order number and pickup time.
- Catering quote builder: guests, four packages, add-ons, truck on site or drop-off, extra hours, travel fees by
  ZIP code and food minimums, with an exact total and deposit. `?package=` and `?guests=` prefill it.
- Catering inquiry with a date at least 10 days out that skips closed days and the truck's own events, a draft
  saved in localStorage that can be restored or discarded, and a confirmation with a reference.
- Reviews with topic filters (`?topic=`), sorting and a rating summary; a contact form and FAQ.
- SVG artwork for the truck, every dish, the stop map, the crew and the 404 page, plus a favicon and social image.
- Accessible mobile menu, skip link, back-to-top button and scroll reveals that respect reduced motion.
