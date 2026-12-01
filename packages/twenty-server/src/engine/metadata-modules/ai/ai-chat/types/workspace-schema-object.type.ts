import { type FieldMetadataType } from 'twenty-shared/types';

export type WorkspaceSchemaField = {
  name: string;
  type: FieldMetadataType;
  relationTargetObjectName?: string;
  isToMany?: boolean;
  optionValues?: string[];
};

export type WorkspaceSchemaObject = {
  nameSingular: string;
  labelPlural: string;
  isSystem: boolean;
  labelIdentifierFieldName?: string;
  fields: WorkspaceSchemaField[];
};
