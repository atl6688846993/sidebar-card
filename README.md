# Sidebar Card for Home Assistant

This repository is our maintained fork of [`Bobsilvio/sidebar-card`](https://github.com/Bobsilvio/sidebar-card), which itself builds on the original sidebar-card work. Credit and thanks remain with Bobsilvio and prior contributors.

This fork keeps the same runtime card name so existing dashboards can continue using:

```yaml
type: custom:sidebar-card
```

## What Changed In This Fork

- Added `topCard`, a Lovelace card slot that mirrors the existing `bottomCard` behavior.
- Added `topCardLocation` with `above` and `below` options to place `topCard` around the displayed clock.
- Added `firstBar`, a second clock-adjacent Lovelace card slot. When both slots are configured, `firstBar` renders on the side opposite `topCard`.
- Kept `bottomCard` behavior unchanged.
- Kept the JavaScript bundle name as `sidebar-card.js`.
- Converted plugin-facing language and documentation to English only.
- Fixed active menu highlighting on fresh page loads, including direct dashboard URLs such as `/downstairs-panel/0`.

## Upstream And License

- Fork source: [`Bobsilvio/sidebar-card`](https://github.com/Bobsilvio/sidebar-card)
- This fork: [`atl6688846993/sidebar-card`](https://github.com/atl6688846993/sidebar-card)
- License: MIT, preserved from upstream.

## Features

- Custom sidebar and header layout for Home Assistant dashboards.
- Responsive sidebar width for mobile, tablet, and desktop breakpoints.
- Optional analog clock, digital clock, date, title, and custom template area.
- Menu styles: `list`, `wide`, `buttons`, and `grid`.
- Conditional menu items.
- Per-item colors and icons.
- Optional hiding of the default Home Assistant sidebar and top menu.
- Lovelace card slots in the sidebar and header.
- Admin-only graphical editor.

## HACS Install Or Update

Use this if you are moving from the upstream `Bobsilvio/sidebar-card` install to this fork.

1. In Home Assistant, open **HACS**.
2. Go to **Frontend** or **Plugins**, depending on your HACS version.
3. Open the currently installed **Sidebar Card**.
4. If HACS allows changing the repository source, update it to:

```text
https://github.com/atl6688846993/sidebar-card
```

5. If HACS does not allow changing the source directly, remove the existing Sidebar Card from HACS.
6. In HACS, open the three-dot menu and choose **Custom repositories**.
7. Add this repository:

```text
https://github.com/atl6688846993/sidebar-card
```

8. Set the category to **Dashboard** or **Plugin**, depending on the label shown by your HACS version.
9. Install **Sidebar Card** from the new custom repository.
10. Restart Home Assistant or reload frontend resources if prompted.
11. Clear browser cache, or use a hard refresh, so Home Assistant loads the new `sidebar-card.js`.

Your existing dashboard configuration should not need to change if it already uses `custom:sidebar-card`.

## Manual Install

Copy the built file:

```text
dist/sidebar-card.js
```

to:

```text
/config/www/sidebar-card.js
```

Then add or keep this dashboard resource:

```yaml
url: /local/sidebar-card.js
type: module
```

## Basic Setup

Add sidebar and/or header config to your dashboard YAML:

```yaml
sidebar:
  enabled: true
  width:
    mobile: 0
    tablet: 16
    desktop: 18
  clock: true
  date: true

header:
  enabled: true
  sticky: true
  height: 72
```

## Top Card

`topCard` accepts the same Lovelace card configuration style as `bottomCard`.

Place `topCard` above the clock:

```yaml
sidebar:
  enabled: true
  clock: true
  topCardLocation: above
  topCard:
    type: markdown
    content: "Good morning"
```

Place `topCard` below the clock:

```yaml
sidebar:
  enabled: true
  digitalClock: true
  topCardLocation: below
  topCard:
    type: custom:mushroom-template-card
    primary: "Today"
    secondary: "{{ now().strftime('%A') }}"
```

If `topCardLocation` is omitted or invalid, the plugin uses `below`.

## Two Top Bars

Existing `topCard` configuration remains supported without changes. Add `firstBar` to populate the opposite side of the clock:

```yaml
sidebar:
  enabled: true
  clock: true
  topCardLocation: below
  topCard:
    type: markdown
    content: "Below the clock"
  firstBar:
    type: markdown
    content: "Above the clock"
```

With both slots configured, `topCard` stays at the selected `topCardLocation` and `firstBar` uses the other position. If only `firstBar` is configured, it appears above the clock.

## Sidebar Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | boolean | `true` | Enables the custom sidebar. |
| `debug` | boolean | `false` | Enables debug console logging. |
| `title` | string | none | Optional sidebar title. |
| `clock` | boolean | `false` | Shows the analog clock. |
| `digitalClock` | boolean | `false` | Shows the digital clock. |
| `digitalClockWithSeconds` | boolean | `false` | Shows seconds in the digital clock. |
| `twelveHourVersion` | boolean | `false` | Uses 12-hour time. |
| `period` | boolean | `false` | Shows AM/PM when using 12-hour time. |
| `date` | boolean | `true` | Shows the date. |
| `dateFormat` | string | `DD MMMM` | Date display format. |
| `updateMenu` | boolean | `true` | Highlights the active menu item. |
| `hideHassSidebar` | boolean | `false` | Hides the default Home Assistant sidebar. |
| `hideTopMenu` | boolean | `false` | Hides the default Home Assistant top menu. |
| `showTopMenuOnMobile` | boolean | `true` | Shows the top menu on mobile when `hideTopMenu` is enabled. |
| `width` | number or object | `18` | Sidebar width percentage or responsive width config. |
| `breakpoints.mobile` | number | `767` | Mobile max-width breakpoint. |
| `breakpoints.tablet` | number | `1024` | Tablet max-width breakpoint. |
| `hideOnPath` | list | none | Dashboard paths where the sidebar hides. |
| `menuStyle` | string | `list` | `list`, `wide`, `buttons`, or `grid`. |
| `showLabel` | boolean | `true` | Shows menu labels. |
| `template` | template | none | HTML rendered above the menu. |
| `topCard` | Lovelace card | none | Card shown near the clock. |
| `topCardLocation` | string | `below` | `above` or `below`. |
| `firstBar` | Lovelace card | none | Second clock-adjacent card. It occupies the position opposite `topCard`; above the clock when used alone. |
| `bottomCard` | Lovelace card | none | Card shown at the bottom of the sidebar. |

## Menu Item Example

```yaml
sidebar:
  sidebarMenu:
    - action: navigate
      navigation_path: "/lovelace/home"
      name: "Home"
      icon: mdi:home
      state: light.living_room
      background_color: "var(--blue)"
      icon_color: "#000"
      text_color: "#000"
```

Supported menu actions:

| Action | Description |
| --- | --- |
| `navigate` | Navigate to a Lovelace view. |
| `more-info` | Open an entity dialog. |
| `toggle` | Toggle an entity. |
| `call-service` | Call a Home Assistant service. |
| `service-js` | Execute JavaScript. |
| `url` | Open a URL. |
| `toggle-sidebar` | Toggle the default Home Assistant sidebar. |
| `toggle-topmenu` | Toggle the default Home Assistant top menu. |

## Header Card Slots

The header supports Lovelace card slots:

```yaml
header:
  enabled: true
  leftCard:
    type: markdown
    content: "Left"
  centerCard:
    type: markdown
    content: "Center"
  rightCard:
    type: markdown
    content: "Right"
```

## Development

Install dependencies:

```bash
npm install
```

Build the plugin:

```bash
npm run build
```

The compiled bundle is written to:

```text
dist/sidebar-card.js
```
