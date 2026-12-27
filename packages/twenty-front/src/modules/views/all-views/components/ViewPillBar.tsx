import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type Ref } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { IconChevronDown, IconListDetails } from 'twenty-ui/icon';
import { Chip } from 'twenty-ui/primitives/data-display';
import {
  OverflowingTextTooltipModeProvider,
  Text,
} from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useToggleDropdown } from '@/ui/layout/dropdown/hooks/useToggleDropdown';
import { TAB_LIST_GAP } from '@/ui/layout/tab-list/constants/TabListGap';
import { useTabListMeasurements } from '@/ui/layout/tab-list/hooks/useTabListMeasurements';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';
import { useChangeView } from '@/views/hooks/useChangeView';
import { ViewPill } from '@/views/all-views/components/ViewPill';
import { useViewPickerClose } from '@/views/view-picker/hooks/useViewPickerClose';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { getPillViews } from '@/views/all-views/utils/getPillViews';
import { moveArrayItem } from '~/utils/array/moveArrayItem';

const COMPACT_PICKER_WIDTH = 200;

const StyledPicker = styled(NodeDimension)`
  align-items: center;
  container-type: inline-size;
  display: flex;
  font-weight: ${themeCssVariables.font.weight.regular};
  gap: ${TAB_LIST_GAP}px;
  min-width: 0;
  overflow: clip;
  overflow-clip-margin: ${themeCssVariables.spacing[1]};
  position: relative;
`;

const StyledPill = styled(NodeDimension)`
  display: grid;
  flex-shrink: 0;
  grid-template-columns: minmax(0, 1fr);
  width: max-content;
`;

const StyledShrinkablePill = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
`;

const hiddenPill = css`
  position: absolute;
  visibility: hidden;
`;

const StyledAllViewsLabel = styled.span`
  @container (max-width: ${COMPACT_PICKER_WIDTH}px) {
    display: none;
  }
`;

type ViewPillBarProps = {
  dropdownAnchorRef: Ref<HTMLButtonElement>;
  isOpen: boolean;
};

export const ViewPillBar = ({
  dropdownAnchorRef,
  isOpen,
}: ViewPillBarProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const { changeView } = useChangeView();
  const { toggleDropdown } = useToggleDropdown();
  const { handleClose } = useViewPickerClose();

  const pillViews = getPillViews({
    visibleViews,
    currentViewId: currentView?.id,
  });
  const viewsByPriority = moveArrayItem(pillViews, {
    fromIndex: pillViews.findIndex(({ id }) => id === currentView?.id),
    toIndex: 0,
  });
  const {
    hiddenTabs,
    onTabWidthChange,
    onContainerWidthChange,
    onAddButtonWidthChange,
  } = useTabListMeasurements({
    visibleTabs: viewsByPriority,
    hasAddButton: true,
    horizontalPadding: 0,
  });

  if (!isNonEmptyArray(visibleViews)) {
    return null;
  }

  const overflowingViewIds = new Set(hiddenTabs.map(({ id }) => id));
  const visiblePills = pillViews.filter(
    ({ id }) => id === currentView?.id || !overflowingViewIds.has(id),
  );

  const toggleAllViews = async () => {
    toggleDropdown();

    if (isOpen) {
      await handleClose();
    }
  };

  const handlePillClick = async (viewId: string) => {
    if (isOpen) {
      await toggleAllViews();
    }

    if (viewId !== currentView?.id) {
      changeView(viewId);
    }
  };

  const renderPill = (view: (typeof visibleViews)[number]) => (
    <ViewPill
      view={view}
      isCurrent={view.id === currentView?.id}
      isTooltipDisabled={isOpen || overflowingViewIds.has(view.id)}
      onClick={() => handlePillClick(view.id)}
    />
  );

  return (
    <StyledPicker onDimensionChange={onContainerWidthChange}>
      {viewsByPriority
        .filter(({ id }) => overflowingViewIds.has(id))
        .map((view) => (
          <StyledPill
            key={`measure-${view.id}`}
            className={hiddenPill}
            onDimensionChange={onTabWidthChange(view.id)}
          >
            {renderPill(view)}
          </StyledPill>
        ))}
      {visiblePills.map((view) =>
        overflowingViewIds.has(view.id) ? (
          <StyledShrinkablePill key={view.id}>
            <OverflowingTextTooltipModeProvider mode="measure-on-open">
              {renderPill(view)}
            </OverflowingTextTooltipModeProvider>
          </StyledShrinkablePill>
        ) : (
          <StyledPill
            key={view.id}
            onDimensionChange={onTabWidthChange(view.id)}
          >
            {renderPill(view)}
          </StyledPill>
        ),
      )}
      <StyledPill onDimensionChange={onAddButtonWidthChange}>
        <Chip
          render={<button ref={dropdownAnchorRef} type="button" />}
          size="md"
          shape="round"
          padding="md"
          color="secondary"
          onClick={toggleAllViews}
          aria-label={t`All views`}
          aria-expanded={isOpen}
          startElement={<IconListDetails size={theme.icon.size.md} />}
          endElement={<IconChevronDown size={theme.icon.size.sm} />}
        >
          <StyledAllViewsLabel>{t`All views`} </StyledAllViewsLabel>
          <Text render={<span />} color="tertiary">
            {visibleViews.length}
          </Text>
        </Chip>
      </StyledPill>
    </StyledPicker>
  );
};
