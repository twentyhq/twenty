import { type UniversalCreateViewFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/types/workspace-migration-view-field-action.type';

export const buildUniversalFlatViewField = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): UniversalCreateViewFieldAction['flatEntities'][number] => ({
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
