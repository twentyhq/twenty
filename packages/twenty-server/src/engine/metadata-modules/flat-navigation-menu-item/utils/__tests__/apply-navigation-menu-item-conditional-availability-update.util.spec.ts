import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { applyNavigationMenuItemConditionalAvailabilityUpdate } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/apply-navigation-menu-item-conditional-availability-update.util';

const CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = 'custom-application';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER = 'standard-application';
const NOW = '2026-12-06T00:00:00.000Z';

const ADMIN_ONLY_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: 'admin-role' },
};

const buildFlatNavigationMenuItem = (
  properties: Partial<FlatNavigationMenuItem>,
): FlatNavigationMenuItem => ({
  id: 'opportunities',
  type: NavigationMenuItemType.OBJECT,
  universalIdentifier: 'opportunities-universal-identifier',
  applicationId: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  userWorkspaceId: null,
  targetRecordId: null,
  targetObjectMetadataId: 'opportunity-object-id',
  targetObjectMetadataUniversalIdentifier: 'opportunity-object',
  viewId: null,
  viewUniversalIdentifier: null,
  parentId: null,
  parentUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  agentChatChannelId: null,
  agentChatChannelUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  name: null,
  link: null,
  nativePageKey: null,
  builtInSectionKey: null,
  visibleItemLimit: null,
  conditionalAvailability: null,
  icon: null,
  color: null,
  position: 0,
  isActive: true,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  ...properties,
});

describe('applyNavigationMenuItemConditionalAvailabilityUpdate', () => {
  it('should write the rule on an item the workspace owns', () => {
    const result = applyNavigationMenuItemConditionalAvailabilityUpdate({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({}),
      conditionalAvailability: ADMIN_ONLY_RULE,
      workspaceCustomApplicationUniversalIdentifier:
        CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(result.conditionalAvailability).toEqual(ADMIN_ONLY_RULE);
    expect(result.overrides).toBeNull();
  });

  it('should store the rule as an override on a standard item', () => {
    const result = applyNavigationMenuItemConditionalAvailabilityUpdate({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        applicationUniversalIdentifier:
          STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
      conditionalAvailability: ADMIN_ONLY_RULE,
      workspaceCustomApplicationUniversalIdentifier:
        CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(result.conditionalAvailability).toBeNull();
    expect(result.overrides).toEqual({
      [CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
        conditionalAvailability: ADMIN_ONLY_RULE,
      },
    });
  });

  it('should drop the override when a standard item goes back to everyone', () => {
    const result = applyNavigationMenuItemConditionalAvailabilityUpdate({
      flatNavigationMenuItem: buildFlatNavigationMenuItem({
        applicationUniversalIdentifier:
          STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        overrides: {
          [CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            conditionalAvailability: ADMIN_ONLY_RULE,
          },
        },
      }),
      conditionalAvailability: null,
      workspaceCustomApplicationUniversalIdentifier:
        CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(result.conditionalAvailability).toBeNull();
    expect(result.overrides?.[CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]).toBe(
      undefined,
    );
  });
});
