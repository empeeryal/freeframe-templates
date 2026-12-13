# Changelog

All notable changes to the Steward template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this template follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-13

### Added

- Initial release: a nine-page site for Larkfield Financial Planning, a fictional fee-only financial planning
  practice on Walton Way in Augusta, Georgia: Home, Services, Fees, Planning tools, Team, Insights, Book an intro
  call, Contact and a 404 page.
- Fee calculator: investment management fees blended across four bands with an annual minimum, or a flat-fee plan
  with optional ongoing planning, showing the exact annual and quarterly amounts and the effective rate. Choices are
  saved in localStorage and in the address (`?mode=`, `?assets=`, `?plan=`, `?ongoing=`).
- Retirement savings projection with an SVG chart in future and today's dollars, a milestone table and the
  assumptions written out; a college savings goal and an emergency fund helper, all labeled as estimates.
- Three-step intro call booking: open times from office hours and holidays for the next ten business days, a
  questionnaire that matches a planner, a draft saved as you go that can be restored or discarded, and a confirmation
  with a reference. `?slot=` and `?stage=` prefill it.
- Next open intro calls on the home page and a first-90-days timeline dated from the next open call.
- Tax and enrollment dates (estimated taxes, filing and IRA deadlines, Medicare and Marketplace windows, year-end
  deadlines) worked out by rule for any year, moved past weekends and federal holidays.
- Eight dated articles with topic filters (`?topic=`) and a reading dialog (`#<article-id>`), life-stage tabs on the
  home page and a team page with drawn portraits, credentials explained and a focus filter (`?focus=`).
- Office open-now status in Eastern time on every page, an hours table and upcoming closures, with holidays worked
  out for any year. `?now=` previews any date and time.
- Fine-line SVG engravings for every service, life stage and article, the Savannah River hero, the fee bands, the
  street map and five portraits, plus a favicon and social image.
- Accessible tabs, mobile menu, skip link, back-to-top button and scroll reveals that respect reduced motion.
