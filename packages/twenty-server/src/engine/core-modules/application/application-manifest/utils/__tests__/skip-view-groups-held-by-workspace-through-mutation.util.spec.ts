import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { skipViewGroupsHeldByWorkspaceThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/skip-view-groups-held-by-workspace-through-mutation.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

const buildViewGroup = (
  universalIdentifier: string,
  properties: Partial<FlatViewGroup>,
) =>
  ({
    id: universalIdentifier,
    universalIdentifier,
    viewId: 'view',
    viewUniversalIdentifier: 'view',
    fieldValue: 'TO_RESEARCH',
    isActive: true,
    overrides: null,
    ...properties,
  }) as FlatViewGroup;

const appGroup = buildViewGroup('app-group', {
  applicationUniversalIdentifier: 'app',
});
const workspaceGroup = buildViewGroup('workspace-group', {
  applicationUniversalIdentifier: 'workspace',
});

const findKeptGroups = (existingFlatViewGroups: FlatViewGroup[]) => {
  const emptyMaps = createEmptyAllFlatEntityMaps();
  const toAllUniversalFlatEntityMaps = {
    ...emptyMaps,
    flatViewMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [
        {
          id: 'view',
          universalIdentifier: 'view',
          viewGroupIds: [appGroup.id],
          viewGroupUniversalIdentifiers: [appGroup.universalIdentifier],
        } as FlatView,
      ],
      flatEntityMaps: emptyMaps.flatViewMaps,
    }),
    flatViewGroupMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [appGroup],
      flatEntityMaps: emptyMaps.flatViewGroupMaps,
    }),
  };

  skipViewGroupsHeldByWorkspaceThroughMutation({
    existingFlatViewGroupMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: existingFlatViewGroups,
      flatEntityMaps: emptyMaps.flatViewGroupMaps,
    }),
    toAllUniversalFlatEntityMapsToMutate: toAllUniversalFlatEntityMaps,
  });

  return toAllUniversalFlatEntityMaps.flatViewMaps.byUniversalIdentifier.view
    ?.viewGroupUniversalIdentifiers;
};

describe('skipViewGroupsHeldByWorkspaceThroughMutation', () => {
  it.each([
    {
      title: 'skips a group whose value the workspace already has',
      existing: [workspaceGroup],
      expected: [],
    },
    {
      title: 'drops the application group of an existing duplicate',
      existing: [workspaceGroup, appGroup],
      expected: [],
    },
    {
      title: 'keeps a group for a value the workspace does not have',
      existing: [{ ...workspaceGroup, fieldValue: 'TO_CONTACT' }],
      expected: ['app-group'],
    },
    {
      title: 'keeps the group when the workspace one is inactive',
      existing: [{ ...workspaceGroup, isActive: false }],
      expected: ['app-group'],
    },
    {
      title: 'keeps a group the workspace deactivated by regrouping the view',
      existing: [
        workspaceGroup,
        { ...appGroup, overrides: { workspace: { isActive: false } } },
      ],
      expected: ['app-group'],
    },
  ])('$title', ({ existing, expected }) => {
    expect(findKeptGroups(existing)).toEqual(expected);
  });
});
