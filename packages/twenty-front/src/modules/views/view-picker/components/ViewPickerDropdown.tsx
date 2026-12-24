import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { StyledDropdownButtonContainer } from '@/ui/layout/dropdown/components/StyledDropdownButtonContainer';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetRecordIndexTotalCount } from '@/views/hooks/internal/useGetRecordIndexTotalCount';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { useIsSingleViewPage } from '@/views/single-view/hooks/useIsSingleViewPage';
import { AllViewsListContent } from '@/views/all-views/components/AllViewsListContent';
import { InboxViewPicker } from '@/views/view-picker/components/InboxViewPicker';
import { ViewPickerContentCreateMode } from '@/views/view-picker/components/ViewPickerContentCreateMode';
import { ViewPickerContentEditMode } from '@/views/view-picker/components/ViewPickerContentEditMode';
import { ViewPickerContentEffect } from '@/views/view-picker/components/ViewPickerContentEffect';
import { ViewPickerListContent } from '@/views/view-picker/components/ViewPickerListContent';
import { ViewPillBar } from '@/views/all-views/components/ViewPillBar';
import { useViewPickerClose } from '@/views/view-picker/hooks/useViewPickerClose';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';
import { getViewPickerDropdownId } from '@/views/view-picker/utils/getViewPickerDropdownId';
import { styled } from '@linaria/react';
import { useState } from 'react';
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

const StyledEmptyTrigger = styled.div`
  height: ${themeCssVariables.spacing[6]};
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
  const { recordIndexId, objectNameSingular } = useRecordIndexContextOrThrow();
  const isInbox = objectNameSingular === StandardObjectNameSingular.InboxThread;
  const dropdownId = getViewPickerDropdownId(recordIndexId);
  const [dropdownAnchor, setDropdownAnchor] =
    useState<HTMLButtonElement | null>(null);

  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );

  const isAllViewsEnabled = useIsAllViewsEnabled(objectNameSingular);
  const isSingleViewPage = useIsSingleViewPage();
  const hasFullWidthTrigger = isInbox || isAllViewsEnabled;

  const { viewPickerMode } = useViewPickerMode();
  const { handleClose } = useViewPickerClose();

  return (
    <Dropdown
      dropdownId={dropdownId}
      dropdownOffset={{ x: 0, y: 8 }}
      dropdownPlacement="bottom-start"
      positionReference={dropdownAnchor}
      onClickOutside={handleClose}
      clickableComponentWidth={hasFullWidthTrigger ? '100%' : 'auto'}
      clickableComponentRole={hasFullWidthTrigger ? 'presentation' : 'button'}
      disableClickForClickableComponent={hasFullWidthTrigger}
      clickableComponent={(() => {
        if (isInbox) {
          return (
            <InboxViewPicker
              dropdownAnchorRef={setDropdownAnchor}
              isOpen={isDropdownOpen}
            />
          );
        }

        if (isSingleViewPage) {
          return <StyledEmptyTrigger />;
        }

        return isAllViewsEnabled ? (
          <ViewPillBar
            dropdownAnchorRef={setDropdownAnchor}
            isOpen={isDropdownOpen}
          />
        ) : (
          <CurrentViewButton isOpen={isDropdownOpen} />
        );
      })()}
      dropdownComponents={(() => {
        switch (viewPickerMode) {
          case 'list':
            return isAllViewsEnabled ? (
              <AllViewsListContent />
            ) : (
              <ViewPickerListContent />
            );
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
