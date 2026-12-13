# Changelog

All notable changes to the Rafter template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-13

### Added

- Initial release: a ten-page site for Vossberg Roof & Air, a fictional family-owned roofing, heating and cooling
  contractor in Rockford, Illinois: Home, Roofing, Heating & cooling, Maintenance plans, Financing, Schedule
  service, Projects & reviews, About, Service area & contact and a 404 page.
- 24/7 emergency banner on every page with "a tech can be there by …", worked out from the current Central time,
  the dispatch rules (day crew, Saturday crew, on-call tech) and holidays, rounded up to the quarter hour.
- Roof replacement estimator: footprint (600 to 6,000 sq ft), pitch, material, stories and layers to tear off give
  a dollar range with a line-by-line breakdown. Choices are saved in localStorage and read from the address
  (`?sqft=`, `?pitch=`, `?material=`, `?stories=`, `?layers=`). A four-material comparison table loads a material
  into the estimator.
- Storm damage checklist with three levels of advice, kept on the device.
- Heating and cooling: a repair-or-replace helper built on the $5,000 rule, an efficiency savings calculator
  (SEER2 and AFUE) and a table of general price estimates.
- Three maintenance plan tiers with every visit for the next 12 months dated by rule and moved to the next business
  day around holidays (`?plan=`).
- Monthly payment calculator with every term compared (`?amount=`, `?term=`).
- Four-step service request: service and urgency, address with a service area ZIP check, arrival windows built from
  today's date and time, photo file names, and contact details. The draft is saved as you go and can be restored or
  discarded; the confirmation shows a reference and what happens next. `?service=`, `?urgency=`, `?zip=` and
  `?plan=` prefill it.
- ZIP code lookup with a core and an outer area, an area map and ZIP lists. The last ZIP checked is remembered.
- Ten projects drawn as front elevations from data, with a type filter (`?type=`) and ten reviews; dates roll forward
  with the calendar.
- This season's message on the home page, office open-now status, an hours table, emergency dispatch times and
  upcoming closures, with holidays worked out for any year. `?now=` previews any date and time.
- Blueprint-style SVG artwork for every service, the home and page heroes, projects and six crew portraits, plus a
  favicon and social image.
- Accessible mobile menu, skip link, back-to-top button and scroll reveals that respect reduced motion.
