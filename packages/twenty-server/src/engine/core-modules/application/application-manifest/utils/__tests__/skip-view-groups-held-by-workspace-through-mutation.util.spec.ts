import { ViewType } from 'twenty-shared/types';

import { skipViewGroupsHeldByWorkspaceThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/skip-view-groups-held-by-workspace-through-mutation.util';
import { buildBaseUniversalFlatView } from 'src/engine/metadata-modules/view/utils/build-base-universal-flat-view.util';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';

const appGroup: UniversalFlatViewGroup = {
  universalIdentifier: 'app-group',
  applicationUniversalIdentifier: 'app',
  viewUniversalIdentifier: 'view',
  fieldValue: 'TO_RESEARCH',
  isVisible: true,
  position: 0,
  isActive: true,
  overrides: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};
const workspaceGroup: UniversalFlatViewGroup = {
  ...appGroup,
  universalIdentifier: 'workspace-group',
  applicationUniversalIdentifier: 'workspace',
};

const findKeptGroups = (existingFlatViewGroups: UniversalFlatViewGroup[]) => {
  const toAllUniversalFlatEntityMaps = {
    flatViewMaps: {
      byUniversalIdentifier: {
        view: {
          ...buildBaseUniversalFlatView({
            objectMetadataUniversalIdentifier: 'object',
            applicationUniversalIdentifier: 'app',
            universalIdentifier: 'view',
            name: 'Prospects by stage',
            key: null,
            icon: 'IconList',
            type: ViewType.TABLE,
            position: 0,
            isSystemSideEffect: false,
          }),
          viewGroupUniversalIdentifiers: ['app-group'],
        },
      },
    },
    flatViewGroupMaps: { byUniversalIdentifier: { 'app-group': appGroup } },
  };

  skipViewGroupsHeldByWorkspaceThroughMutation({
    existingFlatViewGroupMaps: {
      byUniversalIdentifier: Object.fromEntries(
        existingFlatViewGroups.map((flatViewGroup) => [
          flatViewGroup.universalIdentifier,
          flatViewGroup,
        ]),
      ),
    },
    toAllUniversalFlatEntityMapsToMutate: toAllUniversalFlatEntityMaps,
  });

  expect(
    toAllUniversalFlatEntityMaps.flatViewMaps.byUniversalIdentifier.view
      .viewGroupUniversalIdentifiers,
  ).toEqual(
    Object.keys(
      toAllUniversalFlatEntityMaps.flatViewGroupMaps.byUniversalIdentifier,
    ),
  );

  return Object.keys(
    toAllUniversalFlatEntityMaps.flatViewGroupMaps.byUniversalIdentifier,
  );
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
