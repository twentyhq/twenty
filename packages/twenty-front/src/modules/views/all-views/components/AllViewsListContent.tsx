import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useState } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconGripVertical, IconPlus } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { DraggableItem } from '@/ui/layout/draggable-list/components/DraggableItem';
import { DraggableList } from '@/ui/layout/draggable-list/components/DraggableList';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { DropdownMenuSearchInput } from '@/ui/layout/dropdown/components/DropdownMenuSearchInput';
import { DropdownMenuSectionLabel } from '@/ui/layout/dropdown/components/DropdownMenuSectionLabel';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { DragDropItemSortableHandle } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableHandle';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { AllViewsRow } from '@/views/all-views/components/AllViewsRow';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { useAddView } from '@/views/view-settings/hooks/useAddView';
import { useDeleteView } from '@/views/view-settings/hooks/useDeleteView';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';
import { useReorderViews } from '@/views/view-settings/hooks/useReorderViews';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { filterBySearchQuery } from '~/utils/filterBySearchQuery';

const StyledSection = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
`;

export const AllViewsListContent = () => {
  const { t } = useLingui();
  const [searchInput, setSearchInput] = useState('');
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const { closeDropdown } = useCloseDropdown();
  const { changeView } = useChangeView();
  const { getViewKind } = useGetViewKind();
  const { openViewSettings } = useOpenViewSettings();
  const { deleteView } = useDeleteView({ changeView });
  const { addView } = useAddView();
  const { reorderViews } = useReorderViews();
  const { enterLayoutCustomizationModeOnViews } =
    useEnterLayoutCustomizationModeOnViews();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const hasViewsPermission = useHasPermissionFlag(PermissionFlagType.VIEWS);
  const hasLayoutsPermission = useHasPermissionFlag(PermissionFlagType.LAYOUTS);
  const canReorder = hasViewsPermission && hasLayoutsPermission;

  const searchQuery = searchInput.trim();
  const matchingViews = filterBySearchQuery({
    items: visibleViews,
    searchQuery,
    getSearchableValues: ({ name }) => [name],
  });
  const shouldOfferTypedName =
    isNonEmptyString(searchQuery) &&
    !visibleViews.some(
      ({ name }) => name.trim().toLowerCase() === searchQuery.toLowerCase(),
    );

  const sections = [
    { kind: 'private', label: t`Private` },
    { kind: 'workspace', label: t`Workspace` },
    { kind: 'app', label: t`Apps` },
  ]
    .map(({ kind, label }) => ({
      label,
      views: matchingViews.filter((view) => getViewKind(view) === kind),
    }))
    .filter(({ views }) => views.length > 0);

  const isDraggable =
    isLayoutCustomizationModeEnabled &&
    canReorder &&
    !isNonEmptyString(searchQuery);

  const handleSelect = (viewId: string) => {
    closeDropdown();

    if (isLayoutCustomizationModeEnabled) {
      openViewSettings(viewId);
    } else {
      changeView(viewId);
    }
  };

  const handleEdit = (viewId: string) => {
    closeDropdown();
    openViewSettings(viewId);
  };

  const handleAddView = () => {
    closeDropdown();
    addView(shouldOfferTypedName ? searchQuery : t`New view`);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key !== Key.Enter ||
      isKeyboardEventComposing(event.nativeEvent) ||
      !isNonEmptyString(searchQuery)
    ) {
      return;
    }

    event.preventDefault();

    const firstMatchingView = sections[0]?.views[0];

    if (isDefined(firstMatchingView)) {
      handleSelect(firstMatchingView.id);
    } else if (shouldOfferTypedName) {
      handleAddView();
    }
  };

  return (
    <LegacyDropdownContent widthInPixels={GenericDropdownContentWidth.Large}>
      <div onKeyDown={handleSearchKeyDown}>
        <DropdownMenuSearchInput
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t`Search views`}
        />
      </div>
      <DropdownMenuSeparator />
      {sections.length === 0 && (
        <DropdownMenuItemsContainer>
          <ListItem disabled>{t`No view found`}</ListItem>
        </DropdownMenuItemsContainer>
      )}
      {sections.map(({ label, views }, sectionIndex) => (
        <StyledSection key={label} role="group" aria-label={label}>
          {sectionIndex > 0 && <DropdownMenuSeparator />}
          {sections.length > 1 && <DropdownMenuSectionLabel label={label} />}
          <DropdownMenuItemsContainer hasMaxHeight>
            <DraggableList
              onDragEnd={(result) => reorderViews(views, result)}
              draggableItems={views.map((view, index) => (
                <DraggableItem
                  key={view.id}
                  draggableId={view.id}
                  index={index}
                  isDragDisabled={!isDraggable}
                  itemComponent={
                    <DragDropItemSortableHandle fill disabled={!isDraggable}>
                      <AllViewsRow
                        view={view}
                        isCurrentView={view.id === currentView?.id}
                        isLastView={visibleViews.length === 1}
                        isDraggable={isDraggable}
                        onSelect={handleSelect}
                        onEdit={handleEdit}
                        onDelete={deleteView}
                      />
                    </DragDropItemSortableHandle>
                  }
                />
              ))}
            />
          </DropdownMenuItemsContainer>
        </StyledSection>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItemsContainer scrollable={false}>
        <ListItemButton startIcon={<IconPlus />} onClick={handleAddView}>
          {shouldOfferTypedName ? t`Add view "${searchQuery}"` : t`Add view`}
        </ListItemButton>
        {canReorder && !isLayoutCustomizationModeEnabled && (
          <ListItemButton
            startIcon={<IconGripVertical />}
            onClick={() => {
              closeDropdown();
              enterLayoutCustomizationModeOnViews();
            }}
          >
            {t`Reorder views`}
          </ListItemButton>
        )}
      </DropdownMenuItemsContainer>
    </LegacyDropdownContent>
  );
};
