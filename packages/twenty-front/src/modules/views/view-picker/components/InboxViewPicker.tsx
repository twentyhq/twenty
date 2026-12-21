import { useToggleDropdown } from '@/ui/layout/dropdown/hooks/useToggleDropdown';
import { TAB_LIST_GAP } from '@/ui/layout/tab-list/constants/TabListGap';
import { useTabListMeasurements } from '@/ui/layout/tab-list/hooks/useTabListMeasurements';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useViewPickerClose } from '@/views/view-picker/hooks/useViewPickerClose';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { css, cx } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type Ref } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconChevronDown, IconListDetails } from 'twenty-ui/icon';
import { Icon } from 'twenty-ui/icon/provider';
import { Chip } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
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

const hiddenPill = css`
  position: absolute;
  visibility: hidden;
`;

const singlePill = css`
  flex-shrink: 1;
  min-width: 0;
`;

const StyledAllViewsLabel = styled.span`
  @container (max-width: ${COMPACT_PICKER_WIDTH}px) {
    display: none;
  }
`;

type InboxViewPickerProps = {
  allViewsButtonRef: Ref<HTMLButtonElement>;
  isOpen: boolean;
};

export const InboxViewPicker = ({
  allViewsButtonRef,
  isOpen,
}: InboxViewPickerProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const { changeView } = useChangeView();
  const { toggleDropdown } = useToggleDropdown();
  const { handleClose } = useViewPickerClose();

  const handleViewClick = async (viewId?: string) => {
    const shouldChangeView = isDefined(viewId) && viewId !== currentView?.id;

    if (isOpen || !shouldChangeView) {
      toggleDropdown();
    }

    if (isOpen) {
      await handleClose();
    }

    if (shouldChangeView) {
      changeView(viewId);
    }
  };

  const viewsByPriority = moveArrayItem(visibleViews, {
    fromIndex: visibleViews.findIndex((view) => view.id === currentView?.id),
    toIndex: 0,
  });
  const {
    visibleTabCount,
    hiddenTabs,
    onTabWidthChange,
    onContainerWidthChange,
    onAddButtonWidthChange,
  } = useTabListMeasurements({
    visibleTabs: viewsByPriority,
    horizontalPadding: 0,
    hasAddButton: true,
  });

  if (!isNonEmptyArray(visibleViews)) {
    return null;
  }

  const hiddenViews = new Set(hiddenTabs);

  return (
    <StyledPicker onDimensionChange={onContainerWidthChange}>
      {visibleViews.map((view) => {
        const isCurrent = view.id === currentView?.id;
        const isHidden = !isCurrent && hiddenViews.has(view);

        return (
          <StyledPill
            key={view.id}
            className={cx(
              isHidden && hiddenPill,
              isCurrent && visibleTabCount <= 1 && singlePill,
            )}
            onDimensionChange={onTabWidthChange(view.id)}
          >
            <Chip
              render={<button type="button" />}
              size="md"
              shape="round"
              padding="md"
              color={isCurrent ? 'primary' : 'secondary'}
              variant={isCurrent ? 'soft' : 'ghost'}
              startElement={<Icon name={view.icon} size={theme.icon.size.md} />}
              aria-pressed={isCurrent}
              onClick={() => handleViewClick(view.id)}
            >
              {view.name}
            </Chip>
          </StyledPill>
        );
      })}
      <StyledPill onDimensionChange={onAddButtonWidthChange}>
        <Chip
          render={<button ref={allViewsButtonRef} type="button" />}
          size="md"
          shape="round"
          padding="md"
          color="secondary"
          onClick={() => handleViewClick()}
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
