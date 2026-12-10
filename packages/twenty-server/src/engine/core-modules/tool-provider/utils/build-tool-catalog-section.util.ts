import groupBy from 'lodash.groupby';
import { EXECUTE_TOOL_TOOL_NAME, ToolCategory } from 'twenty-shared/ai';
import { assertUnreachable } from 'twenty-shared/utils';

import { PERMISSION_GRANT_GUIDANCE } from 'src/engine/core-modules/tool-provider/constants/permission-grant-guidance.constant';
import { LEARN_TOOLS_TOOL_NAME } from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import { type PermissionDeniedTool } from 'src/engine/core-modules/tool-provider/types/permission-denied-tool.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { describeMissingPermissionFlags } from 'src/engine/core-modules/tool-provider/utils/describe-missing-permission-flags.util';

const getCategoryLabel = (category: ToolCategory): string => {
  switch (category) {
    case ToolCategory.DATABASE_CRUD:
      return 'Database Tools (CRUD operations)';
    case ToolCategory.ACTION:
      return 'Action Tools (HTTP, Email, etc.)';
    case ToolCategory.WORKFLOW:
      return 'Workflow Tools (create/manage workflows)';
    case ToolCategory.METADATA:
      return 'Metadata Tools (schema management)';
    case ToolCategory.VIEW:
      return 'View Tools (manage views, fields, filters, and sorts)';
    case ToolCategory.FRONT_COMPONENT:
      return 'Frontend Components (preview and save Workspace components)';
    case ToolCategory.PAGE_LAYOUT:
      return 'Page Layout Tools (manage dashboards, tabs and widgets, and place components on dashboard or record pages)';
    case ToolCategory.LOGIC_FUNCTION:
      return 'Logic Functions (custom tools)';
    case ToolCategory.NAVIGATION_MENU_ITEM:
      return 'Navigation Menu Item Tools (sidebar entries, folders, and user favorites)';
    case ToolCategory.INBOX_CHANNEL:
      return 'Inbox Channel Tools (channels of the AI chat inbox and the roles they are open to)';
    case ToolCategory.WEBHOOK:
      return 'Webhook Tools (outgoing webhooks)';
    case ToolCategory.ROLE:
      return 'Roles & Permissions Tools (roles, object, field and row-level permissions)';
    case ToolCategory.AGENT:
      return 'Agent Tools (create/manage AI agents and their triggers)';
    case ToolCategory.SKILL:
      return 'Skill Tools (read and edit the instructions agents load with load_skills)';
    case ToolCategory.MCP:
      return 'MCP Server Tools (external tools, grouped by server)';
    case ToolCategory.MCP_SERVER:
      return 'MCP Server Settings Tools (connect, sync and remove external MCP servers)';
    default:
      return assertUnreachable(category);
  }
};

const buildDatabaseCrudCatalogSection = (
  tools: ToolIndexEntry[],
  preloadedSet: Set<string>,
  categoryLabel: string,
): string => {
  const operationOrder: string[] = [];
  const seenOps = new Set<string>();

  const objectToolsMap = new Map<string, string[]>();
  const standaloneTools: ToolIndexEntry[] = [];

  for (const tool of tools) {
    if (tool.objectName && tool.operation) {
      const ops = objectToolsMap.get(tool.objectName) ?? [];

      ops.push(tool.operation);
      objectToolsMap.set(tool.objectName, ops);

      if (!seenOps.has(tool.operation)) {
        seenOps.add(tool.operation);
        operationOrder.push(tool.operation);
      }
    } else {
      standaloneTools.push(tool);
    }
  }

  const lines: string[] = [`\n#### ${categoryLabel} (${tools.length} tools)`];

  if (objectToolsMap.size > 0) {
    const objectNames = [...objectToolsMap.keys()].sort();

    lines.push(`Operations per object:`);
    lines.push(...operationOrder.map((op) => `- \`${op}_{object}\``));

    lines.push(`\nObjects (${objectNames.length}):`);
    lines.push(...objectNames.map((name) => `- \`${name}\``));

    const findManyExample = tools.find((t) => t.operation === 'find_many');
    const findOneExample = tools.find(
      (t) =>
        t.operation === 'find_one' &&
        t.objectName === findManyExample?.objectName,
    );
    const examplePart =
      findManyExample && findOneExample
        ? ` e.g. \`${findManyExample.name}\` / \`${findOneExample.name}\``
        : '';

    lines.push(
      `\nTool name = operation + object name. *_many_* operations use the plural form, *_one_* use the singular form.${examplePart}`,
    );
  }

  for (const tool of standaloneTools) {
    const status = preloadedSet.has(tool.name) ? ' ✓' : '';

    lines.push(`- \`${tool.name}\`${status}`);
  }

  return lines.join('\n');
};

