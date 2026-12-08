import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/utils/fill-availability-native-page-key-of-cached-flat-command-menu-item-maps.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const CREATED_AT = '2026-01-01T00:00:00.000Z';

const CREATE_WORKFLOW_COMMAND_MENU_ITEM: FlatCommandMenuItem = {
  workspaceId: '20202020-1111-4111-8111-111111111111',
  applicationId: '20202020-2222-4222-8222-222222222222',
  applicationUniversalIdentifier: '20202020-3333-4333-8333-333333333333',
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  id: 'create-workflow-command-id',
  universalIdentifier: '20202020-4444-4444-8444-444444444444',
  label: 'Create Workflow',
  shortLabel: 'Create',
  icon: 'IconPlus',
  position: 0,
  isPinned: true,
  isActive: true,
  isSystemSideEffect: false,
  engineComponentKey: EngineComponentKey.CREATE_NEW_RECORD,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
  conditionalAvailabilityExpression: null,
  conditionalPinnedExpression: null,
  availabilityNativePageKey: 'workflows',
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  hotKeys: null,
  payload: null,
  overrides: null,
  universalOverrides: null,
};

const GO_TO_PEOPLE_COMMAND_MENU_ITEM: FlatCommandMenuItem = {
  ...CREATE_WORKFLOW_COMMAND_MENU_ITEM,
  id: 'go-to-people-command-id',
  universalIdentifier: '20202020-5555-4555-8555-555555555555',
  label: 'Go to People',
  availabilityNativePageKey: null,
};

const buildFlatCommandMenuItemMaps = (
  flatCommandMenuItems: FlatCommandMenuItem[],
) => {
  const flatCommandMenuItemMaps = createEmptyFlatEntityMaps();

  for (const flatCommandMenuItem of flatCommandMenuItems) {
    addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
      flatEntity: flatCommandMenuItem,
      flatEntityMapsToMutate: flatCommandMenuItemMaps,
    });
  }

  return flatCommandMenuItemMaps;
};

const toEntryCachedBefore272 = ({
  availabilityNativePageKey,
  ...flatCommandMenuItem
}: FlatCommandMenuItem): FlatCommandMenuItem =>
  JSON.parse(
    JSON.stringify({
      ...flatCommandMenuItem,
      availabilityCoreObjectName:
        availabilityNativePageKey === 'workflows' ? 'workflow' : null,
    }),
  );

describe('fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItemMaps', () => {
  it('should derive the native page key from the legacy key of entries cached before 2.72', () => {
    const currentFlatCommandMenuItemMaps = buildFlatCommandMenuItemMaps([
      CREATE_WORKFLOW_COMMAND_MENU_ITEM,
      GO_TO_PEOPLE_COMMAND_MENU_ITEM,
    ]);

    expect(
      fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItemMaps(
        buildFlatCommandMenuItemMaps([
          toEntryCachedBefore272(CREATE_WORKFLOW_COMMAND_MENU_ITEM),
          toEntryCachedBefore272(GO_TO_PEOPLE_COMMAND_MENU_ITEM),
        ]),
      ),
    ).toEqual(currentFlatCommandMenuItemMaps);
  });

  it('should keep the native page key of current entries', () => {
    const flatCommandMenuItemMaps = buildFlatCommandMenuItemMaps([
      CREATE_WORKFLOW_COMMAND_MENU_ITEM,
      GO_TO_PEOPLE_COMMAND_MENU_ITEM,
    ]);

    expect(
      fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItemMaps(
        flatCommandMenuItemMaps,
      ),
    ).toEqual(flatCommandMenuItemMaps);
  });
});
