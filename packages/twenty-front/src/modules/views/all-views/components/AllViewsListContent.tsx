import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, type MouseEvent, useState } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { DropdownMenuSearchInput } from '@/ui/layout/dropdown/components/DropdownMenuSearchInput';
import { DropdownMenuSectionLabel } from '@/ui/layout/dropdown/components/DropdownMenuSectionLabel';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useChangeView } from '@/views/hooks/useChangeView';
import { useOpenCreateViewDropdown } from '@/views/hooks/useOpenCreateViewDropown';
import { ViewKey } from '@/views/types/ViewKey';
import { getViewKind } from '@/views/utils/getViewKind';
import { ViewPickerOptionDropdown } from '@/views/view-picker/components/ViewPickerOptionDropdown';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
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
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { openCreateViewDropdown } = useOpenCreateViewDropdown();
  const { setViewPickerMode } = useViewPickerMode();
  const setViewPickerReferenceViewId = useSetAtomComponentState(
    viewPickerReferenceViewIdComponentState,
  );

  const searchQuery = searchInput.trim();
  const matchingViews = filterBySearchQuery({
    items: visibleViews,
    searchQuery,
    getSearchableValues: ({ name }) => [name],
  });

  const sections = [
    { kind: 'private', label: t`Private` },
    { kind: 'workspace', label: t`Workspace` },
    { kind: 'app', label: t`Apps` },
  ]
    .map(({ kind, label }) => ({
      label,
      views: matchingViews.filter(
        (view) => getViewKind({ view, currentWorkspace }) === kind,
      ),
    }))
    .filter(({ views }) => views.length > 0);

  const handleViewSelect = (viewId: string) => {
    changeView(viewId);
    closeDropdown();
  };

  const handleEdit = (event: MouseEvent<HTMLElement>, viewId: string) => {
    event.stopPropagation();
    setViewPickerReferenceViewId(viewId);
    setViewPickerMode('edit');
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const firstMatchingView = sections[0]?.views[0];

    if (
      event.key !== Key.Enter ||
      isKeyboardEventComposing(event.nativeEvent) ||
      !isNonEmptyString(searchQuery) ||
      !isDefined(firstMatchingView)
    ) {
      return;
    }

    event.preventDefault();
    handleViewSelect(firstMatchingView.id);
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
            {views.map((view) => (
              <ViewPickerOptionDropdown
                key={view.id}
                view={view}
                isIndexView={view.key === ViewKey.INDEX}
                isLastView={visibleViews.length === 1}
                isCurrentView={view.id === currentView?.id}
                handleViewSelect={handleViewSelect}
                onEdit={handleEdit}
              />
            ))}
          </DropdownMenuItemsContainer>
        </StyledSection>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItemsContainer scrollable={false}>
        <ListItemButton
          startIcon={<IconPlus />}
          onClick={() => openCreateViewDropdown(currentView)}
        >
          {t`Add view`}
        </ListItemButton>
      </DropdownMenuItemsContainer>
    </LegacyDropdownContent>
  );
};
