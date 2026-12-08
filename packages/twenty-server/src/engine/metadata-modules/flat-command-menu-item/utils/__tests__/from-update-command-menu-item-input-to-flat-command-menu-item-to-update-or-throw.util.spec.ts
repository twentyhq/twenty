import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromUpdateCommandMenuItemInputToFlatCommandMenuItemToUpdateOrThrow } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-update-command-menu-item-input-to-flat-command-menu-item-to-update-or-throw.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-5555-4555-8555-555555555555';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const CLEARED_SCOPE_OVERRIDES = {
  [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
    availabilityNativePageKey: null,
  },
};

const SEE_RUNS_COMMAND_MENU_ITEM: FlatCommandMenuItem = {
  workspaceId: '20202020-1111-4111-8111-111111111111',
  applicationId: '20202020-2222-4222-8222-222222222222',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  id: 'see-runs-command-id',
  universalIdentifier: '20202020-4444-4444-8444-444444444444',
  label: 'See Runs',
  shortLabel: 'See Runs',
  icon: 'IconHistoryToggle',
  position: 0,
  isPinned: true,
  isActive: true,
  isSystemSideEffect: false,
  engineComponentKey: EngineComponentKey.SEE_RUNS_WORKFLOW,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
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
  overrides: CLEARED_SCOPE_OVERRIDES,
  universalOverrides: CLEARED_SCOPE_OVERRIDES,
};

const {
  availabilityNativePageKey: _availabilityNativePageKey,
  ...entryFields
} = SEE_RUNS_COMMAND_MENU_ITEM;

const ENTRY_CACHED_BEFORE_272 = JSON.parse(
  JSON.stringify({
    ...entryFields,
    availabilityCoreObjectName: 'workflow',
    overrides: {
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
        availabilityNativePageKey: null,
        availabilityCoreObjectName: null,
      },
    },
  }),
);

const restoreWorkflowsScope = (cachedEntry: FlatCommandMenuItem) => {
  const flatCommandMenuItemMaps = createEmptyFlatEntityMaps();

  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: cachedEntry,
    flatEntityMapsToMutate: flatCommandMenuItemMaps,
  });

  return fromUpdateCommandMenuItemInputToFlatCommandMenuItemToUpdateOrThrow({
    flatCommandMenuItemMaps,
    updateCommandMenuItemInput: {
      id: cachedEntry.id,
      availabilityNativePageKey: 'workflows',
    },
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
    flatPageLayoutMaps: createEmptyFlatEntityMaps(),
    callerApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  });
};

describe('fromUpdateCommandMenuItemInputToFlatCommandMenuItemToUpdateOrThrow', () => {
  it('should drop the scope override when restoring the default scope', () => {
    expect(
      restoreWorkflowsScope(SEE_RUNS_COMMAND_MENU_ITEM).overrides,
    ).toBeNull();
  });

  it('should drop the scope override when the item was cached before 2.72', () => {
    expect(restoreWorkflowsScope(ENTRY_CACHED_BEFORE_272).overrides).toBeNull();
  });
});
