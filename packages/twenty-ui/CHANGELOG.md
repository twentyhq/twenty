# Changelog

## Unreleased

### Breaking changes

`background.noisy` and `--t-background-noisy` have been removed. Use `background.primary` or `var(--t-background-primary)` for a flat page background.

`TintedIconTile` takes `backgroundColor` and an optional `iconColor` instead of `color`. Rename `color` to `backgroundColor` at call sites; `iconColor` defaults to `backgroundColor`, so a one-color tile renders as before. The new `size` prop picks the tile size: `md` (16px, default) or `lg` (24px); the icon node keeps its own size. The new `shape` prop picks `rounded-square` (default) or `circle`.

`ColorSample` is always a circle. The `variant` prop and the `ColorSampleVariant` type are removed; drop `variant` from call sites. The new `size` prop picks the circle size: `sm` (14px, default) or `md` (16px). To keep the old 12×16 pill, pass `style` or `className`.

`IconsProvider`, `useIcons`, `Icon` (the by-name icon) and `IconProps` moved from `twenty-ui/icon` (and the root `twenty-ui` entry) to `twenty-ui/icon/provider`. The provider loads the full Tabler catalog, so `twenty-ui/icon` now ships only the named icons and icon types. Change `import { IconsProvider, useIcons } from 'twenty-ui/icon'` to `import { IconsProvider, useIcons } from 'twenty-ui/icon/provider'`.

`AssistantAvatar` and its `AssistantAvatarProps`, `AssistantAvatarShape`, `AssistantAvatarFace`, `AssistantAvatarColor` and `AssistantAvatarSize` types moved from `twenty-ui/components/data-display` (and the aggregate `twenty-ui/components` and root entries) to `twenty-ui/components/assistant-avatar`, which ships the avatar with its pose sheets and motion effects. Change `import { AssistantAvatar } from 'twenty-ui/components/data-display'` to `import { AssistantAvatar } from 'twenty-ui/components/assistant-avatar'`.

`Text` and `OverflowingTextWithTooltip` now offer optional theme `size`, `weight` and `color` props. Omitted props preserve inherited typography. Native `color` strings must move to `style={{ color: customColor }}`; `color` accepts `primary`, `secondary`, `tertiary` and `light`.

`OverflowingTextWithTooltip.size` now means font size (`xxs` through `xxl`). The previously removed `small`/`large` height options are not aliases; replace the old `large` 16px height with a native style when needed.

Removed `MenuItem`, `MenuItemAvatar`, `MenuItemDraggable`, `MenuItemSuggestion` and `MenuPicker` from `twenty-ui/components/navigation` and the aggregate exports. Their props types and `MenuItemDraggableGripMode` are also removed. Applications must migrate these imports before upgrading.

| Removed API                                        | Replacement                                                                                                                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `MenuItem` and `MenuItemProps`                     | Use `Dropdown.ActionItem` for menu commands, `Dropdown.OptionItem` for menu choices, `ListItemButton` for standalone actions, or `ListItem` for passive content.                                                                           |
| `MenuItemAvatar` and `MenuItemAvatarProps`         | Compose `Avatar` inside the appropriate canonical row.                                                                                                                                                                                     |
| `MenuItemDraggable` and `MenuItemDraggableProps`   | Compose `ListItem` from `twenty-ui/primitives/navigation` inside the application's drag host. The host owns drag handles and reordering. Keep independent action buttons in `ListItem.actions`.                                            |
| `MenuItemSuggestion` and `MenuItemSuggestionProps` | Use `Dropdown.ActionItem` or `Dropdown.OptionItem` in a Dropdown page. For editor suggestions, compose `ListItem` or `ListItemButton` with the editor's option IDs and active-descendant state, keeping keyboard navigation in the editor. |
| `MenuPicker` and `MenuPickerProps`                 | Use `Button` from `twenty-ui/primitives/input` for standalone actions or pressed toggles. Use a selection owner such as `Dropdown.SelectionGroup` or `RadioGroup` when the workflow requires grouped choice navigation.                    |
| `MenuItemDraggableGripMode`                        | Choose grip presentation in the application's drag host.                                                                                                                                                                                   |

The package remains in alpha and follows the Twenty SDK release version.
