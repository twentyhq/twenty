import { type PermissionFlagType } from 'twenty-shared/constants';

import { type MetadataEventVisibility } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';

export type WorkspaceBroadcastEvent = {
  type: 'created' | 'updated' | 'deleted';
  entityName: string;
  recordId: string;
  properties: {
    updatedFields?: string[];
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
    diff?: Record<string, unknown>;
  };
  visibility?: MetadataEventVisibility;
  // Set when an entity's existence is itself gated (workflows) so the channel cannot leak it
  requiredPermissionFlag?: PermissionFlagType;
};
