import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { MultiWorkspaceDropdownClickableComponent } from '@/navigation/components/MultiWorkspaceDropdown/internal/MultiWorkspaceDropdownClickableComponent';
import { MultiWorkspaceDropdownDefaultComponents } from '@/navigation/components/MultiWorkspaceDropdown/internal/MultiWorkspaceDropdownDefaultComponents';
import { MultiWorkspaceDropdownOpenRecordInComponents } from '@/navigation/components/MultiWorkspaceDropdown/internal/MultiWorkspaceDropdownOpenRecordInComponents';
import { MultiWorkspaceDropdownThemesComponents } from '@/navigation/components/MultiWorkspaceDropdown/internal/MultiWorkspaceDropdownThemesComponents';
import { MultiWorkspaceDropdownWorkspacesListComponents } from '@/navigation/components/MultiWorkspaceDropdown/internal/MultiWorkspaceDropdownWorkspacesListComponents';
import { MULTI_WORKSPACE_DROPDOWN_ID } from '@/navigation/constants/MultiWorkspaceDropdownId';
import { MULTI_WORKSPACE_DROPDOWN_MOBILE_BOUNDARY_PADDING } from '@/navigation/constants/MultiWorkspaceDropdownMobileBoundaryPadding';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useIsMobile } from 'twenty-ui/utilities';

const StyledTrigger = styled.div<{ shouldHideLabel: boolean }>`
  width: ${({ shouldHideLabel }) => (shouldHideLabel ? 'auto' : '100%')};
`;

type MultiWorkspaceDropdownButtonProps = {
  shouldHideLabel?: boolean;
};

export const MultiWorkspaceDropdownButton = ({
  shouldHideLabel = false,
}: MultiWorkspaceDropdownButtonProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <DropdownRoot dropdownId={MULTI_WORKSPACE_DROPDOWN_ID} type="menu">
      <Tooltip
        content={t`Finish editing the layout to open this menu`}
        disabled={!isLayoutCustomizationModeEnabled}
        delay={TooltipDelay.noDelay}
        side="bottom"
        disableHoverablePopup
      >
        <Dropdown.Trigger
          nativeButton={false}
          disabled={isLayoutCustomizationModeEnabled}
          render={<StyledTrigger shouldHideLabel={shouldHideLabel} />}
        >
          <MultiWorkspaceDropdownClickableComponent
            disabled={isLayoutCustomizationModeEnabled}
            shouldHideLabel={shouldHideLabel}
          />
        </Dropdown.Trigger>
      </Tooltip>
      <DropdownContent
        side="bottom"
        align="start"
        sideOffset={shouldHideLabel ? 4 : -31}
        alignOffset={shouldHideLabel ? 0 : -5}
        collisionPadding={
          isMobile ? MULTI_WORKSPACE_DROPDOWN_MOBILE_BOUNDARY_PADDING : 0
        }
      >
        <Dropdown.Page id="root">
          <MultiWorkspaceDropdownDefaultComponents />
        </Dropdown.Page>
        <Dropdown.Page id="themes" type="picker">
          <MultiWorkspaceDropdownThemesComponents />
        </Dropdown.Page>
        <Dropdown.Page id="open-record-in" type="picker">
          <MultiWorkspaceDropdownOpenRecordInComponents />
        </Dropdown.Page>
        <Dropdown.Page id="workspaces-list" type="picker">
          <MultiWorkspaceDropdownWorkspacesListComponents />
        </Dropdown.Page>
      </DropdownContent>
    </DropdownRoot>
  );
};
