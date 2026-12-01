import { type ToolSet } from 'ai';
import { GENERIC_RECORD_TOOL_OPERATION_BY_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { MCP_DATABASE_CRUD_TOOL_ANNOTATIONS } from 'src/engine/api/mcp/constants/mcp-database-crud-tool-annotations.constant';
import { type McpAnnotatedTool } from 'src/engine/api/mcp/types/mcp-annotated-tool.type';
import { type McpToolSet } from 'src/engine/api/mcp/types/mcp-tool-set.type';

export const annotateGenericRecordTools = (tools: ToolSet): McpToolSet =>
  Object.fromEntries(
    Object.entries(GENERIC_RECORD_TOOL_OPERATION_BY_NAME).flatMap(
      ([toolName, operation]): [string, McpAnnotatedTool][] => {
        const tool = tools[toolName];

        return isDefined(tool)
          ? [
              [
                toolName,
                {
                  ...tool,
                  annotations: MCP_DATABASE_CRUD_TOOL_ANNOTATIONS[operation],
                },
              ],
            ]
          : [];
      },
    ),
  );
