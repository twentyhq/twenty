import { type WorkspaceSchemaField } from 'src/engine/core-modules/tool-provider/types/workspace-schema-field.type';

export type WorkspaceSchemaObject = {
  nameSingular: string;
  labelPlural: string;
  isSystem: boolean;
  labelIdentifierFieldName?: string;
  fields: WorkspaceSchemaField[];
};
