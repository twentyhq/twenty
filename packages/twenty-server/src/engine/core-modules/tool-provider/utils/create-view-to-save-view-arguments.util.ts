import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

export const createViewToSaveViewArguments = ({
  fieldNames,
  ...otherArguments
}: ToolArguments): ToolArguments => ({
  ...otherArguments,
  ...(Array.isArray(fieldNames) && {
    fields: fieldNames.map((fieldName) => ({ fieldName })),
  }),
});
