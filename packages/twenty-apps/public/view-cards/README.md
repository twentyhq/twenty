# View Cards

Lets AI show a view's records as a card: the view's columns, filters, search and sorts, as the record table shows them. The card renders in Twenty's AI chat, and in AI assistants connected to Twenty over MCP that support [MCP Apps](https://modelcontextprotocol.io/extensions/apps), such as Claude.

## What it does

The app adds a `show-view` tool, exposed over MCP as `app_show_view`. It takes the id of a view, which an agent gets from `get_views`, and displays the view card:

- the view's name, its object and how many records it holds;
- the first records, with the view's visible columns in order and at their width, each value displayed as its field type is in the record table;
- record chips that open the record in Twenty, and an "Open view" button that opens the full view.

The tool also returns the first page as text, so the AI can talk about the records and clients without MCP Apps still get them: the view's name and record count, and up to 10 records with their first 8 columns, each value as the card displays it.

The tool and the card both read with the access of the member who asked, so they only show the records and fields that member can see. A call with no member behind it, such as one made with an API key, is refused, because the app's own role can read every record. Records come back filtered, searched and sorted by the server, through the `view_id` parameter of the REST find-many endpoint.

## Requirements

Twenty 2.68 or later, which serves front components as MCP Apps and lets find-many read records through a view.

While MCP Apps are rolled out, MCP clients only display the card in workspaces with the `IS_MCP_APPS_ENABLED` feature flag on. Elsewhere they get the text result.

## Setup

None. Once installed, Twenty's AI and connected MCP clients list the tool.
