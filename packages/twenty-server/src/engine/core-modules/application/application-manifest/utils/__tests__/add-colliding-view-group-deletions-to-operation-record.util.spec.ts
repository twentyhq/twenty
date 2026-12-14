import { addCollidingViewGroupDeletionsToOperationRecord } from 'src/engine/core-modules/application/application-manifest/utils/add-colliding-view-group-deletions-to-operation-record.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';

const APPLICATION_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-0000000000aa';
const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-0000000000bb';
const VIEW_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000001';
const OTHER_VIEW_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000002';

const buildFlatViewGroup = ({
  universalIdentifier,
  fieldValue,
  viewUniversalIdentifier = VIEW_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier = APPLICATION_UNIVERSAL_IDENTIFIER,
}: {
  universalIdentifier: string;
  fieldValue: string;
  viewUniversalIdentifier?: string;
  applicationUniversalIdentifier?: string;
}): FlatViewGroup => ({
  id: universalIdentifier,
  workspaceId: '20202020-0000-4000-8000-0000000000ff',
  universalIdentifier,
  applicationId: applicationUniversalIdentifier,
  applicationUniversalIdentifier,
  viewId: viewUniversalIdentifier,
  viewUniversalIdentifier,
  fieldValue,
  isVisible: true,
  position: 0,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
});

const toByUniversalIdentifier = (flatViewGroups: FlatViewGroup[]) =>
  Object.fromEntries(
    flatViewGroups.map((flatViewGroup) => [
      flatViewGroup.universalIdentifier,
      flatViewGroup,
    ]),
  );

const declaredOpenGroup = buildFlatViewGroup({
  universalIdentifier: '20202020-0000-4000-8000-000000000101',
  fieldValue: 'OPEN',
});

const buildOperationRecordCreating = (flatViewGroup: FlatViewGroup) => ({
  viewGroup: {
    flatEntityToCreate: toByUniversalIdentifier([flatViewGroup]),
    flatEntityToUpdate: {},
    flatEntityToDelete: {},
  },
});

describe('addCollidingViewGroupDeletionsToOperationRecord', () => {
  it.each([
    ['the same application', APPLICATION_UNIVERSAL_IDENTIFIER],
    ['another application', OTHER_APPLICATION_UNIVERSAL_IDENTIFIER],
  ])(
    'replaces a generated group owned by %s when the manifest declares its value',
    (_owner, applicationUniversalIdentifier) => {
      const generatedOpenGroup = buildFlatViewGroup({
        universalIdentifier: '20202020-0000-4000-8000-000000000201',
        fieldValue: 'OPEN',
        applicationUniversalIdentifier,
      });

      expect(
        addCollidingViewGroupDeletionsToOperationRecord({
          allFlatEntityOperationRecordByMetadataName:
            buildOperationRecordCreating(declaredOpenGroup),
          existingFlatViewGroupMaps: {
            byUniversalIdentifier: toByUniversalIdentifier([
              generatedOpenGroup,
            ]),
          },
          toFlatViewGroupMaps: {
            byUniversalIdentifier: toByUniversalIdentifier([declaredOpenGroup]),
          },
        }),
      ).toEqual({
        viewGroup: {
          flatEntityToCreate: toByUniversalIdentifier([declaredOpenGroup]),
          flatEntityToUpdate: {},
          flatEntityToDelete: toByUniversalIdentifier([generatedOpenGroup]),
        },
      });
    },
  );

  it('removes duplicates left by an earlier sync when the manifest has not changed', () => {
    const duplicatedOpenGroup = buildFlatViewGroup({
      universalIdentifier: '20202020-0000-4000-8000-000000000201',
      fieldValue: 'OPEN',
    });

    expect(
      addCollidingViewGroupDeletionsToOperationRecord({
        allFlatEntityOperationRecordByMetadataName: {},
        existingFlatViewGroupMaps: {
          byUniversalIdentifier: toByUniversalIdentifier([
            declaredOpenGroup,
            duplicatedOpenGroup,
          ]),
        },
        toFlatViewGroupMaps: {
          byUniversalIdentifier: toByUniversalIdentifier([declaredOpenGroup]),
        },
      }),
    ).toEqual({
      viewGroup: {
        flatEntityToCreate: {},
        flatEntityToUpdate: {},
        flatEntityToDelete: toByUniversalIdentifier([duplicatedOpenGroup]),
      },
    });
  });

  it('keeps declared groups, undeclared values and groups of other views', () => {
    const operationRecord = {};

    expect(
      addCollidingViewGroupDeletionsToOperationRecord({
        allFlatEntityOperationRecordByMetadataName: operationRecord,
        existingFlatViewGroupMaps: {
          byUniversalIdentifier: toByUniversalIdentifier([
            declaredOpenGroup,
            buildFlatViewGroup({
              universalIdentifier: '20202020-0000-4000-8000-000000000202',
              fieldValue: '',
            }),
            buildFlatViewGroup({
              universalIdentifier: '20202020-0000-4000-8000-000000000203',
              fieldValue: 'OPEN',
              viewUniversalIdentifier: OTHER_VIEW_UNIVERSAL_IDENTIFIER,
            }),
          ]),
        },
        toFlatViewGroupMaps: {
          byUniversalIdentifier: toByUniversalIdentifier([declaredOpenGroup]),
        },
      }),
    ).toBe(operationRecord);
  });
});
