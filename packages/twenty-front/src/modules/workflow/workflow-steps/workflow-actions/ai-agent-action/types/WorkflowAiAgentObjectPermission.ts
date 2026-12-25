import { type RecordsPermissionAction } from 'twenty-shared/application';

export type WorkflowAiAgentObjectPermission = {
  // null for all objects
  objectMetadataId: string | null;
} & Partial<Record<RecordsPermissionAction, boolean | null>>;
