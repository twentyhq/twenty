import { type Tool } from 'ai';
import { z } from 'zod';

import { isNonEmptyString } from '@sniptt/guards';
import { type ToolCategory } from 'twenty-shared/ai';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';

type ToolSetToDescriptorsOptions = {
  includeSchemas?: boolean;
  icon?: string;
};

export const humanizeToolName = (name: string): string =>
  name
    .split('_')
    .filter((word) => word.length > 0)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(' ');

export const toolSetToDescriptors = (
  toolSet: Record<
    string,
    Tool & {
      isDestructive?: boolean;
      isReadOnly?: boolean;
      isOpenWorld?: boolean;
    }
  >,
  category: ToolCategory,
  options?: ToolSetToDescriptorsOptions,
): (ToolIndexEntry | ToolDescriptor)[] => {
  const includeSchemas = options?.includeSchemas ?? true;

  return Object.entries(toolSet).map(([name, tool]) => {
    const base: ToolIndexEntry = {
      name,
      label: humanizeToolName(name),
      // A per-call description function needs a tool context the index lacks.
      description: isNonEmptyString(tool.description) ? tool.description : '',
      category,
      executionRef: { kind: 'static' as const, toolId: name },
      ...(options?.icon && { icon: options.icon }),
      ...(tool.isDestructive && { isDestructive: true }),
      ...(tool.isReadOnly && { isReadOnly: true }),
      ...(tool.isOpenWorld && { isOpenWorld: true }),
    };

    if (!includeSchemas) {
      return base;
    }

    let inputSchema: object;

    try {
      inputSchema = toToolJsonSchema(tool.inputSchema as z.ZodType);
    } catch {
      inputSchema = (tool.inputSchema ?? {}) as object;
    }

    return {
      ...base,
      inputSchema,
    };
  });
};
