import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/utils/fill-availability-native-page-key-of-cached-flat-command-menu-item.util';

const CREATED_AT = '2026-01-01T00:00:00.000Z';

const FLAT_COMMAND_MENU_ITEM: FlatCommandMenuItem = {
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

const {
  availabilityNativePageKey: _availabilityNativePageKey,
  ...entryCachedBefore272
} = FLAT_COMMAND_MENU_ITEM;

describe('fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem', () => {
  it('should derive the native page key from the legacy key of an entry cached before 2.72', () => {
    expect(
      fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem({
        ...entryCachedBefore272,
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual(FLAT_COMMAND_MENU_ITEM);
  });

  it('should leave an unscoped entry cached before 2.72 unscoped', () => {
    expect(
      fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem({
        ...entryCachedBefore272,
        availabilityCoreObjectName: null,
      }),
    ).toEqual({ ...FLAT_COMMAND_MENU_ITEM, availabilityNativePageKey: null });
  });

  it('should keep the native page key of a current entry', () => {
    expect(
      fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem({
        ...FLAT_COMMAND_MENU_ITEM,
        availabilityNativePageKey: null,
      }),
    ).toEqual({ ...FLAT_COMMAND_MENU_ITEM, availabilityNativePageKey: null });
  });
});
