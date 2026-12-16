import type { AllMetadataName } from 'twenty-shared/metadata';

import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import {
  type AllMetadataEventType,
  type MetadataEvent,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export type MetadataEventParentVisibility = {
  before?: PrivatableEntity & { id: string };
  after?: PrivatableEntity & { id: string };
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
  parentVisibilityByRecordId?: Record<string, MetadataEventParentVisibility>;
  userId?: string;
  apiKeyId?: string;
  updatedCollectionHash?: string;
};
