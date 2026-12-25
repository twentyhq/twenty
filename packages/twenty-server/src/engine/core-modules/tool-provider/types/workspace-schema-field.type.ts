import { type FieldMetadataType } from 'twenty-shared/types';

export type WorkspaceSchemaField = {
  name: string;
  type: FieldMetadataType;
  relationTargetObjectName?: string;
  isToMany?: boolean;
  optionValues?: string[];
  isStandardOpportunityStage?: boolean;
};
