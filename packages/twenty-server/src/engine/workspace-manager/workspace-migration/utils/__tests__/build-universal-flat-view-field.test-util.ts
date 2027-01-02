import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const buildUniversalFlatViewField = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): AllUniversalWorkspaceMigrationAction<
  'create',
  'viewField'
>['flatEntities'][number] => ({
  universalIdentifier,
  applicationUniversalIdentifier: 'application',
  fieldMetadataUniversalIdentifier: 'field',
  viewUniversalIdentifier: 'view',
  viewFieldGroupUniversalIdentifier: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  isActive: true,
  isVisible: true,
  size: 100,
  position: 0,
  aggregateOperation: null,
  isSystemSideEffect: false,
  isCanonical: true,
  label: null,
  conditionalAvailability: null,
  universalOverrides: null,
  universalRelationScope: null,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
});
