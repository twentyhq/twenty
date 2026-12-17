import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { unauthorizedApplicationIdsSelector } from '@/auth/states/unauthorizedApplicationIdsSelector';
import { useConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/hooks/useConditionalAvailabilityCurrentUserContext';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { doesNavigationMenuItemBelongToAuthorizedApplication } from '@/navigation-menu-item/common/utils/doesNavigationMenuItemBelongToAuthorizedApplication';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuItemsData = {
  navigationMenuItems: NavigationMenuItem[];
  workspaceNavigationMenuItems: NavigationMenuItem[];
  currentWorkspaceMemberId: string | undefined;
  currentUserWorkspaceId: string | undefined;
};

export const useNavigationMenuItemsData = (): NavigationMenuItemsData => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMemberId = currentWorkspaceMember?.id;
  const unauthorizedApplicationIds = useAtomStateValue(
    unauthorizedApplicationIdsSelector,
  );
  const navigationMenuItems = useAtomStateValue(
    navigationMenuItemsSelector,
  ).filter(
    doesNavigationMenuItemBelongToAuthorizedApplication(
      unauthorizedApplicationIds,
    ),
  );
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const navigationMenuItemsDraft = useAtomStateValue(
    navigationMenuItemsDraftState,
  );
  const currentUserContext = useConditionalAvailabilityCurrentUserContext();
  const isMobile = useIsMobile();

  const userNavigationMenuItems = navigationMenuItems.filter((item) =>
    isDefined(item.userWorkspaceId),
  );

  const workspaceNavigationMenuItemsFromState =
    filterWorkspaceNavigationMenuItems(navigationMenuItems).filter((item) =>
      evaluateConditionalEvaluationNode({
        node: item.conditionalAvailability,
        context: {
          ...currentUserContext,
          device: isMobile ? 'MOBILE' : 'DESKTOP',
        },
      }),
    );

  const workspaceNavigationMenuItems =
    isLayoutCustomizationModeEnabled && isDefined(navigationMenuItemsDraft)
      ? navigationMenuItemsDraft
      : workspaceNavigationMenuItemsFromState;

  return {
    navigationMenuItems: userNavigationMenuItems,
    workspaceNavigationMenuItems,
    currentWorkspaceMemberId,
    currentUserWorkspaceId:
      currentWorkspaceMember?.userWorkspaceId ?? undefined,
  };
};
