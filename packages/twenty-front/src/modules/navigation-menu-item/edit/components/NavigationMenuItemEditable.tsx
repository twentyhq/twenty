import { type NavigationMenuItemMenuMode } from '@/navigation-menu-item/edit/types/NavigationMenuItemMenuMode';
import { NavigationMenuItemObjectColorEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemObjectColorEditor';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
// Aliased so both reads satisfy the matching-state-variable lint rule, which
// requires the variable to be named after the state it reads.
import {
  isDropdownOpenComponentState,
  isDropdownOpenComponentState as isColorPickerOpenComponentState,
} from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { styled } from '@linaria/react';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconEyeX } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import {
  FeatureFlagKey,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { NavigationMenuItemMenu } from '@/navigation-menu-item/edit/components/NavigationMenuItemMenu';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { selectedNavigationMenuItemIdInEditModeState } from '@/navigation-menu-item/common/states/selectedNavigationMenuItemIdInEditModeState';
import { NavigationMenuItemActions } from '@/navigation-menu-item/edit/components/NavigationMenuItemActions';
import { NavigationMenuItemRowActions } from '@/navigation-menu-item/edit/components/NavigationMenuItemRowActions';
import { NavigationMenuItemTypeTooltip } from '@/navigation-menu-item/edit/components/NavigationMenuItemTypeTooltip';
import { NavigationMenuItemDropdownOpenEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemDropdownOpenEffect';
import { NavigationMenuItemLinkEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemLinkEditor';
import { NavigationMenuItemInlineEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemInlineEditor';

const StyledRow = styled.div`
  min-width: 0;
  position: relative;

  &:hover .navigation-drawer-item,
  &[data-open] .navigation-drawer-item {
    background: ${themeCssVariables.background.transparent.light};
  }

  &:hover > [data-navigation-actions],
  &:focus-within > [data-navigation-actions],
  &[data-open] > [data-navigation-actions] {
    opacity: 1;
    pointer-events: auto;
  }

  &:hover > [data-visibility-rule-indicator],
  &:focus-within > [data-visibility-rule-indicator],
  &[data-open] > [data-visibility-rule-indicator] {
    opacity: 0;
  }
`;

const StyledVisibilityRuleIndicator = styled.div`
  align-items: center;
  bottom: ${themeCssVariables.spacing['0.5']};
  display: flex;
  height: ${themeCssVariables.spacing[6]};
  justify-content: center;
  pointer-events: none;
  position: absolute;
  right: ${themeCssVariables.spacing['0.5']};
  width: ${themeCssVariables.spacing[6]};
`;

type NavigationMenuItemEditableProps = {
  item: NavigationMenuItem;
  children: ReactNode;
  rightOptions?: ReactNode;
};
export const NavigationMenuItemEditable = ({
  item,
  children,
  rightOptions,
}: NavigationMenuItemEditableProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const theme = useTheme();
  const isVisibilityRuleEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
  );
  const isExpanded = useIsNavigationDrawerContentExpanded();
  const [
    selectedNavigationMenuItemIdInEditMode,
    setSelectedNavigationMenuItemIdInEditMode,
  ] = useAtomState(selectedNavigationMenuItemIdInEditModeState);
  const { openDropdown } = useOpenDropdown();
  const [mode, setMode] = useState<NavigationMenuItemMenuMode>({
    type: 'actions',
  });
  const rowRef = useRef<HTMLDivElement>(null);
  const dropdownId = `navigation-item-${item.id}`;
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );
  const isColorPickerOpen = useAtomComponentStateValue(
    isColorPickerOpenComponentState,
    `navigation-item-${item.id}-color`,
  );
  const anchorId = `navigation-item-anchor-${item.id}`;
  const isWorkspace = !isDefined(item.userWorkspaceId);
  const canOrganize = isLayoutCustomizationModeEnabled && isWorkspace;
  const canEdit =
    item.type === NavigationMenuItemType.LINK ||
    item.type === NavigationMenuItemType.FOLDER;
  const openEditMode = useCallback(() => setMode({ type: 'edit' }), []);
  const open = (nextMode: 'actions' | 'edit') => {
    setMode({ type: nextMode });
    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
  };
  const shouldOpenLinkEditor =
    item.type === NavigationMenuItemType.LINK &&
    selectedNavigationMenuItemIdInEditMode === item.id;
  const canPickObjectColor =
    canOrganize && item.type === NavigationMenuItemType.OBJECT;
  const isSelectedFolder =
    item.type === NavigationMenuItemType.FOLDER &&
    selectedNavigationMenuItemIdInEditMode === item.id;
  const canEditInline = canEdit && (canOrganize || isSelectedFolder);

  const renderRow = () => {
    if (canPickObjectColor) {
      return (
        <NavigationMenuItemObjectColorEditor item={item}>
          {children}
        </NavigationMenuItemObjectColorEditor>
      );
    }

    if (canEditInline) {
      return (
        <NavigationMenuItemInlineEditor
          item={item}
          dropdownId={dropdownId}
          rowAnchorId={anchorId}
          onEditLink={() => open('edit')}
        >
          {children}
        </NavigationMenuItemInlineEditor>
      );
    }

    return children;
  };

  const row = renderRow();
  const shouldWrapInMenu =
    canOrganize ||
    (canEdit && selectedNavigationMenuItemIdInEditMode === item.id);
  const content = shouldWrapInMenu ? (
    <NavigationMenuItemMenu
      section={isWorkspace ? 'workspace' : 'favorite'}
      dropdownId={dropdownId}
      anchor={rowRef}
      mode={mode}
      onModeChange={setMode}
      onClose={() =>
        setSelectedNavigationMenuItemIdInEditMode((selectedId) =>
          selectedId === item.id ? null : selectedId,
        )
      }
      renderMenu={({ onClose, onAdd }) =>
        mode.type === 'edit' && item.type === NavigationMenuItemType.LINK ? (
          <NavigationMenuItemLinkEditor
            item={item}
            dropdownId={dropdownId}
            onClose={onClose}
          />
        ) : (
          <NavigationMenuItemActions
            item={item}
            section={isWorkspace ? 'workspace' : 'favorite'}
            onClose={onClose}
            onAdd={onAdd}
          />
        )
      }
    >
      {row}
    </NavigationMenuItemMenu>
  ) : (
    row
  );
  return (
    <NavigationMenuItemTypeTooltip
      type={item.type}
      hidden={
        !isLayoutCustomizationModeEnabled ||
        isDropdownOpen ||
        isColorPickerOpen ||
        selectedNavigationMenuItemIdInEditMode === item.id
      }
    >
      <StyledRow
        ref={rowRef}
        id={anchorId}
        data-navigation-menu-item-id={dropdownId}
        data-open={isDropdownOpen || undefined}
        onContextMenu={(event) => {
          if (
            !canOrganize ||
            !(event.target instanceof Node) ||
            !event.currentTarget.contains(event.target)
          ) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          open('actions');
        }}
      >
        {shouldOpenLinkEditor && (
          <NavigationMenuItemDropdownOpenEffect
            dropdownId={dropdownId}
            onOpen={openEditMode}
          />
        )}
        {content}
        {canOrganize &&
          isExpanded &&
          isVisibilityRuleEnabled &&
          isDefined(item.conditionalAvailability) && (
            <StyledVisibilityRuleIndicator data-visibility-rule-indicator>
              <IconEyeX
                size={theme.icon.size.sm}
                stroke={theme.icon.stroke.sm}
                color={themeCssVariables.font.color.tertiary}
              />
            </StyledVisibilityRuleIndicator>
          )}
        {canOrganize && isExpanded && (
          <NavigationMenuItemRowActions
            rightOptions={rightOptions}
            onOpenActions={() => open('actions')}
          />
        )}
      </StyledRow>
    </NavigationMenuItemTypeTooltip>
  );
};
