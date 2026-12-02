import { type ToolSet } from 'ai';
import { ToolCategory } from 'twenty-shared/ai';

import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { createGenericRecordTools } from 'src/engine/core-modules/tool-provider/tools/generic-record-tools.tool';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutputTransformOptions } from 'src/engine/core-modules/tool-provider/types/tool-output-transform-options.type';
import { type RecordToolStyle } from 'src/engine/core-modules/tool-provider/types/record-tool-style.type';

export type RecordToolSurface = {
  recordTools: ToolSet;
  // per-object record tools the generic ones replace, hidden from learn_tools
  replacedToolNames: ReadonlySet<string>;
};

export const buildRecordToolSurface = ({
  style,
  toolCatalog,
  toolRegistry,
  context,
  outputOptions,
}: {
  style: RecordToolStyle;
  toolCatalog: ToolIndexEntry[];
  toolRegistry: Pick<ToolRegistryService, 'resolveAndExecuteDatabaseCrud'>;
  context: ToolContext;
  outputOptions?: ToolOutputTransformOptions;
}): RecordToolSurface => {
  const replacedToolNames = new Set(
    toolCatalog
      .filter((entry) => entry.category === ToolCategory.DATABASE_CRUD)
      .map((entry) => entry.name),
  );

  if (style === 'perObject' || replacedToolNames.size === 0) {
    return { recordTools: {}, replacedToolNames: new Set() };
  }

  return {
    recordTools: createGenericRecordTools({
      toolRegistry,
      context,
      outputOptions,
    }),
    replacedToolNames,
  };
};
