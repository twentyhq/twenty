import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const renameToolArgument =
  ({ fromKey, toKey }: { fromKey: string; toKey: string }) =>
  ({ [fromKey]: value, ...otherArguments }: ToolArguments): ToolArguments => ({
    ...otherArguments,
    [toKey]: value,
  });
