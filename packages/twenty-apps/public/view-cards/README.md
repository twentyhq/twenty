# View Cards

Lets AI show a view's records as a card: the view's columns, filters, search and sorts, as the record table shows them. The card renders in Twenty's AI chat, and in AI assistants connected to Twenty over MCP that support [MCP Apps](https://modelcontextprotocol.io/extensions/apps), such as Claude.

## What it does

The app adds a `show-view` tool, exposed over MCP as `app_show_view`. It takes the id of a view, which an agent gets from `get_views`, and displays the view card:

- the view's name, its object and how many records it holds;
- the first records, with the view's visible columns in order and at their width, each value displayed as its field type is in the record table;
- record chips that open the record in Twenty, and an "Open view" button that opens the full view.

The tool itself reads nothing. The card loads the view and its records with the access of the member reading it, so it shows only the records and fields that member can see. Records come back filtered, searched and sorted by the server, through the `view_id` parameter of the REST find-many endpoint.

## Requirements

Twenty 2.68 or later, which serves front components as MCP Apps and lets find-many read records through a view.

## Setup

None. Once installed, Twenty's AI and connected MCP clients list the tool.
