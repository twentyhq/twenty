import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const omitToolArguments =
  (omittedKeys: string[]) =>
  (toolArguments: ToolArguments): ToolArguments =>
    Object.fromEntries(
      Object.entries(toolArguments).filter(
        ([key]) => !omittedKeys.includes(key),
      ),
    );
