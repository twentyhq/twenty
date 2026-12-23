import { takeOverCollidingViewGroupsInOperationRecord } from 'src/engine/core-modules/application/application-manifest/utils/take-over-colliding-view-groups-in-operation-record.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';
import { isDefined } from 'twenty-shared/utils';

const APPLICATION_UNIVERSAL_IDENTIFIER = '20202020-aaaa-4aaa-8aaa-000000000001';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-bbbb-4bbb-8bbb-000000000002';
const VIEW_UNIVERSAL_IDENTIFIER = '20202020-cccc-4ccc-8ccc-000000000003';
const STAGE_FIELD_ID = '20202020-ffff-4fff-8fff-000000000011';
const STAGE_FIELD_UNIVERSAL_IDENTIFIER = '20202020-ffff-4fff-8fff-000000000012';
const PRIORITY_FIELD_ID = '20202020-ffff-4fff-8fff-000000000021';
const PRIORITY_FIELD_UNIVERSAL_IDENTIFIER =
  '20202020-ffff-4fff-8fff-000000000022';

const buildDeclaredViewGroup = ({
  universalIdentifier,
  fieldValue,
  overrides = null,
}: {
  universalIdentifier: string;
  fieldValue: string;
  overrides?: UniversalFlatViewGroup['overrides'];
}): UniversalFlatViewGroup => ({
  universalIdentifier,
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  viewUniversalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
  fieldValue,
  isVisible: true,
  position: 0,
  isActive: true,
  overrides,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
});

const buildWorkspaceViewGroup = ({
  universalIdentifier,
  fieldValue,
  isVisible = true,
  position = 0,
  applicationUniversalIdentifier = WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  overrides = null,
}: {
  universalIdentifier: string;
  fieldValue: string;
  isVisible?: boolean;
  position?: number;
  applicationUniversalIdentifier?: string;
  overrides?: FlatViewGroup['overrides'];
}): FlatViewGroup => ({
  id: universalIdentifier,
  universalIdentifier,
  applicationId: applicationUniversalIdentifier,
  applicationUniversalIdentifier,
  workspaceId: '20202020-dddd-4ddd-8ddd-000000000004',
  viewId: VIEW_UNIVERSAL_IDENTIFIER,
  viewUniversalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
  fieldValue,
  isVisible,
  position,
  isActive: true,
  overrides,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  deletedAt: null,
});

const toMaps = <TViewGroup extends { universalIdentifier: string }>(
  viewGroups: TViewGroup[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    viewGroups.map((viewGroup) => [viewGroup.universalIdentifier, viewGroup]),
  ),
});

const takeOver = ({
  existing,
  declared,
  created = declared,
  workspaceGroupByFieldId,
  declaredGroupByFieldUniversalIdentifier = STAGE_FIELD_UNIVERSAL_IDENTIFIER,
}: {
  existing: FlatViewGroup[];
  declared: UniversalFlatViewGroup[];
  created?: UniversalFlatViewGroup[];
  workspaceGroupByFieldId?: string;
  declaredGroupByFieldUniversalIdentifier?: string;
}) =>
  takeOverCollidingViewGroupsInOperationRecord({
    allFlatEntityOperationRecordByMetadataName: {
      viewGroup: {
        flatEntityToCreate: toMaps(created).byUniversalIdentifier,
        flatEntityToUpdate: {},
        flatEntityToDelete: {},
      },
    },
    existingFlatViewGroupMaps: toMaps(existing),
    existingFlatViewMaps: {
      byUniversalIdentifier: {
        [VIEW_UNIVERSAL_IDENTIFIER]: {
          mainGroupByFieldMetadataId: STAGE_FIELD_ID,
          applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
          overrides: isDefined(workspaceGroupByFieldId)
            ? {
                [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
                  mainGroupByFieldMetadataId: workspaceGroupByFieldId,
                },
              }
            : null,
        },
      },
    },
    existingFlatFieldMetadataMaps: {
      universalIdentifierById: {
        [STAGE_FIELD_ID]: STAGE_FIELD_UNIVERSAL_IDENTIFIER,
        [PRIORITY_FIELD_ID]: PRIORITY_FIELD_UNIVERSAL_IDENTIFIER,
      },
    },
    toFlatViewGroupMaps: toMaps(declared),
    toFlatViewMaps: {
      byUniversalIdentifier: {
        [VIEW_UNIVERSAL_IDENTIFIER]: {
          mainGroupByFieldMetadataUniversalIdentifier:
            declaredGroupByFieldUniversalIdentifier,
        },
      },
    },
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  }).viewGroup;

