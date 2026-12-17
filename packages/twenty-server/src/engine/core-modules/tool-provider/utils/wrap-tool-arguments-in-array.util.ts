import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const wrapToolArgumentsInArray =
  (arrayKey: string) =>
  (toolArguments: ToolArguments): ToolArguments => ({
    [arrayKey]: [toolArguments],
  });
