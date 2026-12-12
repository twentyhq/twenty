import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const addToolArguments =
  (addedArguments: ToolArguments) =>
  (toolArguments: ToolArguments): ToolArguments => ({
    ...toolArguments,
    ...addedArguments,
  });
