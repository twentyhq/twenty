# Postcard App — Twenty App Example

A rich example app showcasing the most common Twenty app entity types. Use this as a reference when building your own apps.

## What's included

This app demonstrates these entity types of the Twenty SDK:

| Entity               | Files                        | What it shows                                                                       |
| -------------------- | ---------------------------- | ----------------------------------------------------------------------------------- |
| **Application**      | `src/application.config.ts`  | App metadata, application variables, server variables                               |
| **Objects**          | `src/objects/`               | A custom object with inline fields                                                  |
| **Fields**           | `src/fields/`                | Standalone fields, relations (ONE_TO_MANY, MANY_TO_ONE), extending standard objects |
| **Logic Functions**  | `src/logic-functions/`       | An HTTP route, pre-install and post-install hooks                                   |
| **Front Components** | `src/components/`            | React components rendered inside Twenty's UI                                        |
| **Roles**            | `src/roles/`                 | A permission role with object-level access and permission flags                     |
| **Views**            | `src/views/`                 | Saved table views with column configuration                                         |
| **Navigation**       | `src/navigation-menu-items/` | Sidebar links targeting views                                                       |
| **Command Menu**     | `src/command-menu-items/`    | Commands that run a front component                                                 |
| **Skills**           | `src/skills/`                | AI skill providing context to agents                                                |
| **Agents**           | `src/agents/`                | AI agent with a system prompt                                                       |
| **Page Layouts**     | `src/page-layouts/`          | Custom record page with a front component widget                                    |

## Getting started

```bash
# From this directory
yarn install
twenty app dev
```

## Learn more

- [Getting Started](https://docs.twenty.com/developers/extend/apps/getting-started)
- [Building Apps](https://docs.twenty.com/developers/extend/apps/building)
- [Publishing](https://docs.twenty.com/developers/extend/apps/publishing)
- [Discord](https://discord.gg/cx5n4Jzs57)
