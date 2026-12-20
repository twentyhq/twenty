# When to Use

Use this reference for a Twenty app's front component UI. For a new app, start with `create-app`. Do not use this reference for source files, registration, runtime imports, data access, CLI commands, or browser verification. Follow [Front components](../develop-app/front-components.md).

# Design Rules

## Start with the task

Start with [Define the user journey](https://docs.twenty.com/developers/extend/apps/guides/user-interface). Identify who acts, where they start and how they recognize success. If the flow or the permissions are unclear, ask the user before choosing a layout: which role reads, creates, updates or deletes each record. Do not invent a step or a permission. Then [choose the right surface](https://docs.twenty.com/developers/extend/apps/guides/screens-and-actions#choose-the-right-surface). Check what the user can read or change. If a command, view or built-in widget covers the task, stop there.

For placement, follow [Layout](../develop-app/layout.md) and [Standalone pages](../develop-app/standalone-pages.md). Check the installed SDK and workspace before setting `width`. If unsupported, omit it and report the layout limitation. Let Twenty handle page titles, tabs and width. Check the visible header before adding a heading. For [standalone pages](https://docs.twenty.com/developers/extend/apps/guides/standalone-pages), check [widget frames](https://docs.twenty.com/developers/extend/apps/guides/standalone-pages#widgets-and-cards) in view mode and measure the [space above the first section](https://docs.twenty.com/developers/extend/apps/guides/standalone-pages#layout-and-spacing) separately from the side padding.

Follow [Compose a screen](https://docs.twenty.com/developers/extend/apps/guides/screens-and-actions#compose-a-screen) for layout and consistency across tabs. [Show what an action does](https://docs.twenty.com/developers/extend/apps/guides/screens-and-actions#show-what-an-action-does) before, during and after it runs. Preserve the existing navigation unless a specific task calls for a change.

## Twenty UI Defaults

Use the [Pattern Library](https://docs.twenty.com/patterns/overview) to choose a page, arrange its content and check the relevant interactions. Check the UI Library for each control’s usage and behavior.

- Check the [public exports](https://docs.twenty.com/ui/getting-started) in the app's installed version. Look for a complete [component](https://docs.twenty.com/ui/components/overview) first. If you need to compose a control, [check the primitives](https://docs.twenty.com/ui/primitives/overview). Prefer Twenty UI primitives over custom equivalents. Reuse the same control for the same behavior.
- Use `Button` for simple actions. Use `Tag`, `Status`, `Chip`, and `Avatar` for categories, states, selections and people.
- Use the component's props for appearance and containers for layout. Keep built-in labels, keyboard behavior, focus and actions. Use [icons](https://docs.twenty.com/ui/icons) from `twenty-ui/icon` and provide accessible names for icon-only controls.
- Follow [Theming](https://docs.twenty.com/ui/theming) and [Tokens](https://docs.twenty.com/ui/tokens). Use `themeCssVariables` during render. Token values are CSS references. Use them directly in styles and pass numbers where a prop requires a number. Use a token for the container's `gap`.
- Use `ApprovalCard` from `twenty-ui/components/feedback` for a tool call that waits for approval: `title` for the action, the proposal as children, and the reject and approve `Button`s in `actions`. A tool's front component must render it; follow `../develop-app/front-components.md`.
- Put forms in a side panel, opened from the record or a command, or edit fields inline on the record. Never build a form as a standalone page. Follow the runtime reference for supported overlays and host confirmation dialogs.

## Menus and pickers

Use the dedicated control for the value when one is available, `Select` for a fixed list in a form, and `Autocomplete` for suggestions while typing. For action menus, pickers outside a form and compact form panels, follow [Dropdown](https://docs.twenty.com/ui/components/navigation/dropdown). Give the trigger and content accessible names.

## Visible states

Design the visible states for the task. Use `Callout` when a blocked or empty state needs an explanation. For a field error, keep the typed value and explain how to correct it beside the field.

## Quick checks

If the user reports that the result feels wrong, [identify the first mismatch and retest the task](https://docs.twenty.com/developers/extend/apps/guides/review#fix-problems-and-check-again).

Before handoff, follow [Front components](../develop-app/front-components.md) for runtime verification and the [UI checks in the final checklist](https://docs.twenty.com/developers/extend/apps/guides/checklist#user-interface).

- **Controls.** Inspect the source of every control. Report its file and whether it uses a Twenty UI component, combines primitives or implements a custom control. Explain why each composition or custom control is needed.
- **Overrides.** Check every control and its wrappers for changes to styles, structure or behavior. Prefer supported props and variants. Remove unnecessary overrides and explain each remaining one. Group identical cases and list the affected files.
- **Visual review.** Open the result in Twenty. Compare related screens in light and dark themes at narrow and wide widths. Try long and missing values, optional images, keyboard navigation and [visible focus](https://docs.twenty.com/ui/accessibility).
- **Interactions.** Exercise relevant loading, empty, disabled and error states. For [autosave](https://docs.twenty.com/patterns/pages/forms), test overlapping edits, confirmation, retry and reload.
- Report evidence for each check you ran. Mark missing checks as unverified and explain how to run them.

## Record gaps

When a need recurs, requires a workaround or lacks a supported control, add one line per distinct need to `twenty-ui-gaps.md` at the app root. Use `Repeated`, `Workaround` or `Missing`. Include one file, the impact and the solution used. Omit routine compositions from this file only. Keep this local unless asked to share it.
