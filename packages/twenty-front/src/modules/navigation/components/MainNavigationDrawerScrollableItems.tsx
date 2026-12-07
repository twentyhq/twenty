import { GettingStartedOpenedSection } from '@/getting-started/components/GettingStartedOpenedSection';
import { MainNavigationDrawerEmptyState } from '@/navigation/components/MainNavigationDrawerEmptyState';
import { useMainNavigationDrawerEmptyState } from '@/navigation/hooks/useMainNavigationDrawerEmptyState';
import { NavigationDrawerOpenedSection } from '@/navigation-menu-item/display/sections/components/NavigationDrawerOpenedSection';
import { NAVIGATION_DRAWER_SECTIONS_GAP } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerSectionsGap';
import { NavigationDrawerWorkspaceSectionSkeletonLoader } from '@/object-metadata/components/NavigationDrawerWorkspaceSectionSkeletonLoader';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

import { styled } from '@linaria/react';
import { lazy, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';

const FavoritesSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/favorites/components/FavoritesSectionDispatcher').then(
    (module) => ({
      default: module.FavoritesSectionDispatcher,
    }),
  ),
);

const WorkspaceSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionDispatcher').then(
    (module) => ({
      default: module.WorkspaceSectionDispatcher,
    }),
  ),
);

const NavigationMenuTabContent = lazy(() =>
  import('@/navigation-menu-item/display/containers/components/NavigationMenuTabContent').then(
    (module) => ({
      default: module.NavigationMenuTabContent,
    }),
  ),
);

const StyledScrollableItemsContainer = styled.div<{ isFullHeight: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${NAVIGATION_DRAWER_SECTIONS_GAP};
  height: ${({ isFullHeight }) => (isFullHeight ? '100%' : 'auto')};
`;

export const MainNavigationDrawerScrollableItems = () => {
  const { activeNavigationMenuTab, emptyStateReason, isEditingEmptyTab } =
    useMainNavigationDrawerEmptyState();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const isNavigationContentShown = !isDefined(emptyStateReason);
  const isEmptyStateShown = !isNavigationContentShown || isEditingEmptyTab;

  const emptyState = isEmptyStateShown && (
    <MainNavigationDrawerEmptyState
      reason={emptyStateReason ?? 'empty-tab'}
      containerId={activeNavigationMenuTab?.id ?? null}
    />
  );

  if (isDefined(activeNavigationMenuTab)) {
    return (
      <StyledScrollableItemsContainer isFullHeight={isEmptyStateShown}>
        <NavigationDrawerOpenedSection />
        <GettingStartedOpenedSection />
        {isNavigationContentShown && (
          <Suspense
            fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}
          >
            <NavigationMenuTabContent
              key={activeNavigationMenuTab.id}
              containerId={activeNavigationMenuTab.id}
            />
          </Suspense>
        )}
        {emptyState}
      </StyledScrollableItemsContainer>
    );
  }

  return (
    <StyledScrollableItemsContainer isFullHeight={isEmptyStateShown}>
      <NavigationDrawerOpenedSection />
      <GettingStartedOpenedSection />
      {isNavigationContentShown && (
        <Suspense fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}>
          {!isCustomizableSidebarEnabled && <FavoritesSectionDispatcher />}
          {isCustomizableSidebarEnabled ? (
            <NavigationMenuTabContent containerId={null} />
          ) : (
            <WorkspaceSectionDispatcher />
          )}
        </Suspense>
      )}
      {emptyState}
    </StyledScrollableItemsContainer>
  );
};
