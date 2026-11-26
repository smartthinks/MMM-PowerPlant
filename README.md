# MMM-Powerplant

**1.0** · An animated energy dashboard for [MagicMirror²](https://magicmirror.builders/).

See how solar generation, grid import and export, and home consumption relate to one another. Powerplant brings these readings together in a house scene with optional heat pump, EV charger, battery and gas indicators.

English is the default language. Dutch, German and French translations are included.

[Christmas](#christmas) · [Fireworks](#fireworks) · [Nederlandse handleiding](README.nl.md)

## House view

<p align="center">
  <img src="docs/images/house-mirror.jpg" alt="Mirror field test showing the Christmas house, solar generation, grid readings and energy flows" width="760">
</p>

Photo from a mirror field test with Christmas decorations and actual meter readings. Each balloon can be switched independently from its device.

## Full dashboard

Enable `showExtraData` to add the energy summary, daily solar yield, water readings, gas meter total and source information below the house.

## Features

- HomeWizard P1: net grid import/export, gas meter readings and daily gas consumption.
- HomeWizard Watermeter: current flow and total water usage.
- GoodWe SEMS+: solar generation and daily energy yield, directly or through a compatible GoodWe module.
- Home consumption calculated from the available solar and grid measurements.
- Day, morning, evening and night scenes, using weather sunrise/sunset data or location and time.
- Mitsubishi Heavy Industries indoor-unit status with red heating waves and blue cooling waves.
- Optional EV charger and Powerwall visuals with separate status controls.
- Gas chimney with a consumption indication based on changes in gas meter readings.
- House view, full dashboard or data-only display.
- Whole-module scaling through a CSS variable.


## Requirements

- A working MagicMirror² installation using Node.js 22 or newer.
- A HomeWizard P1 meter reachable from the machine running MagicMirror, with its local API enabled.
- A GoodWe SEMS+ account and station ID for solar data, or a compatible active GoodWe module.
- Optional: a HomeWizard Watermeter with local API access.
- Optional: compatible Mitsubishi Heavy Industries WF-RAC / Smart M-Air units on the local network.
- Correct date, time and timezone on the MagicMirror machine.

HomeWizard and Mitsubishi endpoints use local private IPv4 addresses. Configure the addresses for your own installation. GoodWe SEMS+ requires an internet connection.

## Installation

From your MagicMirror installation directory, run the following commands. The destination name matters on Linux.

```sh
cd modules
git clone https://github.com/smartthinks/MMM-PowerPlant.git MMM-Powerplant
```

Add the module to the `modules` array in `config/config.js` and restart MagicMirror. To update a Git installation, run `git pull --ff-only` inside `modules/MMM-Powerplant`. No additional npm packages are required by this module.

**Upgrading from the test edition.** Change the module name and any custom CSS selectors to `MMM-Powerplant`. Keep only the new module entry active. Set your own meter addresses, location and indoor units if you used bundled defaults. If you still run the test edition of the GoodWe companion, set `solarModuleName` to its installed name. Existing private settings and daily meter histories stay in the MagicMirror service account’s configuration directory.

## Configuration

### Choosing configuration values

- Use JavaScript booleans `true` and `false` without quotes.
- Put text choices such as `"weather"` in quotes and use the spelling shown in the tables.
- Replace `YOUR_…` placeholders with your own device information.
- Omitted options use their documented defaults. Restart MagicMirror after changing configuration.

| Setting | When enabled (`true`) | When disabled (`false`) |
| --- | --- | --- |
| `showAnimation` | Show the house and animated energy lines. | Show data only. |
| `showExtraData` | Add the information below the house. | Use the compact house view. Data-only mode still shows data. |
| `showStatusDetails` | Add available source details inside the main balloons. | Keep source details hidden; normal energy readings remain. |
| `showPwall`, `showHeatpump`, `showCharger`, `showChimney` | Show the device group and its enabled indicators. | Hide that device group, including its lines and balloon. |
| `show…Status` | Allow the corresponding status balloon when its device and data are available. | Hide only the corresponding balloon or status labels. |
| `showIndoorUnits` | Show indoor-unit graphics, including units that are off. | Hide indoor-unit graphics and their room indicators. |
| `heatpumpEnabled` | Read local Mitsubishi unit status. | Stop local Mitsubishi polling; visibility is controlled separately. |
| `allowEstimatedHomePower` | Allow a home estimate using delayed SEMS readings. | Require suitable current data, except for an enabled night estimate. |
| `estimateNightHome` | Allow the P1-based estimate under the documented night conditions. | Disable that night-specific estimate. |

The outer MagicMirror `disabled` flag works differently: `disabled: true` disables the entire module.

This example covers the main module settings. Replace the uppercase placeholders with your own device information and set the coordinates for your location. Enable heat pump polling after configuring your indoor units.

```js
{
    module: "MMM-Powerplant",
    disabled: false,
    position: "middle_center",
    config: {
      // Layout
         width: 760,
         showAnimation: true,
         showExtraData: false,
         showStatusDetails: false,
      // HomeWizard meters
         P1_IP: "YOUR_P1_METER_IP_ADDRESS",
         WM_IP: "YOUR_WATER_METER_IP_ADDRESS", // use "" when no water meter is connected
      // GoodWe solar data
         solarSource: "auto",
         solarModuleName: "MMM-Goodwe-SemsPortal-V3",
         totalCapacity: 7500,
         allowEstimatedHomePower: true,
         estimateNightHome: true,
      // Daylight: replace these example coordinates
         latitude: 51.5074,
         longitude: -0.1278,
         daylightSource: "weather",
         daylightMode: "auto",
      // Devices and their energy lines
         showPwall: true,
         showHeatpump: true,
         showCharger: true,
         showChimney: true,
         showIndoorUnits: true,
      // Independent status balloons
         showSolarStatus: true,
         showGridStatus: true,
         showHomeStatus: true,
         showGasStatus: true,
         showPwallStatus: true,
         showChargerStatus: true,
         showHeatpumpStatus: true,
      // Local heat pump connection
         heatpumpEnabled: false,
         heatpumpPollSeconds: 30
    }},
```
`position` and `disabled` belong to the MagicMirror module entry, outside its `config` object. Other MagicMirror positions, such as `bottom_right` or `bottom_center`, can also be used.

### Layout and display

| Option | Default | Description |
| --- | --- | --- |
| `width` | `760` | Module width in pixels, limited to 360–1200 before CSS scaling. |
| `showAnimation` | `true` | Show the house scene. Set `false` for data only; this removes the house and its energy lines. |
| `showExtraData` | `false` | Add the dashboard information below the house. Data-only mode displays the data independently of this setting. |
| `showStatusDetails` | `false` | Add available source details, timestamps and estimate explanations inside the main status balloons. Normal values and Powerwall energy totals are independent of this option. |

### Devices and energy lines

| Option | Default | Description |
| --- | --- | --- |
| `showPwall` | `true` | Show the batteries, charge indicator, related energy line and enabled status balloon. |
| `showHeatpump` | `true` | Show the outdoor heat pump, related energy line and enabled room/status indicators. |
| `showCharger` | `true` | Show the EV charger, its energy line and enabled charging balloon. |
| `showChimney` | `true` | Show the chimney, gas-consumption plume and enabled gas balloon. |
| `showIndoorUnits` | `true` | Show indoor-unit graphics when the heat pump is visible. Units remain visible when switched off. |

These options control visibility. Hiding a device does not disable its data source. Use `heatpumpEnabled` to stop local heat pump polling.

### Status balloons

| Option | Default | Description |
| --- | --- | --- |
| `showSolarStatus` | `true` | Solar generation. Appears only when a current, valid PV reading is above 0 W. |
| `showGridStatus` | `true` | Net grid import or export. |
| `showHomeStatus` | `true` | Home consumption. |
| `showGasStatus` | `true` | Gas consumed today in m³; requires the chimney to be visible. |
| `showPwallStatus` | `true` | Powerwall status below ground, near the batteries. |
| `showChargerStatus` | `true` | EV charging status beside the garage, when current charging data is available. |
| `showHeatpumpStatus` | `true` | Heat pump power balloon when power data is available, and indoor room status labels. |

A device must be visible for its status balloon to appear. For example, `showChargerStatus: false` hides the charging balloon while leaving the charger and energy line visible. `showCharger: false` hides the complete group.

The Powerwall balloon is designed to show current charging/discharging power in **kW**, plus energy charged and delivered today in **kWh**. A live Powerwall data connection is not included: its balloon displays **“Not connected yet”**, and the battery gauge stays at a fixed 0% placeholder. It does not report measured battery energy. Tariffs, savings and energy-trading results require additional battery and tariff integrations.

### HomeWizard meters

| Option | Default / setup | Description |
| --- | --- | --- |
| `P1_IP` | Installation-specific | Local IPv4 address of the HomeWizard P1 meter. |
| `WM_IP` | Installation-specific | Local IPv4 address of the HomeWizard Watermeter; use `""` to disable water polling. |

Meters are polled every five seconds. This is the polling frequency, not necessarily the frequency at which the connected electricity or gas meter produces a new measurement.

### Solar data and home consumption

| Option | Default | Description |
| --- | --- | --- |
| `solarSource` | `"auto"` | `"auto"`, `"goodweModule"` or `"sems"`; see source selection below. |
| `solarModuleName` | `"MMM-Goodwe-SemsPortal-V3"` | Exact module name to look for when sharing GoodWe data. Set it to the name used by your compatible installed module. |
| `totalCapacity` | `7500` | Installed PV capacity in watts, used by the GoodWe helper for capacity calculations. |
| `allowEstimatedHomePower` | `false` | Allow a home-consumption estimate using delayed SEMS PV data together with P1 data. The example enables it explicitly. |
| `estimateNightHome` | `true` | Allow a P1-based home estimate when the calculated sun position is well below the horizon and PV is zero or unavailable. |

#### `solarSource`: where solar readings come from

| Value | Behaviour | When to use |
| --- | --- | --- |
| `"auto"` | Select a matching active GoodWe module at startup; otherwise connect to SEMS+ directly. | Use either available source automatically. |
| `"goodweModule"` | Read from the module named by `solarModuleName`; no standalone fallback. | Share data from an enabled, compatible GoodWe module. |
| `"sems"` | Connect to SEMS+ directly using the private GoodWe settings. | Run Powerplant without a separate GoodWe module. |

Standalone SEMS data is requested every three minutes. Actual cloud readings may be older. In `"auto"` mode, source selection happens at module startup; restart MagicMirror after enabling or disabling a separate source module.

Home consumption is calculated as **solar generation + net grid import**, subtracting battery charging power when valid battery telemetry is supplied. Export is represented by negative grid power. SEMS-based values are estimates because cloud and P1 measurements are not simultaneous. An incomplete inverter subtotal is not a complete plant measurement. With allowEstimatedHomePower explicitly enabled it may be used with fresh P1 power for an incomplete home estimate, identified in the tooltip; with estimation disabled the home value remains unavailable. An old home estimate is never carried forward alongside a new P1 reading. A complete PV sample remains usable for up to six minutes during a failed request; its timestamp is never refreshed by that failure. Without a suitable complete sample, home consumption is unavailable. Missing data is not silently replaced by zero.

EV charging and heat pump usage are already part of total home consumption; do not add them again. P1 reports the net flow across phases and cannot identify which individual appliance uses gas or electricity.

### Daylight and weather

| Option | Default / setup | Description |
| --- | --- | --- |
| `daylightSource` | `"weather"` | `"weather"`, `"position"` or `"clock"`. |
| `daylightMode` | `"auto"` | Automatic selection, or a fixed `"day"`, `"morning"`, `"evening"` or `"night"` scene. |
| `latitude` | Installation-specific | Latitude in decimal degrees, from −90 to 90. |
| `longitude` | Installation-specific | Longitude in decimal degrees, from −180 to 180. |

#### `daylightSource`: where daylight comes from

| Value | Behaviour | Requirements / fallback |
| --- | --- | --- |
| `"weather"` | Follow the existing weather module’s sunrise and sunset times. | No additional API key. Falls back to position and clock calculation when sun times are unavailable. |
| `"position"` | Calculate daylight from the sun’s position. | Correct `latitude`, `longitude` and system time; no weather module required. |
| `"clock"` | Follow fixed local hours: night 22:00–06:00, morning 06:00–09:00, day 09:00–18:00, evening 18:00–22:00. | Uses the system clock rather than seasonal sunrise/sunset times. |

#### `daylightMode`: automatic or fixed appearance

| Value | Behaviour |
| --- | --- |
| `"auto"` | Switch scenes automatically using `daylightSource`. |
| `"day"` | Keep the daytime scene. |
| `"morning"` | Keep the morning scene. |
| `"evening"` | Keep the evening scene. |
| `"night"` | Keep the nighttime scene. |

These options select the appearance of the house. A fixed scene does not fabricate solar production or replace meter readings.

With `"weather"`, Powerplant reuses today's sunrise/sunset data from an existing weather module:

- Standard MagicMirror `weather` notifications, including providers such as Pirate Weather when sunrise/sunset data is supplied.
- `MMM-OpenmapWeather`, which takes priority when both sources provide valid data for the day.

No additional weather API key or request is needed. The scene stays in day mode until sunset. Morning and evening scenes cover the hour before sunrise and after sunset. If weather sun times are unavailable, Powerplant falls back to a solar-position calculation using coordinates and the clock.

With `"position"`, daylight is determined from the calculated sun position. With `"clock"`, fixed local time ranges are used: night 22:00–06:00, morning 06:00–09:00, day 09:00–18:00 and evening 18:00–22:00.

### Shared location and snow

Define a single `locatie` object above the main MagicMirror configuration and add `locatie,` inside that configuration. Other modules can reuse the same values. The following coordinates illustrate London.

```js
const locatie = { latitude: 51.5074, longitude: -0.1278 };
```

A valid global pair overrides module coordinates for daylight and snow. With no coordinates, daylight can use weather data or the local clock. Snow uses hourly Open-Meteo snow depth at the configured location. Cover appears above 1 mm, persists during melting and clears at 0 mm. The last valid cover is cached per location. Set `showSnow: false` to disable the layer and its requests.

| Option | Default | Effect |
| --- | --- | --- |
| `transparentBackground` / `showWeatherBackground` | Both `true` | Transparent scene and weather symbol behind the roof. Weather symbols follow incoming weather notifications. |
| `showGridImportToday` / `showGridExportToday` | Both `true` | Daily P1 energy totals. The export card appears after the first measured export that day. |
| `showPwallDayTotal` | `true` | Displays a positive external battery day total received via `POWERPLANT_POWERWALL_DAY_DATA` with fields `day` (YYYY-MM-DD) and `kwh`. |

Daily grid counters persist in `~/.config/magicmirror/powerplant-grid-day.json`. If the first measurement arrives partway through the day, the tooltip explains the partial coverage.

## Christmas

The green tree with twinkling lights, rooftop sleigh and neon window sign appear from **6 December through 5 January** each year. Enter both dates as day-month. Decorations disappear at the start of `christmasEnd` in the configured mirror time zone. Set `showChristmas: false` to disable them.


## Fireworks

The default show runs from **31 December at 22:00 until 1 January at 06:00** on the mirror’s local clock. Set the annual start as `DD-MM HH:MM` and the duration to an integer from 1 to 1440 minutes. Christmas and fireworks can be enabled separately.

Copy the four seasonal settings into the module’s existing `config` block. This example shows the complete entry.

```js
{
  module: "MMM-Powerplant",
  position: "middle_center",
  config: {
    showChristmas: true,
    christmasStart: "06-12",
    christmasEnd: "06-01",
    fireworks: { start: "31-12 22:00", durationMinutes: 480 }
  }
}
```

**Try it on your mirror.** Set the fireworks start to today and a time a few minutes ahead. Set the duration to 3 minutes and restart MagicMirror before the start. To preview Christmas, set the start to today and the end to tomorrow. Restore your annual schedule afterwards. Use `fireworks: { start: "" }` to disable the fireworks.

### Gas day totals

Timezone handling is automatic. Powerplant follows the shared MagicMirror timezone or the enabled clock module’s timezone, falling back to the system timezone. No module-specific timezone configuration is required. Invalid timezone names fall back to the system timezone.

Gas readings are assigned to a day using their **meter timestamp**, interpreted in the resolved MagicMirror timezone. If no timezone is configured, the system timezone of the MagicMirror machine is used. No separate gas-meter timezone setting is needed. The day runs from local midnight to local midnight. Summer/winter time changes are handled as calendar days, which may contain 23 or 25 actual hours. MagicMirror's `timeFormat: 24` only changes time notation; it does not define the gas day.

The first day after initial setup is incomplete and shows the measured amount with a tooltip indicating partial coverage. The baseline is preserved across restarts in `~/.config/magicmirror/powerplant-gas.json`. Long interruptions, meter resets or timezone changes may start a new partial baseline. Boundary readings are interval estimates because the gas meter updates periodically.

The chimney plume indicates an observed increase in gas consumption, not an instantaneous boiler on/off signal. A repeated identical reading cannot keep the indication active indefinitely. Missing or stale P1 communication stops the plume. Gas used for cooking or hot water may also activate it.

### Heat pump connection

| Option | Default | Description |
| --- | --- | --- |
| `heatpumpEnabled` | `true` | Poll the configured Mitsubishi units. Set `false` when no compatible units are configured. |
| `heatpumpPollSeconds` | `30` | Seconds between room-status requests; minimum 20 seconds. |
| `heatpumpUnits` | Not set | Optional array of unit definitions overriding the central `mitsubishi.json` file. |

Local status uses the WF-RAC / Smart M-Air `getAirconStat` endpoint. The connection reads unit status; it does not switch units on or off or change temperatures. Heating produces red waves and cooling produces blue waves. An operating mode does not establish measured electrical power.

Configure units in `~/.config/magicmirror/mitsubishi.json` before enabling polling:

```json
{
  "units": [
    { "id": "woonkamer", "name": "Living room", "host": "YOUR_LIVING_ROOM_IP_ADDRESS", "airconId": "YOUR_LIVING_ROOM_AIRCON_ID" },
    { "id": "slaapkamer-voor", "name": "Front bedroom", "host": "YOUR_FRONT_BEDROOM_IP_ADDRESS", "airconId": "YOUR_FRONT_BEDROOM_AIRCON_ID" },
    { "id": "slaapkamer-achter", "name": "Rear bedroom", "host": "YOUR_REAR_BEDROOM_IP_ADDRESS", "airconId": "YOUR_REAR_BEDROOM_AIRCON_ID" }
  ]
}
```

Replace every `YOUR_…` placeholder with your own unit details. `host` must be the unit’s local IPv4 address; `airconId` must be its actual twelve-character hexadecimal identifier. The placeholders are instructions to fill in your settings, not working addresses or device IDs. Keep these room IDs: they select the three indoor positions in the house. Custom display names are retained. An existing central configuration is preserved during module updates.

The optional `heatpumpUnits` array uses the same object format as `units` above and takes precedence over the central file.

### Compatibility aliases

The following older spellings are accepted. Use the preferred option names in new configurations.

| Alias | Preferred option |
| --- | --- |
| `p1Ip` | `P1_IP` |
| `waterIp` | `WM_IP` |
| `Showpwall` | `showPwall` |
| `Showheatpump` | `showHeatpump` |
| `Showcharger` | `showCharger` |

For device visibility, a boolean alias takes precedence. For meter addresses, `P1_IP` and `WM_IP` take precedence over their legacy names when provided. An empty string disables polling for that meter. Avoid defining both spellings.

## GoodWe private settings

Standalone SEMS+ reads the private JSON file `~/.config/magicmirror/goodwe.json` of the account running MagicMirror. Its required string fields are `username`, `password` and `powerstationId`. Enter their values locally, outside the repository and browser configuration. Alternatively configure the service environment below.

Supported environment variables:

| Variable | Purpose |
| --- | --- |
| `GOODWE_CREDENTIALS_FILE` | Override the credentials file path. |
| `GOODWE_USERNAME` | Supply the SEMS username through the environment. |
| `GOODWE_PASSWORD` | Supply the SEMS password through the environment. Must be supplied together with the username. |
| `GOODWE_POWERSTATION_ID` | Supply or override the station ID. |

Restart MagicMirror after changing credentials or environment variables.

## EV charger and external heat pump data

Charger graphics are independent of a specific vehicle brand. A built-in Mercedes or charging-station API connection is not included. An external integration can provide MagicMirror notifications:

```js
this.sendNotification("POWERPLANT_CHARGER_DATA", {
    charging: true,
    watts: 1800
});
```

An optional external heat pump power source can send:

```js
this.sendNotification("POWERPLANT_HEATPUMP_DATA", {
    mode: "heating", // "heating", "cooling" or "off"
    watts: 1200
});
```

Local Mitsubishi room-status data takes priority over this heat pump power view. Disable local heat pump polling if an external heat pump source is to provide that view instead. External charger and heat pump power notifications expire after 90 seconds, so the integration must keep supplying current readings.

## Language and time format

Set language and time notation in the **global** MagicMirror configuration, outside the module entry:

```js
language: "en", // "en", "nl", "de", "fr"
timeFormat: 24, // 24-hour clock; use 12 for a 12-hour clock
```

English is the fallback language. Translated titles, status messages, source details and number formatting follow the selected language. Custom room names remain unchanged.

## Scaling with custom CSS

Add this to the custom stylesheet actually loaded by your MagicMirror installation:

```css
.MMM-Powerplant {
    --powerplant-scale: 0.8;
}
```

`1` is 100%, `0.8` is 80%. The house, balloons, energy lines and text scale together. Set width in the module configuration first, then apply the desired overall scale.

## Energy-flow colours

| Flow | Colour |
| --- | --- |
| Solar panels to inverter | Yellow |
| Inverter output during PV production | Green |
| Downstream consumers when grid import is needed | Red |
| Downstream consumers supplied without net import, while PV is available | Green |
| Heat pump heating / cooling air | Red / blue |

The downstream colour indicates the current net import situation; it is not a phase-by-phase energy tracing measurement. Lines animate only when the corresponding available readings or operating states support an active flow.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No P1 or water readings | Local API enabled, correct private IPv4 address and network reachability from the MagicMirror machine. |
| No solar data with `"goodweModule"` | Matching module name, compatible data format and separate module enabled. Use `"auto"` or `"sems"` for a standalone connection. |
| Missing home consumption | Current P1/PV availability and `allowEstimatedHomePower` when SEMS is the PV source. |
| No solar balloon | It is hidden at 0 W and when the PV reading is missing, stale or disabled. |
| Daylight scene does not match local daylight | Correct coordinates and system clock, valid sunrise/sunset notifications, and `daylightMode: "auto"`. |
| Device visible but no status balloon | Its `show…Status` setting, current data availability and whether the device is active. |
| Powerwall says “Not connected yet” | A live battery integration has not been provided. |
| No indoor-unit status | Central room definitions, local network access and `heatpumpEnabled`. |
| Gas tooltip indicates partial coverage | Only part of the current day has been measured; the full day baseline is unavailable. |
| Module does not scale | Correct `.MMM-Powerplant` selector, active custom stylesheet, and no conflicting CSS override. |

If PM2 manages MagicMirror, restart the process using its actual name, for example `pm2 restart mm` when the process is named `mm`.

## License

[MIT](LICENSE). Weather icon attribution is in [assets/weather/SOURCE.md](assets/weather/SOURCE.md).
