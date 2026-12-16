import type { AllMetadataName } from 'twenty-shared/metadata';

import {
  type AllMetadataEventType,
  type MetadataEvent,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export type MetadataEventRestriction = {
  ownerUserWorkspaceId: string | null;
  metadataId?: string;
};

export type MetadataEventVisibility = {
  before?: MetadataEventRestriction;
  after?: MetadataEventRestriction;
};

export type MetadataEventBatch<
  TMetadataName extends AllMetadataName = AllMetadataName,
  TType extends AllMetadataEventType = AllMetadataEventType,
> = {
  name: `metadata.${TMetadataName}.${TType}`;
  workspaceId: string;
  metadataName: TMetadataName;
  type: TType;
  events: MetadataEvent[];
  visibilityByRecordId?: Record<string, MetadataEventVisibility>;
  userId?: string;
  apiKeyId?: string;
  updatedCollectionHash?: string;
};
