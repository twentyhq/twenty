import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const renameToolArgument =
  ({ fromKey, toKey }: { fromKey: string; toKey: string }) =>
  (toolArguments: ToolArguments): ToolArguments => {
    if (!(fromKey in toolArguments)) {
      return toolArguments;
    }

    const { [fromKey]: value, ...otherArguments } = toolArguments;

    return { ...otherArguments, [toKey]: value };
  };
