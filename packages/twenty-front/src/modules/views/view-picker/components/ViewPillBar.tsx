import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { atom, useAtomValue } from 'jotai';
import { type MouseEvent, type Ref, useMemo, useState } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconChevronDown, IconListDetails } from 'twenty-ui/icon';
import { Chip } from 'twenty-ui/primitives/data-display';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useToggleDropdown } from '@/ui/layout/dropdown/hooks/useToggleDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { TAB_LIST_GAP } from '@/ui/layout/tab-list/constants/TabListGap';
import { useTabListMeasurements } from '@/ui/layout/tab-list/hooks/useTabListMeasurements';
import { NodeDimension } from '@/ui/utilities/dimensions/components/NodeDimension';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useChangeView } from '@/views/hooks/useChangeView';
import { ViewPill } from '@/views/view-picker/components/ViewPill';
import { ViewPillMenuContent } from '@/views/view-picker/components/ViewPillMenuContent';
import { useViewPickerClose } from '@/views/view-picker/hooks/useViewPickerClose';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { computeVisibleViewPills } from '@/views/view-picker/utils/computeVisibleViewPills';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';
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

const StyledOpenPill = styled.div`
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
  allViewsDropdownAnchorRef: Ref<HTMLButtonElement>;
  isAllViewsDropdownOpen: boolean;
};

export const ViewPillBar = ({
  allViewsDropdownAnchorRef,
  isAllViewsDropdownOpen,
}: ViewPillBarProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const { changeView } = useChangeView();
  const { toggleDropdown } = useToggleDropdown();
  const { openDropdown } = useOpenDropdown();
  const { handleClose } = useViewPickerClose();
  const { openViewSettings } = useOpenViewSettings();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const isViewSettingsOpen = useAtomValue(
    useMemo(
      () =>
        atom(
          (get) =>
            get(isSidePanelOpenedState.atom) &&
            get(sidePanelNavigationStackState.atom).some(
              ({ page }) => page === SidePanelPages.ViewSettings,
            ),
        ),
      [],
    ),
  );

  const pillMenuDropdownId = `view-pill-menu-${recordIndexId}`;
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    pillMenuDropdownId,
  );
  const [pillMenu, setPillMenu] = useState<{
    viewId: string;
    anchor: HTMLButtonElement;
  } | null>(null);

  const pillCandidates = visibleViews.filter(
    ({ id, isPrivate }) => !isPrivate || id === currentView?.id,
  );
  const viewsByPriority = moveArrayItem(pillCandidates, {
    fromIndex: pillCandidates.findIndex(({ id }) => id === currentView?.id),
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

  const visiblePills = computeVisibleViewPills({
    visibleViews,
    currentViewId: currentView?.id,
    overflowingViewIds: new Set(hiddenTabs.map(({ id }) => id)),
  });
  const isOpenPillShrinkable = hiddenTabs.some(
    ({ id }) => id === currentView?.id,
  );

  const closeAllViews = async () => {
    if (isAllViewsDropdownOpen) {
      toggleDropdown();
      await handleClose();
    }
  };

  const openPillMenu = (
    viewId: string,
    { currentTarget }: MouseEvent<HTMLButtonElement>,
  ) => {
    setPillMenu({ viewId, anchor: currentTarget });
    openDropdown({ dropdownComponentInstanceIdFromProps: pillMenuDropdownId });
  };

  const handlePillClick = (
    viewId: string,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    closeAllViews();

    if (isLayoutCustomizationModeEnabled) {
      openViewSettings(viewId);
    } else if (viewId === currentView?.id) {
      openPillMenu(viewId, event);
    } else {
      changeView(viewId);
    }
  };

  const handlePillContextMenu = (
    viewId: string,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();

    if (!isLayoutCustomizationModeEnabled) {
      closeAllViews();
      openPillMenu(viewId, event);
    }
  };

  const renderPill = (view: (typeof visibleViews)[number]) => (
    <ViewPill
      view={view}
      isCurrent={view.id === currentView?.id}
      isEdited={
        isLayoutCustomizationModeEnabled &&
        isViewSettingsOpen &&
        view.id === currentView?.id
      }
      isLayoutCustomizationModeEnabled={isLayoutCustomizationModeEnabled}
      isMenuOpen={isDropdownOpen || isAllViewsDropdownOpen}
      onClick={(event) => handlePillClick(view.id, event)}
      onContextMenu={(event) => handlePillContextMenu(view.id, event)}
    />
  );

  return (
    <>
      <StyledPicker onDimensionChange={onContainerWidthChange}>
        {viewsByPriority
          .filter(
            ({ id }) =>
              !visiblePills.some((pill) => pill.id === id) ||
              (id === currentView?.id && isOpenPillShrinkable),
          )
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
          view.id === currentView?.id && isOpenPillShrinkable ? (
            <StyledOpenPill key={view.id}>{renderPill(view)}</StyledOpenPill>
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
            render={<button ref={allViewsDropdownAnchorRef} type="button" />}
            size="md"
            shape="round"
            padding="md"
            color="secondary"
            onClick={() => {
              toggleDropdown();
              if (isAllViewsDropdownOpen) {
                handleClose();
              }
            }}
            aria-label={t`All views`}
            aria-expanded={isAllViewsDropdownOpen}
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
      <DropdownRoot dropdownId={pillMenuDropdownId} type="menu">
        <DropdownContent
          anchor={pillMenu?.anchor}
          side="bottom"
          align="start"
          aria-label={t`View actions`}
        >
          {isDefined(pillMenu) && (
            <ViewPillMenuContent viewId={pillMenu.viewId} />
          )}
        </DropdownContent>
      </DropdownRoot>
    </>
  );
};
