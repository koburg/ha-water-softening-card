---
description: 'Installation and configuration for HA Water Softening System Card'
---

## HA Water Softening System Card

A custom Home Assistant dashboard card showing a transparent salt container and configurable entity rows. The illustration is an original, generic design; it is not an exact representation of a particular model.

![Preview of the water softening system card with example values](preview.png)

The card is read-only. Selecting a row opens Home Assistant's more-info dialog, where supported entities can be controlled. No automation or entity is created or modified by the card itself.

## Marketplace installation

The card is published in the [ha-water-softening-card repository](https://github.com/koburg/ha-water-softening-card).

1. In Home Assistant 2026.11 or later, go to **Settings > Marketplace** and select **Add from link**.
2. Connect GitHub if prompted, add `https://github.com/koburg/ha-water-softening-card`, and choose **Dashboard** if asked for the type.
3. Open the repository in the Marketplace and select **Install**. Reload the browser afterwards.
4. Add **HA Water Softening System Card** to a dashboard and choose the entities in its visual editor.

See [Marketplace custom repositories](https://www.home-assistant.io/integrations/marketplace/#custom-repositories) and [dashboard installation](https://www.home-assistant.io/integrations/marketplace/#installing-a-repository). On older Home Assistant versions, use [HACS custom repositories](https://hacs.xyz/docs/faq/custom_repositories/).

## Manual installation

1. Copy `ha-water-softening-system-card.js` from the repository root to the `www` directory in the Home Assistant configuration directory.
2. Register `/local/ha-water-softening-system-card.js` as a JavaScript module under **Settings > Dashboards > Resources**. See [Register resources](https://contributors.home-assistant.io/frontend/custom-ui/resources/#register-it).
3. If the `www` directory was just created, restart Home Assistant. Reload the browser after registering or updating the resource. See [Serve the file](https://contributors.home-assistant.io/frontend/custom-ui/resources/#serve-the-file).
4. Add a manual card to a dashboard and configure it as shown below. See [Custom cards](https://contributors.home-assistant.io/frontend/custom-ui/card/#a-first-card).

## Visual configuration

Edit the dashboard, add **HA Water Softening System Card**, and select the percentage sensor under **Salt tilbage (%)**. Use **Øvrige entiteter** to add, remove, and reorder any other entities, and optionally set the title. The entity selectors can search all domains. See [Home Assistant's card editor documentation](https://contributors.home-assistant.io/frontend/custom-ui/card-editor/#a-visual-editor-of-your-own).

Set **Antal kolonner** to one or two for the entity list. The default is two; on screens up to 430 pixels wide the list always uses one column.

Choose **Grey**, **Dark**, **Full Dark**, or **System (følg Home Assistant-tema)** under **Tema**. Existing cards use Grey by default. System uses Home Assistant's active theme colors, including light/dark mode and custom themes. All themes show the salt level as a solid color inside the rounded container, with an opaque lid that hides the tank edge beneath it.

Edit each row's **Navn for ...** field to change its displayed name on this card; leave it empty to use the entity's Home Assistant name. Existing YAML row names and `secondary_info` settings remain attached to their rows when selecting or reordering entities. `secondary_info` can be changed in the YAML editor. Duplicate rows for the same entity have separate name fields and are kept together; removing that entity removes all its rows.

## YAML configuration

Replace the placeholders with entity IDs from your own Home Assistant installation. The `entity` at the top is the salt percentage used for the illustration; add any other entities under `entities`. The example is a template and is not usable until the placeholders have been replaced.

```yaml
type: custom:ha-water-softening-system-card
title: Blødgøringsanlæg
entity: YOUR_SALT_PERCENTAGE_ENTITY
columns: 2
theme: grey
entities:
  - entity: YOUR_DISTANCE_ENTITY
    name: Afstand til salt
  - entity: YOUR_OTHER_SALT_PERCENTAGE_ENTITY
    name: Alternativ saltmåling
    secondary_info: last_changed
  - entity: YOUR_MAX_DISTANCE_HELPER
    name: Maksimal afstand
    secondary_info: last_changed
  - entity: YOUR_MAX_DISTANCE_VARIABLE
    name: Gemt maksimal afstand
  - entity: YOUR_SALT_CONSUMPTION_SENSOR
    name: Saltforbrug
    secondary_info: last_changed
  - entity: YOUR_SALT_MEMORY_HELPER
    name: Saltforbrug hukommelse
    secondary_info: last_changed
  - entity: YOUR_OLD_SALT_MEMORY_HELPER
    name: Tidligere saltforbrug
    secondary_info: last_changed
  - entity: YOUR_SALT_PRICE_VARIABLE
    name: Saltpris
    secondary_info: last_changed
  - entity: YOUR_SALT_MEMORY_VARIABLE
    name: Saltforbrug variabel
    secondary_info: last_changed
  - entity: YOUR_OLD_SALT_MEMORY_VARIABLE
    name: Tidligere saltforbrug variabel
    secondary_info: last_changed
  - entity: YOUR_SALT_TEST_SENSOR
    name: Saltprocent test
  - entity: YOUR_TEMPERATURE_SENSOR
    name: Temperatur
  - entity: YOUR_SEVEN_DAY_CHANGE_SENSOR
    name: Ændring over 7 dage
```

`title`, `columns`, `theme`, and `entities` are optional. Set `columns` to `1` or `2` (default: `2`) and `theme` to `grey`, `dark`, `full-dark`, or `system` (default: `grey`). The `system` theme follows Home Assistant's active theme. Rows may be entity ID strings or objects with `entity`, optional `name`, and optional `secondary_info: last_changed`. Add as many rows as needed, including consumption, price, temperature, calibration, and memory entities. All rows open their respective more-info dialog.

The main entity must return a numeric percentage from 0 to 100. Missing, unknown, unavailable, non-numeric, and out-of-range values are displayed as unavailable rather than an empty or full tank. An unavailable row displays its Home Assistant state; a missing row is marked as not found.

The card does not convert distance to a percentage or select between different sensors. Choose the percentage sensor that matches your calibration, and show other readings as separate rows.

## Publishing to the Marketplace catalog

Adding the public repository from a link allows installation before it appears in the shared catalog. To make it searchable for everyone, the repository owner must satisfy the [catalog requirements](https://contributors.home-assistant.io/marketplace/guides/catalog/#before-you-open-the-pull-request) and submit it for review. The repository needs a description, topics, issues, a recognized open-source license, a passing HACS validation action, and a published release.

## Releases

Changes pushed to `main` are tested and published automatically as GitHub releases. The first version is `1.0.0`; later releases advance as `1.1.0`, `1.2.0`, through `1.9.0`, then `2.0.0`. A rerun for an already released commit does not create another version. Unsupported existing release formats cause the workflow to fail rather than guess a version.

## Tests

Run `node --test tests/*.test.cjs` from the repository root.
