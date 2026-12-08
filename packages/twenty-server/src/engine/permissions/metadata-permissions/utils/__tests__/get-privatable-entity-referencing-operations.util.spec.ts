import { type AllMetadataName } from 'twenty-shared/metadata';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { getPrivatableEntityReferencingOperations } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-entity-referencing-operations.util';

const buildPrivatableEntity = (universalIdentifier: string) => ({
  id: `${universalIdentifier}-id`,
  universalIdentifier,
  isPrivate: true,
  createdByUserWorkspaceId: 'creator-user-workspace',
});

const PRIVATE_VIEW = buildPrivatableEntity('private-view');
const OTHER_PRIVATE_VIEW = buildPrivatableEntity('other-private-view');
const PRIVATE_WORKFLOW = buildPrivatableEntity('private-workflow');

const NAVIGATION_MENU_ITEM = {
  id: 'navigation-menu-item-id',
  universalIdentifier: 'navigation-menu-item',
  viewUniversalIdentifier: OTHER_PRIVATE_VIEW.universalIdentifier,
};

const ALL_FLAT_ENTITY_MAPS = {
  flatViewMaps: {
    byUniversalIdentifier: {
      [PRIVATE_VIEW.universalIdentifier]: PRIVATE_VIEW,
      [OTHER_PRIVATE_VIEW.universalIdentifier]: OTHER_PRIVATE_VIEW,
    },
  },
  flatWorkflowMaps: {
    byUniversalIdentifier: {
      [PRIVATE_WORKFLOW.universalIdentifier]: PRIVATE_WORKFLOW,
    },
  },
  flatNavigationMenuItemMaps: {
    byUniversalIdentifier: {
      [NAVIGATION_MENU_ITEM.universalIdentifier]: NAVIGATION_MENU_ITEM,
    },
  },
} as unknown as Partial<AllFlatEntityMaps>;

const OPERATION_RECORD_KEY_BY_ACTION_TYPE = {
  create: 'flatEntityToCreate',
  update: 'flatEntityToUpdate',
  delete: 'flatEntityToDelete',
} as const;

const buildOperationRecord = ({
  metadataName,
  type,
  entity,
}: {
  metadataName: AllMetadataName;
  type: WorkspaceMigrationActionType;
  entity: { universalIdentifier: string } & Record<string, unknown>;
}) =>
  ({
    [metadataName]: {
      flatEntityToCreate: {},
      flatEntityToUpdate: {},
      flatEntityToDelete: {},
      [OPERATION_RECORD_KEY_BY_ACTION_TYPE[type]]: {
        [entity.universalIdentifier]: entity,
      },
    },
  }) as unknown as AllFlatEntityOperationRecordByMetadataName;

const getReferencedUniversalIdentifiers = (
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName,
) =>
  getPrivatableEntityReferencingOperations({
    allFlatEntityOperationRecordByMetadataName,
    allFlatEntityMaps: ALL_FLAT_ENTITY_MAPS,
  }).map(
    ({
      type,
      metadataName,
      universalIdentifier,
      privatableEntityReferences,
    }) => ({
      type,
      metadataName,
      universalIdentifier,
      references: privatableEntityReferences.map(
        ({ metadataName, privatableEntity }) =>
          `${metadataName}:${privatableEntity.id}`,
      ),
    }),
  );

describe('getPrivatableEntityReferencingOperations', () => {
  it.each(['create', 'update', 'delete'] as const)(
    'returns the view that a view child %s points to',
    (type) => {
      expect(
        getReferencedUniversalIdentifiers(
          buildOperationRecord({
            metadataName: 'viewSort',
            type,
            entity: {
              universalIdentifier: 'view-sort',
              viewUniversalIdentifier: PRIVATE_VIEW.universalIdentifier,
            },
          }),
        ),
      ).toEqual([
        {
          type,
          metadataName: 'viewSort',
          universalIdentifier: 'view-sort',
          references: ['view:private-view-id'],
        },
      ]);
    },
  );

  it('returns the privatable entity itself on update', () => {
    expect(
      getReferencedUniversalIdentifiers(
        buildOperationRecord({
          metadataName: 'view',
          type: 'update',
          entity: { universalIdentifier: PRIVATE_VIEW.universalIdentifier },
        }),
      ),
    ).toEqual([
      expect.objectContaining({
        references: ['view:private-view-id', 'view:private-view-id'],
      }),
    ]);
  });

  it('returns both the requested and the existing parent when an update moves an entity', () => {
    expect(
      getReferencedUniversalIdentifiers(
        buildOperationRecord({
          metadataName: 'navigationMenuItem',
          type: 'update',
          entity: {
            ...NAVIGATION_MENU_ITEM,
            viewUniversalIdentifier: PRIVATE_VIEW.universalIdentifier,
          },
        }),
      ),
    ).toEqual([
      expect.objectContaining({
        references: ['view:private-view-id', 'view:other-private-view-id'],
      }),
    ]);
  });

  it('returns shareable parents too', () => {
    expect(
      getReferencedUniversalIdentifiers(
        buildOperationRecord({
          metadataName: 'workflowVersion',
          type: 'update',
          entity: {
            universalIdentifier: 'workflow-version',
            coreWorkflowUniversalIdentifier:
              PRIVATE_WORKFLOW.universalIdentifier,
          },
        }),
      ),
    ).toEqual([
      expect.objectContaining({ references: ['workflow:private-workflow-id'] }),
    ]);
  });

  it.each([
    {
      operation: 'a parent created in the same request',
      metadataName: 'viewSort' as const,
      entity: {
        universalIdentifier: 'view-sort',
        viewUniversalIdentifier: 'view-created-in-the-same-request',
      },
    },
    {
      operation: 'no privatable parent',
      metadataName: 'fieldMetadata' as const,
      entity: { universalIdentifier: 'field-metadata' },
    },
  ])('skips an operation on $operation', ({ metadataName, entity }) => {
    expect(
      getReferencedUniversalIdentifiers(
        buildOperationRecord({ metadataName, type: 'create', entity }),
      ),
    ).toEqual([]);
  });
});
