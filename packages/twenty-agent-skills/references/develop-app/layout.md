# Layout

Use this reference for Twenty app views, navigation, page layouts, page layout tabs, front component registration, and settings menu items. Use `standalone-pages.md` when a page layout is meant to host a full-page custom UI.

## Views And Navigation

Views and navigation define the first-run experience. Add only the surfaces users need to understand and operate the app.

When changing views:

- Put the most common workflow first.
- Use concise names that match the data model.
- Keep list, board, and detail surfaces consistent with existing Twenty patterns.
- Avoid creating navigation entries for low-frequency admin tasks unless users need repeated access.

## Page Layouts

Page layouts should make the record's current state and next action easy to scan.

When adding layouts or tabs:

- Group related fields and components.
- Keep important record status visible without scrolling when possible.
- Place front components where they support the surrounding record context.
- Include empty and loading behavior for front components shown on record pages.

## Front Component Widgets

When adding an app-defined front component to a record page layout, use the component's universal identifier in the widget configuration:

```ts
{
  universalIdentifier: '<widget-uuid>',
  title: '<Widget title>',
  type: 'FRONT_COMPONENT',
  objectUniversalIdentifier: '<object-uuid>',
  configuration: {
    configurationType: 'FRONT_COMPONENT',
    frontComponentUniversalIdentifier: '<front-component-uuid>',
  },
}
```

Use `frontComponentUniversalIdentifier` for app-defined front components. A `frontComponentId` is not the same value and will not link the widget to the app component correctly.

## Visibility Rules

Set `conditionalAvailability` on a page layout tab, a widget, a field of a `FIELDS_WIDGET` view or a navigation menu item to show it only when a rule matches:

```ts
conditionalAvailability: 'currentRecord.stage == "PROPOSAL" and isDefined(currentRecord.company.id)',
```

The `ruleExpression` builder of validation rules works too: `eq(field('currentRecord.stage'), 'PROPOSAL')`. `currentRecord` is the record shown on the page, so it can't be used on a navigation menu item, which has no record: use `device`, `permissionFlags`, `featureFlags`, `currentRole` or `currentWorkspaceMember` there. A rule only hides the element; use roles to control access to records.

## Settings Menu Items

To add an entry to an app's settings menu, declare it with `defineSettingsMenuItem` and point it at the front component that renders it:

```ts
{
  universalIdentifier: '<settings-menu-item-uuid>',
  frontComponentUniversalIdentifier: '<front-component-uuid>',
  title: '<Item title>',
  icon: '<IconName>',
  position: 1,
  scope: 'WORKSPACE',
  slug: '<kebab-case-tab-id>',
}
```

The menu item points at the component, not the reverse, so one component can back several items. Declare as many as the app needs. Each renders as a tab on the app's page under Settings > Apps, after the built-in Overview tab, in `position` order.

`scope` is `WORKSPACE` (configured once for the whole workspace, the default) or `USER` (configured by each member for themselves). A `USER` item renders as a tab on the app's page under the member's Settings > Apps preferences, but that page is not enabled in every workspace yet — where it is not, the item is persisted and synced but nothing displays it, so say so rather than relying on a `USER` item for a settings entry every workspace needs visible now. To store something per person, a `USER` item should use an application variable declared with `scope: 'USER'`, which `getApplicationVariable` returns with the viewing member's value unless it is secret; the component saves it with `updateMyUserApplicationVariable`, which writes the viewing member's value only (an empty value resets it to the variable's default), refuses a token with nobody behind it, and needs `SystemPermissionFlag.USER_APPS` (`CONNECTED_ACCOUNTS` in older `twenty-sdk` versions) in the app's default role, if it declares one (and in the member's role, since the component's token is the intersection of both), and since a `USER` item replaces the generated Variables form like a `WORKSPACE` item does, it should let the member set every user variable the app needs; a variable without that scope holds one value shared by the whole workspace.

Items sort by ascending `position`, which is a decimal so an item can be slotted between two existing ones. Two items of one app cannot share a position in the same scope. The titles `Overview` and `General` are reserved.

`slug` (optional) is the tab's id in the page URL hash (`#sync`); without it the tab is addressed by `universalIdentifier`, which keeps working as an alias once a slug is added. It must be lowercase kebab-case, at most 64 characters, not `general`, `variables`, `access` or UUID-shaped, and unique across the app's items in both scopes.

## Verification

Run the app and inspect the user path from navigation to view to record detail. The route should be discoverable without relying on implementation knowledge.

For front component implementation and runtime verification after placement, use `front-components.md`.
