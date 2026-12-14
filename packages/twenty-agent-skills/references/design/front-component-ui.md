# When to Use

Use this reference for a Twenty app's front component UI. For a new app, start with `create-app`. Do not use this reference for source files, registration, runtime imports, data access, CLI commands, or browser verification. Follow [Front components](../develop-app/front-components.md).

# Design Rules

## Start with the task

Read [Designing App Pages](https://docs.twenty.com/developers/extend/apps/layout/designing-pages) before choosing where to put a task. Identify the user, their entry point and what they can read or change. If a command, view or built-in widget covers the task, stop there.

For placement, follow [Layout](../develop-app/layout.md) and [Standalone pages](../develop-app/standalone-pages.md). Check the installed SDK and workspace before setting `width`. If unsupported, omit it and report the layout limitation. Let Twenty handle page titles, tabs and width. Check the visible header before adding a heading. For a standalone form, check the [space above the first section](https://docs.twenty.com/developers/extend/apps/layout/design-patterns#page-structure) separately from the side padding.

## Twenty UI Defaults

Read the relevant sections of [Design Patterns](https://docs.twenty.com/developers/extend/apps/layout/design-patterns) for layout, controls, loading, saving and recovery. Follow the links to the component pages for props and examples.

- Check the [public exports](https://docs.twenty.com/ui/getting-started) in the app's installed version. Look for a complete [component](https://docs.twenty.com/ui/components/overview) first. If you need to compose a control, [check the primitives](https://docs.twenty.com/ui/primitives/overview). Prefer Twenty UI primitives over custom equivalents. Reuse the same control for the same behavior.
- Use `Button` for simple actions. Use `Tag`, `Status`, `Chip`, and `Avatar` for categories, states, selections and people.
- Use the component's props for appearance and containers for layout. Keep built-in labels, keyboard behavior, focus and actions. Use [icons](https://docs.twenty.com/ui/icons) from `twenty-ui/icon` and provide accessible names for icon-only controls.
- Follow [Theming](https://docs.twenty.com/ui/theming) and [Tokens](https://docs.twenty.com/ui/tokens). Use `themeCssVariables` during render. Token values are CSS references. Use them directly in styles and pass numbers where a prop requires a number. Use a token for the container's `gap`.
- Use `ApprovalCard` from `twenty-ui/components/feedback` for a tool call that waits for approval: `title` for the action, the proposal as children, and the reject and approve `Button`s in `actions`. A tool's front component must render it; follow `../develop-app/front-components.md`.
- Keep forms inline or in a side panel. Follow the runtime reference for supported overlays and host confirmation dialogs.

## Menus and pickers

Use the dedicated control for the value when one is available, `Select` for a fixed list in a form, and `Autocomplete` for suggestions while typing. For action menus, pickers outside a form and compact form panels, follow [Dropdown](https://docs.twenty.com/ui/components/navigation/dropdown). Give the trigger and content accessible names.

## Visible states

Design the visible states for the task. Use `Callout` when a blocked or empty state needs an explanation. For a field error, keep the typed value and explain how to correct it beside the field.

## Quick checks

Before handoff, follow the runtime verification steps in [Front components](../develop-app/front-components.md).

- Compare related screens. Check each block's source. Identify direct Twenty UI controls, assemblies and custom code with their file paths.
- Use representative data, including optional images or icons the app displays. Try long, empty and missing values. Check alignment and reachable actions in light and dark themes at wide and narrow widths. Test the keyboard and [visible focus](https://docs.twenty.com/ui/accessibility).
- Exercise relevant loading, empty, disabled and error states. For [autosave](https://docs.twenty.com/developers/extend/apps/layout/design-patterns#saving-and-feedback), check the form before the first edit and after confirmation clears. Test invalid input, a failed save and retry. Edit during a pending save and verify that an earlier response cannot confirm newer edits.
- Report what you actually tested and what is still unverified.

## Record gaps

When a need recurs, requires a workaround or lacks a supported control, add one line per distinct need to `twenty-ui-gaps.md` at the app root. Use `Repeated`, `Workaround` or `Missing`. Include one file, the impact and the solution used. Skip routine compositions. Keep this local unless asked to share it.
