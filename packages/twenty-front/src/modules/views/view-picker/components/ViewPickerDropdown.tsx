import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { StyledDropdownButtonContainer } from '@/ui/layout/dropdown/components/StyledDropdownButtonContainer';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetRecordIndexTotalCount } from '@/views/hooks/internal/useGetRecordIndexTotalCount';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { InboxViewPicker } from '@/views/view-picker/components/InboxViewPicker';
import { ViewPickerContentCreateMode } from '@/views/view-picker/components/ViewPickerContentCreateMode';
import { ViewPickerContentEditMode } from '@/views/view-picker/components/ViewPickerContentEditMode';
import { ViewPickerContentEffect } from '@/views/view-picker/components/ViewPickerContentEffect';
import { ViewPickerListContent } from '@/views/view-picker/components/ViewPickerListContent';
import { useUpdateViewFromCurrentState } from '@/views/view-picker/hooks/useUpdateViewFromCurrentState';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';
import { getViewPickerDropdownId } from '@/views/view-picker/utils/getViewPickerDropdownId';
import { styled } from '@linaria/react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { IconChevronDown, IconList } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { MOBILE_VIEWPORT, useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledIconContainer = styled.span`
  display: flex;
  flex-shrink: 0;
`;

const StyledDropdownLabelAdornments = styled.span`
  align-items: center;
  color: ${themeCssVariables.grayScale.gray8};
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  margin-left: ${themeCssVariables.spacing[1]};
`;

const StyledViewName = styled.span`
  margin-left: ${themeCssVariables.spacing[1]};
  max-width: 130px;
  min-width: 0;
  overflow: hidden;
  @media (max-width: 375px) {
    max-width: 90px;
  }
  @media (min-width: 376px) and (max-width: ${MOBILE_VIEWPORT}px) {
    max-width: 110px;
  }
`;

const CurrentViewButton = ({ isOpen }: { isOpen: boolean }) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { currentView } = useGetCurrentViewOnly();
  const { totalCount } = useGetRecordIndexTotalCount();
  const { formatNumber } = useNumberFormat();
  const { getIcon } = useIcons();
  const CurrentViewIcon = getIcon(currentView?.icon);

  return (
    <StyledDropdownButtonContainer isUnfolded={isOpen}>
      <StyledIconContainer>
        {isDefined(currentView) && isDefined(CurrentViewIcon) ? (
          <CurrentViewIcon size={theme.icon.size.md} />
        ) : (
          <IconList size={theme.icon.size.md} />
        )}
      </StyledIconContainer>
      <StyledViewName>
        <OverflowingTextWithTooltip text={currentView?.name ?? t`All`} />
      </StyledViewName>
      <StyledDropdownLabelAdornments>
        {isDefined(totalCount) && <>· {formatNumber(totalCount)} </>}
        <IconChevronDown size={theme.icon.size.sm} />
      </StyledDropdownLabelAdornments>
    </StyledDropdownButtonContainer>
  );
};

export const ViewPickerDropdown = () => {
  const { updateViewFromCurrentState } = useUpdateViewFromCurrentState();
  const { recordIndexId, objectNameSingular } = useRecordIndexContextOrThrow();
  const isInbox = objectNameSingular === StandardObjectNameSingular.InboxThread;
  const dropdownId = getViewPickerDropdownId(recordIndexId);

  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );

  const { viewPickerMode, setViewPickerMode } = useViewPickerMode();

  const handleClose = async () => {
    if (isDropdownOpen && viewPickerMode === 'edit') {
      await updateViewFromCurrentState();
    }
    setViewPickerMode('list');
  };

  return (
    <Dropdown
      dropdownId={dropdownId}
      dropdownOffset={{ x: 0, y: 8 }}
      dropdownPlacement="bottom-start"
      onClickOutside={handleClose}
      clickableComponentWidth={isInbox ? '100%' : 'auto'}
      clickableComponentRole={isInbox ? 'presentation' : 'button'}
      disableClickForClickableComponent={isInbox}
      clickableComponent={
        isInbox ? (
          <InboxViewPicker isOpen={isDropdownOpen} onClose={handleClose} />
        ) : (
          <CurrentViewButton isOpen={isDropdownOpen} />
        )
      }
      dropdownComponents={(() => {
        switch (viewPickerMode) {
          case 'list':
            return <ViewPickerListContent />;
          case 'create-empty':
          case 'create-from-current':
            return (
              <>
                <ViewPickerContentCreateMode />
                <ViewPickerContentEffect />
              </>
            );
          case 'edit':
            return (
              <>
                <ViewPickerContentEditMode />
                <ViewPickerContentEffect />
              </>
            );
          default:
            return null;
        }
      })()}
    />
  );
};
