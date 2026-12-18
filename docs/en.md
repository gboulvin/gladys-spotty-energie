# Spotty Energie

Austrian spot electricity prices (EPEX Spot) as a Gladys device, scene triggers and a dashboard widget.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Spotty Energie** and click **Install**.
3. Wait for the container to start.

## Setup

Open the **Configuration** tab. The prices come from the public aWATTar Austria market data, no account or key needed. Spotty Energie publishes no API of its own, so enter your own **supplement** (ct/kWh, net) and **VAT** (20 % in Austria) to turn the market price into your tariff, and the **cheap price threshold** (ct/kWh).

## Device

The **Spot price Austria** device has five sensors in EUR/kWh: current price, next price, lowest, highest and average price today. It refreshes every minute.

## Scenes and dashboards

**Triggers**: _Cheap price started_ (price at or under your threshold) and _Negative price started_, with the price, the slot start and the level as variables.

**Action**: _Refresh the prices_, which returns the current price and the cheapest upcoming price and slot start.

**Widget**: _Spot prices_ shows the current and next price, a chart, the price level, the cheapest upcoming slot and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-spotty-energie/issues).
