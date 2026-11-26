# MMM-Powerplant

Versie 4.4.0 toont zonneproductie, woningverbruik en netafname of teruglevering in een huis op je MagicMirror². Je kunt er een HomeWizard-watermeter, gasverbruik, Mitsubishi-airco’s en een externe laadpaalbron bij tonen. De interface ondersteunt Nederlands, Engels, Duits en Frans.

## Installeren

Gebruik MagicMirror² met Node.js 22 of hoger. Open de installatiemap van MagicMirror en voer uit:

```sh
cd modules
git clone https://github.com/smartthinks/MMM-PowerPlant.git MMM-Powerplant
```

De lokale map heet precies `MMM-Powerplant`. Voeg het volgende object toe aan de bestaande lijst `modules` in `config/config.js`. Vul bij de meters je eigen lokale IPv4-adres in. Een leeg veld schakelt het uitlezen van die meter uit.

```js
{
  module: "MMM-Powerplant",
  position: "middle_center",
  config: {
    P1_IP: "",
    WM_IP: "",
    solarSource: "auto",
    width: 760
  }
}
```

Herstart MagicMirror. Voor volgende updates voer je in de modulemap `git pull --ff-only` uit en herstart je MagicMirror.

**Overstappen vanaf de testversie.** Installeer de nieuwe map naast je bestaande installatie. Pas de modulenaam in je bestaande configuratie en de selector in je eigen CSS aan naar `MMM-Powerplant`. Gebruik één actieve modulevermelding. Vul meteradressen en locatie zelf in als je eerder de ingebouwde waarden gebruikte. Controleer voor airco’s je lokale Mitsubishi-configuratie. De bestaande bestanden met dagtotalen en privé-instellingen worden hergebruikt.

## Databronnen

| Bron | Instellen | Weergave |
| --- | --- | --- |
| HomeWizard P1 | Zet de lokale API aan en vul `P1_IP` in. | Netvermogen, afname en teruglevering per kalenderdag en gasverbruik als de meter dit levert. |
| HomeWizard Watermeter | Zet de lokale API aan en vul `WM_IP` in. | Waterstroom en meterstand in de uitgebreide weergave. |
| GoodWe | `solarSource: "auto"` zoekt bij het starten naar de module met de naam uit `solarModuleName`. Anders kiest Powerplant de eigen SEMS+-verbinding. | Zonnevermogen en beschikbare opbrengstgegevens. |
| Mitsubishi WF-RAC | Zet je binnenunits in het lokale bestand hieronder. | Bedrijfsstand, ingestelde temperatuur en luchtstroom bij verwarmen of koelen. |
| Laadpaal of accu | Laat een externe bron de laadstatus of het gemeten accudagtotaal doorgeven. | Laadvermogen of accutotaal zodra die gegevens beschikbaar zijn. |

Voor de eigen SEMS+-verbinding leest de server `~/.config/magicmirror/goodwe.json` van het account dat MagicMirror uitvoert. De benodigde velden zijn `username`, `password` en `powerstationId`. Bewaar hun waarden lokaal. De server ondersteunt ook `GOODWE_USERNAME`, `GOODWE_PASSWORD`, `GOODWE_POWERSTATION_ID` en een afwijkend bestand via `GOODWE_CREDENTIALS_FILE`.

De standaardnaam van de GoodWe-bronmodule is `MMM-Goodwe-SemsPortal-V3`. Gebruik je de testversie daarvan, vul dan de geïnstalleerde naam in bij `solarModuleName`. Met `solarSource: "sems"` kies je de eigen verbinding expliciet. Met `"goodweModule"` kies je de bronmodule.

De lokale aircoconfiguratie staat in `~/.config/magicmirror/mitsubishi.json`. Gebruik een object met een lijst `units`. Per unit zijn `id`, `name`, `host` en `airconId` nodig. Gebruik voor `host` het privé-IPv4-adres van de unit en voor `airconId` de twaalf hexadecimale tekens van het apparaat. De vaste kamer-ID’s bepalen de positie in het huis: `woonkamer`, `slaapkamer-voor` en `slaapkamer-achter`. Met `heatpumpEnabled: false` schakel je het uitlezen uit.

## Locatie, daglicht en sneeuw

Definieer boven `let config = {` in de hoofdconfig één constante met je eigen coördinaten. Hieronder staat Londen als voorbeeld.

```js
const locatie = { latitude: 51.5074, longitude: -0.1278 };
```

Voeg `locatie,` toe aan het hoofdobject `config`. Powerplant leest dit voor daglicht en sneeuw. Andere modules kunnen `locatie.latitude` en `locatie.longitude` gebruiken. De standaardinstelling `daylightSource: "weather"` gebruikt zonsopkomst en zonsondergang van de weermodule. Bij ontbrekende weergegevens gebruikt Powerplant de ingestelde locatie of de lokale klok.

De sneeuwlaag volgt de geschatte sneeuwdiepte van Open-Meteo. Ze verschijnt boven 1 mm en verdwijnt bij 0 mm. Powerplant bewaart de laatst ontvangen toestand per locatie. Met `showSnow: false` schakel je zowel de sneeuwlaag als de aanvragen uit.

## Weergave en feestdagen

| Instelling | Standaard | Werking |
| --- | --- | --- |
| `showAnimation` / `showExtraData` | `true` / `false` | Huis met energiestromen. Extra gegevens voegen het overzicht onder het huis toe. |
| `showIndoorUnits` / `showHeatpumpStatus` | Beide `true` | Binnenunits en hun status. Bij actieve units toont het label de stand en ingestelde temperatuur. |
| `showGridImportToday` / `showGridExportToday` | Beide `true` | Afname en teruglevering sinds middernacht. De terugleverballon verschijnt na de eerste gemeten teruglevering. |
| `showChristmas` | `true` | Groene kerstboom met twinkellichtjes, arrenslee en neonbord. |
| `christmasStart` / `christmasEnd` | `"06-12"` / `"06-01"` | Jaarlijks vanaf 6 december tot en met 5 januari. |
| `fireworks` | `{ start: "31-12 22:00", durationMinutes: 480 }` | Jaarlijkse start op lokale tijd. Kies 1 tot 1440 minuten of gebruik een lege starttijd om de show uit te zetten. |

De dagtotalen gebruiken de tijdzone van de spiegel. Als de eerste meting pas na middernacht binnenkomt, vermeldt de tooltip dat een deel van de dag ontbreekt. De ballon toont de gemeten waarde met eenheid.

De [Engelse handleiding](README.md) bevat alle weergaveschakelaars, de externe meldingen, de berekening van het woningverbruik en hulp bij ontbrekende meetwaarden.
