import { type BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type DefineToolOptions } from 'src/engine/core-modules/tool-provider/types/define-tool-options.type';
import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';

export type DefinedTool = {
  options: DefineToolOptions;
  tool: BaseTool;
  inputSchema: ToolInputSchema;
  inputJsonSchema: object;
};
