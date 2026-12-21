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
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { DragDropItemSortableHandle } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableHandle';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { AllViewsRow } from '@/views/view-picker/components/AllViewsRow';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { useAddView } from '@/views/view-settings/hooks/useAddView';
import { useDeleteView } from '@/views/view-settings/hooks/useDeleteView';
import { useEnterLayoutCustomizationModeOnViews } from '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';
import { useReorderViews } from '@/views/view-settings/hooks/useReorderViews';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const ALL_VIEWS_MENU_WIDTH = 240;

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

  const typedName = searchInput.trim();
  const search = typedName.toLowerCase();
  const matchingViews = visibleViews.filter(({ name }) =>
    name.toLowerCase().includes(search),
  );
  const shouldOfferTypedName =
    isNonEmptyString(typedName) &&
    !visibleViews.some(({ name }) => name.trim().toLowerCase() === search);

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
    !isNonEmptyString(typedName);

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
    addView(shouldOfferTypedName ? typedName : t`New view`);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== Key.Enter || event.nativeEvent.isComposing) {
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
    <LegacyDropdownContent widthInPixels={ALL_VIEWS_MENU_WIDTH}>
      <div onKeyDown={handleKeyDown}>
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
        <div key={label} role="group" aria-label={label}>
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
        </div>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItemsContainer scrollable={false}>
        <ListItemButton startIcon={<IconPlus />} onClick={handleAddView}>
          {shouldOfferTypedName ? t`Add view "${typedName}"` : t`Add view`}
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
