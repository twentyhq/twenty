# Twenty

Twenty is the #1 open-source CRM. This plugin connects Antigravity to your Twenty workspace through Twenty's MCP server, so your agent can search, read and update your CRM data.

## What you can do

- Find companies, people and opportunities, and group or count them
- Create and update records, including your custom objects and fields
- Add notes and tasks to any record
- Read your workspace schema so the agent knows your objects and fields

The tools follow your workspace: custom objects appear as soon as you create them. Every call runs with your own permissions, so the agent sees and changes only what you can.

## Setup

1. Install the plugin.
2. The first time the agent uses Twenty, a browser window opens. Sign in to Twenty and approve access.

No API key is needed. Twenty uses OAuth and remembers the connection.

## Self-hosted Twenty

The plugin connects to Twenty Cloud. If you run your own Twenty server, add it directly instead:

```bash
agy mcp add --type http twenty https://<your-twenty-host>/mcp
```

## Example prompts

- Show my open opportunities closing this month, grouped by stage
- Add a note to the Acme company summarizing this conversation
- Create a follow-up task for every deal with no activity in two weeks

## Links

- [Twenty MCP documentation](https://docs.twenty.com/user-guide/ai/capabilities/mcp)
- [Twenty on GitHub](https://github.com/twentyhq/twenty)
- [Privacy policy](https://twenty.com/privacy-policy)
- [Terms of service](https://twenty.com/terms)
