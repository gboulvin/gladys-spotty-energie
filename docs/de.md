# Spotty Energie

Österreichische Strom-Spotpreise (EPEX Spot) als Gladys-Gerät, Szenen-Auslöser und Dashboard-Widget.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Spotty Energie** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Einrichtung

Öffnen Sie den Tab **Konfiguration**. Die Preise stammen aus den öffentlichen aWATTar-Marktdaten für Österreich, ohne Konto oder Schlüssel. Spotty Energie veröffentlicht keine eigene API: Geben Sie Ihren **Aufschlag** (ct/kWh, netto) und die **MwSt.** (20 % in Österreich) ein, um Ihren Tarif zu erhalten, sowie die **Schwelle für günstige Preise** (ct/kWh).

## Gerät

Das Gerät **Spot price Austria** hat fünf Sensoren in EUR/kWh: aktueller Preis, nächster Preis, Tagestiefst-, Tageshöchst- und Tagesdurchschnittspreis. Es wird jede Minute aktualisiert.

## Szenen und Dashboards

**Auslöser**: _Günstiger Preis erreicht_ (Preis bis zu Ihrer Schwelle) und _Negativer Preis erreicht_, mit Preis, Beginn des Zeitfensters und Preisniveau als Variablen.

**Aktion**: _Preise aktualisieren_ liefert den aktuellen Preis sowie den günstigsten kommenden Preis und dessen Beginn.

**Widget**: _Spotpreise_ zeigt aktuellen und nächsten Preis, ein Diagramm, das Preisniveau, das günstigste kommende Zeitfenster und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-spotty-energie/issues).
