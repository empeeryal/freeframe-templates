# Changelog

All notable changes to the Wag template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-13

### Added

- Initial release: a nine-page site for Scruff & Suds Dog Club, a fictional dog grooming salon, daycare and
  boarding club in Ogden, Utah: Home, Grooming, Daycare & boarding, Book a visit, Team, New clients, Before and
  after, Contact and a 404 page.
- Today at daycare: open-now status in Mountain time, the drop-off window and spots left in each of five play
  groups, stable for each date.
- Grooming price estimator by size, coat type, service and add-ons, with the total and the time at the salon.
  Choices are saved in localStorage and in the address (`?size=`, `?coat=`, `?service=`, `?add=`).
- Daycare package finder (day pass, punch cards, monthly unlimited, with a second-dog discount) and a play group
  finder by weight, age and play style.
- Boarding calculator with three room types, up to three dogs, daycare play and holiday peak nights worked out for
  any year (winter holidays, Thanksgiving, Easter, Memorial Day, Fourth of July, Pioneer Day, Labor Day), with
  minimum stays, the coming peaks and links that carry a stay to the booking (`?in=`, `?nights=`, `?out=`,
  `?dogs=`, `?room=`, `?play=`).
- Four-step booking for grooms, daycare, boarding and temperament evaluations, with times computed from the hours,
  holidays and early closings, a vaccine expiry check against the last day of the visit, a draft saved on the
  device that can be continued or discarded, and a confirmation with a reference and next steps.
- My dogs: up to six dogs saved on the device with their vaccine dates, to fill the booking in one click.
- Team page with who's in today and a team filter (`?team=`); new-client page with the evaluation, a vaccine date
  checker and a filterable FAQ (`?topic=`).
- Before-and-after gallery with a keyboard-friendly wipe slider and a coat filter (`?coat=`).
- Contact page with the week's hours, today marked, coming closures (holidays by rule, Sunday holidays observed on
  Monday) and a validated contact form (`?topic=`).
- Hand-drawn SVG dogs of thirty breeds from one drawing function, a social image, favicon, accessible mobile menu,
  skip link, back-to-top button, reduced-motion-aware reveals, and `?now=` to preview any date and time.
