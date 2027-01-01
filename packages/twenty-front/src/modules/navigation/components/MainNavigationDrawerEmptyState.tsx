import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconPaint } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { MainNavigationDrawerEmptyStateIllustration } from '@/navigation/components/MainNavigationDrawerEmptyStateIllustration';
import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { NavigationMenuAddSectionButton } from '@/navigation-menu-item/edit/components/NavigationMenuAddSectionButton';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { type MainNavigationDrawerEmptyStateReason } from '@/navigation/types/MainNavigationDrawerEmptyStateReason';
import { EmptyState } from '@/ui/feedback/empty-state/components/EmptyState';

const StyledContainer = styled.div`
  box-sizing: border-box;
  display: flex;
  flex: 1;
  padding: 0 ${themeCssVariables.spacing[4]};
`;

const StyledDescription = styled(EmptyState.Description)`
  text-wrap: balance;
`;

type MainNavigationDrawerEmptyStateProps = {
  reason: MainNavigationDrawerEmptyStateReason;
  containerId: string | null;
};

export const MainNavigationDrawerEmptyState = ({
  reason,
  containerId,
}: MainNavigationDrawerEmptyStateProps) => {
  const { t } = useLingui();
  const canCustomizeSidebar = useCanCustomizeSidebar();
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();
  const setCurrentNavigationMenuTabId = useSetAtomState(
    currentNavigationMenuTabIdState,
  );

  const handleCustomizeClick = () => {
    setCurrentNavigationMenuTabId(containerId);
    enterLayoutCustomizationMode();
  };

  const isEmptyTabForEditor =
    reason === 'empty-tab' &&
    (canCustomizeSidebar || isNavigationCustomizationEnabled);

  const title = isEmptyTabForEditor ? t`Empty tab` : t`Tab not shared`;

  const getDescription = () => {
    if (!isEmptyTabForEditor && !canCustomizeSidebar) {
      return t`You don't have access to anything in this tab.`;
    }

    return reason === 'empty-tab'
      ? t`Add objects, views or links to this tab.`
      : t`Visibility rules hide this tab's content from your role.`;
  };

  return (
    <StyledContainer>
      <EmptyState.Root>
        <MainNavigationDrawerEmptyStateIllustration
          isLocked={!isEmptyTabForEditor}
        />
        <EmptyState.Content>
          <EmptyState.Title>{title}</EmptyState.Title>
          <StyledDescription>{getDescription()}</StyledDescription>
        </EmptyState.Content>
        {isNavigationCustomizationEnabled && (
          <EmptyState.Actions>
            <NavigationMenuAddSectionButton
              containerId={containerId}
              variant="button"
            />
          </EmptyState.Actions>
        )}
        {canCustomizeSidebar && !isNavigationCustomizationEnabled && (
          <EmptyState.Actions>
            <Button
              startIcon={<IconPaint />}
              variant="outline"
              onClick={handleCustomizeClick}
            >
              {t`Customize tab`}
            </Button>
          </EmptyState.Actions>
        )}
      </EmptyState.Root>
    </StyledContainer>
  );
};
