import { ViewSortDirection } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { buildIsSameViewGroup } from 'src/engine/metadata-modules/flat-view-group/utils/build-is-same-view-group.util';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { isSameViewSort } from 'src/engine/metadata-modules/flat-view-sort/utils/is-same-view-sort.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';

const WORKSPACE = 'workspace-application';
const REMOVED = { [WORKSPACE]: { isActive: false } };

const buildViewGroup = (viewGroup: Partial<FlatViewGroup>): FlatViewGroup => {
  const fieldValue = viewGroup.fieldValue ?? 'TODO';

  return {
    id: `${fieldValue}-id`,
    universalIdentifier: fieldValue,
    workspaceId: 'workspace-id',
    applicationId: 'application-id',
    applicationUniversalIdentifier: 'application',
    viewId: 'view-id',
    viewUniversalIdentifier: 'view',
    fieldValue,
    isVisible: true,
    position: 0,
    isActive: true,
    overrides: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...viewGroup,
  };
};

const replaceViewGroups = ({
  existing,
  toRemove = [],
  toCreate = [],
  viewOverrides = null,
}: {
  existing: FlatViewGroup[];
  toRemove?: FlatViewGroup[];
  toCreate?: FlatViewGroup[];
  viewOverrides?: FlatView['overrides'];
}) =>
  replaceFlatEntities({
    metadataName: 'viewGroup',
    flatEntitiesToRemove: toRemove,
    flatEntitiesToCreate: toCreate,
    flatEntityMaps: existing.reduce<FlatEntityMaps<FlatViewGroup>>(
      (flatEntityMaps, flatEntity) =>
        addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
      createEmptyFlatEntityMaps(),
    ),
    isSameElement: buildIsSameViewGroup({
      flatViews: [
        {
          universalIdentifier: 'view',
          applicationUniversalIdentifier: 'application',
          mainGroupByFieldMetadataId: 'stage-field-id',
          overrides: viewOverrides,
        },
      ],
    }),
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE,
  });

describe('replaceFlatEntities', () => {
  it('does not reuse the group of an application for another field', () => {
    const applicationGroup = buildViewGroup({ fieldValue: '' });
    const groupOfAnotherField = buildViewGroup({
      fieldValue: '',
      universalIdentifier: 'no-priority',
      applicationUniversalIdentifier: WORKSPACE,
    });

    expect(
      replaceViewGroups({
        existing: [applicationGroup],
        toRemove: [applicationGroup],
        toCreate: [groupOfAnotherField],
        viewOverrides: {
          [WORKSPACE]: { mainGroupByFieldMetadataId: 'priority-field-id' },
        },
      }),
    ).toEqual({
      flatEntityToCreate: [groupOfAnotherField],
      flatEntityToDelete: [],
      flatEntityToUpdate: [
        {
          ...applicationGroup,
          overrides: REMOVED,
          updatedAt: expect.any(String),
        },
      ],
    });
  });

  it('deletes what the workspace owns and deactivates what an application owns', () => {
    const applicationGroup = buildViewGroup({ fieldValue: 'TODO' });
    const workspaceGroup = buildViewGroup({
      fieldValue: 'DONE',
      applicationUniversalIdentifier: WORKSPACE,
    });

    expect(
      replaceViewGroups({
        existing: [applicationGroup, workspaceGroup],
        toRemove: [applicationGroup, workspaceGroup],
      }),
    ).toEqual({
      flatEntityToCreate: [],
      flatEntityToDelete: [workspaceGroup],
      flatEntityToUpdate: [
        {
          ...applicationGroup,
          overrides: REMOVED,
          updatedAt: expect.any(String),
        },
      ],
    });
  });

  it('brings back a removed element with the new values of the workspace', () => {
    const removedGroup = buildViewGroup({ overrides: REMOVED });

    expect(
      replaceViewGroups({
        existing: [removedGroup],
        toCreate: [buildViewGroup({ universalIdentifier: 'new', position: 4 })],
      }),
    ).toEqual({
      flatEntityToCreate: [],
      flatEntityToDelete: [],
      flatEntityToUpdate: [
        {
          ...removedGroup,
          overrides: { [WORKSPACE]: { position: 4 } },
          updatedAt: expect.any(String),
        },
      ],
    });
  });

  it('keeps a value of the application cleared when the workspace brings the element back without it', () => {
    const removedSort: FlatViewSort = {
      id: 'sort-id',
      universalIdentifier: 'sort',
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
      applicationUniversalIdentifier: 'application',
      viewId: 'view-id',
      viewUniversalIdentifier: 'view',
      fieldMetadataId: 'field-id',
      fieldMetadataUniversalIdentifier: 'field',
      relationTargetFieldMetadataId: null,
      relationTargetFieldMetadataUniversalIdentifier: null,
      direction: ViewSortDirection.ASC,
      subFieldName: 'firstName',
      isActive: true,
      overrides: REMOVED,
      universalOverrides: REMOVED,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null,
    };

    const { flatEntityToUpdate } = replaceFlatEntities({
      metadataName: 'viewSort',
      flatEntitiesToRemove: [],
      flatEntitiesToCreate: [
        {
          ...removedSort,
          universalIdentifier: 'new',
          subFieldName: null,
          overrides: null,
          universalOverrides: null,
        },
      ],
      flatEntityMaps: addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: removedSort,
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
      isSameElement: isSameViewSort,
      workspaceCustomApplicationUniversalIdentifier: WORKSPACE,
    });

    expect(flatEntityToUpdate).toEqual([
      expect.objectContaining({
        universalIdentifier: 'sort',
        universalOverrides: { [WORKSPACE]: { subFieldName: null } },
      }),
    ]);
  });

  it('creates an element that only looks like an active one', () => {
    const groupToCreate = buildViewGroup({ universalIdentifier: 'new' });

    expect(
      replaceViewGroups({
        existing: [buildViewGroup({})],
        toCreate: [groupToCreate],
      }),
    ).toEqual({
      flatEntityToCreate: [groupToCreate],
      flatEntityToDelete: [],
      flatEntityToUpdate: [],
    });
  });
});
