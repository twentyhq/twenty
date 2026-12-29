## Building a Twenty app

1. Before choosing entities, read [Designing your app](https://docs.twenty.com/developers/extend/apps/guides/designing-your-app.md). Start with the user's task and reuse existing objects, views and workflows where they fit.
2. For UI work, follow [User interface](https://docs.twenty.com/developers/extend/apps/guides/user-interface.md). For triggers, API calls or background work, follow [Logic and performance](https://docs.twenty.com/developers/extend/apps/guides/logic-and-performance.md).
3. Before handing off, check your changes against the [app quality checklist](https://docs.twenty.com/developers/extend/apps/guides/checklist.md). Report evidence for the checks you ran and mark missing runtime checks as Unverified. For a listing, also check [Marketplace review](https://docs.twenty.com/developers/extend/apps/operations/marketplace-review.md).

## Base documentation

- Getting started:
  - https://docs.twenty.com/developers/extend/apps/getting-started/quick-start.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/concepts.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/project-structure.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/local-server.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/scaffolding.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/troubleshooting.md
- Config:
  - https://docs.twenty.com/developers/extend/apps/config/overview.md
  - https://docs.twenty.com/developers/extend/apps/config/application.md
  - https://docs.twenty.com/developers/extend/apps/config/roles.md
  - https://docs.twenty.com/developers/extend/apps/config/install-hooks.md
  - https://docs.twenty.com/developers/extend/apps/config/public-assets.md
- Data:
  - https://docs.twenty.com/developers/extend/apps/data/overview.md
  - https://docs.twenty.com/developers/extend/apps/data/objects.md
  - https://docs.twenty.com/developers/extend/apps/data/extending-objects.md
  - https://docs.twenty.com/developers/extend/apps/data/relations.md
- Logic:
  - https://docs.twenty.com/developers/extend/apps/logic/overview.md
  - https://docs.twenty.com/developers/extend/apps/logic/logic-functions.md
  - https://docs.twenty.com/developers/extend/apps/logic/triggers.md
  - https://docs.twenty.com/developers/extend/apps/logic/background-jobs.md
  - https://docs.twenty.com/developers/extend/apps/getting-started/good-practices.md
  - https://docs.twenty.com/developers/extend/apps/logic/skills-and-agents.md
  - https://docs.twenty.com/developers/extend/apps/logic/connections.md
- Layout:
  - https://docs.twenty.com/developers/extend/apps/layout/overview.md
  - https://docs.twenty.com/developers/extend/apps/layout/views.md
  - https://docs.twenty.com/developers/extend/apps/layout/navigation-menu-items.md
  - https://docs.twenty.com/developers/extend/apps/layout/page-layouts.md
  - https://docs.twenty.com/developers/extend/apps/layout/front-components.md
  - https://docs.twenty.com/developers/extend/apps/layout/command-menu-items.md
- Operations:
  - https://docs.twenty.com/developers/extend/apps/operations/overview.md
  - https://docs.twenty.com/developers/extend/apps/operations/cli.md
  - https://docs.twenty.com/developers/extend/apps/operations/testing.md
  - https://docs.twenty.com/developers/extend/apps/operations/publishing.md
- Rich app example: https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/examples/postcard

## Front components

The official `develop-app` skill is optional. Follow these defaults with or without it.

- For every visible front component, use `twenty-ui` components by default. Reuse an equivalent Twenty UI control before writing a custom control or adding another UI library. Plain HTML is appropriate for layout containers and content without a Twenty UI equivalent.
- Import from public family subpaths: `twenty-ui/components/input` for `MainButton` and `LightButton`, `twenty-ui/primitives/input` for foundational controls, `twenty-ui/primitives/typography` for text, and the matching family for other components. Import individual icons from `twenty-ui/icon`, never from `twenty-ui/icon/provider`. Keep `twenty-ui`, `twenty-sdk` and `twenty-client-sdk` pinned to the same version in `devDependencies`.
- The renderer supplies styles and the workspace theme. Use `useTheme()` from `twenty-ui/theme` inside the component for spacing, colors, typography and radii. Do not add a root `ThemeProvider`, force a color scheme, or copy standalone stylesheet setup into a front component. Never dereference theme tokens at module top level, since entity files also run during manifest extraction.
- Use component props before custom styles. Keep layouts compact and responsive to widget width, give inputs visible labels and icon-only actions accessible names, and handle loading, empty, error, disabled and saving states. Verify light and dark themes, narrow widths and long values.
- Use `openCommandConfirmationModal` or `CommandModal` from `twenty-sdk/front-component` for confirmations and `enqueueSnackbar` for notifications. Avoid direct dialogs and native browser popovers. Use `Select` for a simple choice with `alignItemWithTrigger={false}` on `Select.Positioner`. Use `Dropdown` for menus and searchable pickers.
- Components run in a Web Worker with a sandboxed, partial `window` and `document`. Prefer CSS for layout and width-based queries. `canvas` is unsupported; consult the current runtime limitations before using other browser APIs.
- Keep the `.tsx` entity's direct `export default defineFrontComponent({ ... })` call. The SDK mounts the component, so do not call `react-dom/client` or use browser globals at module top level.
- Read workspace data with `CoreApiClient` from `twenty-client-sdk/core`. For bulk actions, use `useSelectedRecordsFilter()` from `twenty-sdk/front-component` and stop on `null`. Under Select all, `useSelectedRecordIds()` returns an empty array. Call third-party APIs from logic functions and keep secrets there.

Read the [front component guide](https://docs.twenty.com/developers/extend/apps/layout/front-components.md) before implementation for the renderer setup and runtime limitations. Use [Twenty UI getting started](https://docs.twenty.com/ui/getting-started.md), [components](https://docs.twenty.com/ui/components/overview.md), [primitives](https://docs.twenty.com/ui/primitives/overview.md) and [theming](https://docs.twenty.com/ui/theming.md) to find the relevant component page and check its current props and composition.

## Logic functions

- Keep fast work inline when the caller needs its result. Batch reads and writes. For long or rate-limited work, use `enqueueJobs` from `twenty-sdk/logic-function` with bounded pages, small payloads and idempotent writes.
- Declare what starts a logic function or an agent with `defineTrigger`, one file per trigger in `src/triggers`. See [Triggers](https://docs.twenty.com/developers/extend/apps/logic/triggers.md).
- Keep user actions under the default client's permissions. Scope record triggers to relevant changes and avoid triggering the same work with your own updates.
- Report a queued action as accepted. Surface completion and terminal failures separately.

## UUID requirement

- All generated UUIDs must be valid UUID v4.

## Common Pitfalls

- Creating a view without a navigationMenuItem associated. This will make the view unavailable on the left sidebar.
- Creating a front component that overflows its widget. Fit the available width and let content determine height, unless the component is the tab's single `heightBehavior: 'TAB_VIEWPORT'` widget and owns internal scrolling.

## Best practice

It's highly recommended to create new app entities using `twenty app add`. These are the options:

| Entity type     | Command                          | Generated file                    |
| --------------- | -------------------------------- | --------------------------------- |
| Object          | `twenty app add object`          | `src/objects/<name>.ts`           |
| Field           | `twenty app add field`           | `src/fields/<name>.ts`            |
| Logic function  | `twenty app add logic-function`  | `src/logic-functions/<name>.ts`   |
| Trigger         | `twenty app add trigger`         | `src/triggers/<name>.ts`          |
| Front component | `twenty app add front-component` | `src/front-components/<name>.tsx` |
| Validation rule | `twenty app add validation-rule` | `src/validation-rules/<name>.ts`  |

These generators create the required UUID v4 identifiers. For roles, skills, agents, views, navigation items, layouts, commands, and connection providers, use the corresponding `twenty-sdk/define` export and generate UUID v4 identifiers.
