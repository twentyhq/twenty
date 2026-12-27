import { type RecordsPermissionAction } from 'twenty-shared/application';

export type WorkflowAiAgentObjectPermissionChange = {
  objectMetadataId: string | null;
  permissionKey: RecordsPermissionAction;
};
