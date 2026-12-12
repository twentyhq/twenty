import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

// create_view took column names; save_view takes column entries
export const createViewToSaveViewArguments = ({
  fieldNames,
  ...otherArguments
}: ToolArguments): ToolArguments => ({
  ...otherArguments,
  ...(Array.isArray(fieldNames) && {
    fields: fieldNames.map((fieldName) => ({ fieldName })),
  }),
});
