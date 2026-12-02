import { type WorkspaceSchemaField } from 'src/engine/metadata-modules/ai/ai-chat/types/workspace-schema-field.type';

export type WorkspaceSchemaObject = {
  nameSingular: string;
  labelPlural: string;
  isSystem: boolean;
  labelIdentifierFieldName?: string;
  fields: WorkspaceSchemaField[];
};
