# Changelog

All notable changes to the Mulch template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-13

### Added

- Initial release: a ten-page site for Bramlett & Sons Landscape, a fictional family-run landscaping and lawn care
  company in Greensboro, North Carolina: Home, Services, Lawn plans, Free estimate, Projects, Service area, About,
  Seasonal guide & FAQ, Contact and a 404 page.
- Lawn plan pricer: lawn size from 2,000 to 43,500 square feet, weekly or every-other-week mowing and four add-ons
  (hard edging, fertilization, leaf season, aeration) give the price per visit, per month (12 equal payments) and per
  year. Choices are saved in localStorage and in the address (`?lot=`, `?freq=`, `?add=`).
- A plan calendar with mowing visits and add-on rounds for each month, with the current month marked.
- Four-step estimate builder: ZIP check against the service area, lot size, services with a live ballpark, start
  dates on the first Monday at least five business days out (skipping holidays), walk-through time and contact
  details. The draft is saved in localStorage as you go and can be restored or discarded; the confirmation shows a
  reference and what happens next. `?zip=`, `?lot=` and `?service=` prefill it.
- ZIP code lookup with three answers (weekly route with the crew day and next visit, projects only, not yet), a route
  map and the ZIP list grouped by crew day. The last ZIP checked is remembered.
- Eleven projects with before and after plans drawn from data, a type filter (`?type=`) and a detail dialog
  (`#<project-id>`).
- This season's work on the home and lawn plans pages, worked out from today's date, a month-by-month Piedmont lawn
  calendar and year wheel that open on the current month, and a FAQ with topic filters.
- Office open-now status in Eastern time on every page, an hours table and upcoming closures, with holidays
  worked out for any year. `?now=` previews any date and time.
- Planting-plan SVG artwork for each service, project, season, the company yard, the route map and eight crew
  portraits, plus a favicon and social image.
- Accessible mobile menu, skip link, back-to-top button and scroll reveals that respect reduced motion.
