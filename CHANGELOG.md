# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-18

### Added

- Spotty Energie integration: Austrian day-ahead spot prices (aWATTar Austria market data, EPEX Spot) as a `Spot price Austria` device with five EUR/kWh sensors (current, next, lowest, highest, average today).
- Configuration of the supplier supplement, the VAT and the cheap price threshold.
- Scene triggers `cheap_price_started` and `negative_price_started`, scene action `refresh_prices`, dashboard widget `spot_prices`, and a "Test the price service" button.
- Manifest texts and documentation in English, French, German and Spanish; countries limited to Austria (`AT`), cloud transport.
- Gladys SDK checked: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.

### Removed

- The template's demo devices, Open-Meteo driver, scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-spotty-energie/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-spotty-energie/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-spotty-energie/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-spotty-energie/releases/tag/v1.1.0