describe('takeOverCollidingViewGroupsInOperationRecord', () => {
  const declaredToResearch = buildDeclaredViewGroup({
    universalIdentifier: '20202020-aaaa-4aaa-8aaa-000000000101',
    fieldValue: 'TO_RESEARCH',
  });

  it('leaves the operations as they are when no value is taken', () => {
    const workspaceToContact = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000201',
      fieldValue: 'TO_CONTACT',
    });

    expect(
      takeOver({
        existing: [workspaceToContact],
        declared: [declaredToResearch],
      }),
    ).toEqual({
      flatEntityToCreate: toMaps([declaredToResearch]).byUniversalIdentifier,
      flatEntityToUpdate: {},
      flatEntityToDelete: {},
    });
  });

  it('deletes the workspace group and keeps its visibility and position on the declared one', () => {
    const workspaceToResearch = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000202',
      fieldValue: 'TO_RESEARCH',
      isVisible: false,
      position: 7,
    });

    const result = takeOver({
      existing: [workspaceToResearch],
      declared: [declaredToResearch],
    });

    expect(result?.flatEntityToDelete).toEqual({
      [workspaceToResearch.universalIdentifier]: workspaceToResearch,
    });
    expect(
      result?.flatEntityToCreate[declaredToResearch.universalIdentifier]
        ?.overrides,
    ).toEqual({
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
        isVisible: false,
        position: 7,
      },
    });
  });

  it('adds no override when the workspace group matches the declared one', () => {
    const result = takeOver({
      existing: [
        buildWorkspaceViewGroup({
          universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000203',
          fieldValue: 'TO_RESEARCH',
        }),
      ],
      declared: [declaredToResearch],
    });

    expect(
      result?.flatEntityToCreate[declaredToResearch.universalIdentifier]
        ?.overrides,
    ).toBeNull();
  });

  it('only carries the workspace customization of a group owned by another application', () => {
    const otherApplicationToResearch = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000204',
      fieldValue: 'TO_RESEARCH',
      position: 4,
      applicationUniversalIdentifier: '20202020-eeee-4eee-8eee-000000000005',
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          isVisible: false,
        },
      },
    });

    const result = takeOver({
      existing: [otherApplicationToResearch],
      declared: [declaredToResearch],
    });

    expect(
      result?.flatEntityToCreate[declaredToResearch.universalIdentifier]
        ?.overrides,
    ).toEqual({
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { isVisible: false },
    });
  });

  it('ignores an inactive group, as after the workspace regrouped the view', () => {
    const regroupedToResearch = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000205',
      fieldValue: 'TO_RESEARCH',
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          isActive: false,
        },
      },
    });

    expect(
      takeOver({
        existing: [regroupedToResearch],
        declared: [declaredToResearch],
      })?.flatEntityToDelete,
    ).toEqual({});
  });

  it('leaves the workspace groups of a view it regrouped by another field', () => {
    const priorityGroup = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000207',
      fieldValue: 'TO_RESEARCH',
    });

    expect(
      takeOver({
        existing: [priorityGroup],
        declared: [declaredToResearch],
        workspaceGroupByFieldId: PRIORITY_FIELD_ID,
      })?.flatEntityToDelete,
    ).toEqual({});
  });

  it('takes over once the application groups its view by the field the workspace picked', () => {
    const priorityGroup = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000208',
      fieldValue: 'TO_RESEARCH',
    });

    expect(
      Object.keys(
        takeOver({
          existing: [priorityGroup],
          declared: [declaredToResearch],
          workspaceGroupByFieldId: PRIORITY_FIELD_ID,
          declaredGroupByFieldUniversalIdentifier:
            PRIORITY_FIELD_UNIVERSAL_IDENTIFIER,
        })?.flatEntityToDelete ?? {},
      ),
    ).toEqual([priorityGroup.universalIdentifier]);
  });

  it('updates an unchanged declared group, keeping its own workspace override first', () => {
    const declaredWithOverride = buildDeclaredViewGroup({
      universalIdentifier: '20202020-aaaa-4aaa-8aaa-000000000102',
      fieldValue: 'TO_RESEARCH',
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { position: 2 },
      },
    });
    const duplicate = buildWorkspaceViewGroup({
      universalIdentifier: '20202020-bbbb-4bbb-8bbb-000000000206',
      fieldValue: 'TO_RESEARCH',
      isVisible: false,
      position: 9,
    });

    const result = takeOver({
      existing: [duplicate],
      declared: [declaredWithOverride],
      created: [],
    });

    expect(
      result?.flatEntityToUpdate[declaredWithOverride.universalIdentifier]
        ?.overrides,
    ).toEqual({
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
        position: 2,
        isVisible: false,
      },
    });
    expect(Object.keys(result?.flatEntityToDelete ?? {})).toEqual([
      duplicate.universalIdentifier,
    ]);
  });
});
