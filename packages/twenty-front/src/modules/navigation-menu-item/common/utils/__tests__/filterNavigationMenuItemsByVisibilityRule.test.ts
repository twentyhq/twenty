import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { type NavigationMenuItemVisibilityContext } from '@/navigation-menu-item/common/types/NavigationMenuItemVisibilityContext';
import { filterNavigationMenuItemsByVisibilityRule } from '@/navigation-menu-item/common/utils/filterNavigationMenuItemsByVisibilityRule';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const ADMIN_ROLE_ID = 'admin-role';

const ADMIN_ONLY_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  operator: 'EQUAL',
  right: { type: 'LITERAL', value: ADMIN_ROLE_ID },
};

const DESKTOP_ONLY_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  left: { type: 'VARIABLE', path: 'device' },
  operator: 'EQUAL',
  right: { type: 'LITERAL', value: 'DESKTOP' },
};

const NAVIGATION_MENU_ITEMS = [
  { id: 'companies', conditionalAvailability: null },
  { id: 'campaigns', conditionalAvailability: ADMIN_ONLY_RULE },
  { id: 'dashboards', conditionalAvailability: DESKTOP_ONLY_RULE },
];

const buildContext = ({
  isFeatureFlagEnabled = true,
  roleUniversalIdentifier = 'member-role',
  device = 'DESKTOP',
}: {
  isFeatureFlagEnabled?: boolean;
  roleUniversalIdentifier?: string;
  device?: NavigationMenuItemVisibilityContext['device'];
} = {}): NavigationMenuItemVisibilityContext => ({
  featureFlags: {
    [FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED]:
      isFeatureFlagEnabled,
  },
  permissionFlags: {},
  currentRole: {
    universalIdentifier: roleUniversalIdentifier,
    readableObjectUniversalIdentifiers: [],
    updatableObjectUniversalIdentifiers: [],
  },
  currentWorkspaceMember: { id: 'workspace-member' },
  device,
});

const getVisibleIds = (context: NavigationMenuItemVisibilityContext) =>
  filterNavigationMenuItemsByVisibilityRule({
    navigationMenuItems: NAVIGATION_MENU_ITEMS,
    context,
  }).map((navigationMenuItem) => navigationMenuItem.id);

describe('filterNavigationMenuItemsByVisibilityRule', () => {
  it('should hide items whose rule does not match the current role', () => {
    expect(getVisibleIds(buildContext())).toEqual(['companies', 'dashboards']);
  });

  it('should show items whose rule matches the current role', () => {
    expect(
      getVisibleIds(buildContext({ roleUniversalIdentifier: ADMIN_ROLE_ID })),
    ).toEqual(['companies', 'campaigns', 'dashboards']);
  });

  it('should hide desktop-only items on mobile', () => {
    expect(getVisibleIds(buildContext({ device: 'MOBILE' }))).toEqual([
      'companies',
    ]);
  });

  it('should ignore rules when the feature flag is off', () => {
    expect(
      getVisibleIds(
        buildContext({ isFeatureFlagEnabled: false, device: 'MOBILE' }),
      ),
    ).toEqual(['companies', 'campaigns', 'dashboards']);
  });
});