const buildPermissionDeniedToolsSection = (
  permissionDeniedTools: PermissionDeniedTool[],
): string => {
  const toolsByMissingPermission = groupBy(
    permissionDeniedTools,
    ({ missingPermissionFlags }) =>
      describeMissingPermissionFlags(missingPermissionFlags),
  );

  return `
### Tools the Current Role Cannot Use
These tools exist, but the current user's role lacks the permission they need, so they are not in the catalog above and cannot be learned or executed. ${PERMISSION_GRANT_GUIDANCE}. When a request needs one of them, tell the user which permission is missing and what you can still do, before planning or promising the work.
${Object.entries(toolsByMissingPermission)
  .map(
    ([missingPermission, tools]) =>
      `- Needs ${missingPermission}: ${tools.map(({ name }) => `\`${name}\``).join(', ')}`,
  )
  .join('\n')}`;
};

export const buildToolCatalogSection = ({
  toolCatalog,
  preloadedTools,
  permissionDeniedTools = [],
}: {
  toolCatalog: ToolIndexEntry[];
  preloadedTools: string[];
  permissionDeniedTools?: PermissionDeniedTool[];
}): string => {
  const preloadedSet = new Set(preloadedTools);

  const toolsByCategory = new Map<string, ToolIndexEntry[]>();

  for (const tool of toolCatalog) {
    const category = tool.category;
    const existing = toolsByCategory.get(category) ?? [];

    existing.push(tool);
    toolsByCategory.set(category, existing);
  }

  const sections: string[] = [];

  const preloadedList =
    preloadedTools.length > 0
      ? preloadedTools.map((toolName) => `- \`${toolName}\` ✓`).join('\n')
      : '(none)';

  sections.push(`
## Available Tools

You have access to ${toolCatalog.length} tools. Some are pre-loaded and ready to use immediately.
To use any other tool, first call \`${LEARN_TOOLS_TOOL_NAME}\` to learn its schema, then call \`${EXECUTE_TOOL_TOOL_NAME}\` to run it.

### Pre-loaded Tools (ready to use now)
${preloadedList}

### Tool Catalog by Category`);

  const categoryOrder = Object.values(ToolCategory);

  for (const category of categoryOrder) {
    const tools = toolsByCategory.get(category);

    if (!tools || tools.length === 0) {
      continue;
    }

    const categoryLabel = getCategoryLabel(category);

    if (category === ToolCategory.DATABASE_CRUD) {
      sections.push(
        buildDatabaseCrudCatalogSection(tools, preloadedSet, categoryLabel),
      );
    } else {
      sections.push(`
#### ${categoryLabel} (${tools.length} tools)
${tools
  .map((tool) => {
    const status = preloadedSet.has(tool.name) ? ' ✓' : '';

    return `- \`${tool.name}\`${status}`;
  })
  .join('\n')}`);
    }
  }

  if (permissionDeniedTools.length > 0) {
    sections.push(buildPermissionDeniedToolsSection(permissionDeniedTools));
  }

  sections.push(`
### How to Use Tools
1. **Pre-loaded tools** (marked with ✓): Use directly
2. **Other tools**: First call \`${LEARN_TOOLS_TOOL_NAME}({toolNames: ["tool_name"]})\` to learn the schema, then call \`${EXECUTE_TOOL_TOOL_NAME}({toolName: "tool_name", arguments: {...}})\` to run it`);

  return sections.join('\n');
};
