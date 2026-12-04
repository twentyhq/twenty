import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  type BuiltInSectionKey,
  NavigationMenuItemType,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconPlus } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useRestoreHiddenNavigationMenuItem } from '@/navigation-menu-item/edit/hooks/useRestoreHiddenNavigationMenuItem';
import { NAVIGATION_MENU_BUILT_IN_SECTIONS } from '@/navigation-menu-item/common/constants/NavigationMenuBuiltInSections';
import { canAddBuiltInSectionToContainer } from '@/navigation-menu-item/common/utils/canAddBuiltInSectionToContainer';
import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { useIsNavigationMenuContainerEmpty } from '@/navigation-menu-item/display/hooks/useIsNavigationMenuContainerEmpty';
import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { NavigationMenuItemEntrance } from '@/navigation-menu-item/edit/components/NavigationMenuItemEntrance';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { useAnimateNavigationMenuRowsChange } from '@/navigation-menu-item/edit/animation/hooks/useAnimateNavigationMenuRowsChange';
import { useHiddenNavigationMenuItemsInTab } from '@/navigation-menu-item/edit/hooks/useHiddenNavigationMenuItemsInTab';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';
import { NavigationDrawerSectionTitle } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSectionTitle';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const StyledAddSectionIcon = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  justify-content: center;
  width: ${themeCssVariables.spacing[6]};

  .section-title-container:hover & {
    color: ${themeCssVariables.font.color.secondary};
  }
`;

const addSectionClassName = css`
  transition: margin-top
    calc(${themeCssVariables.animation.duration.normal} * 1s) ease-in-out;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const firstRowAddSectionClassName = css`
  margin-top: calc(
    -1 *
      (
        ${themeCssVariables.spacing[3]} +
          ${themeCssVariables.betweenSiblingsGap}
      )
  );
`;

type NavigationMenuAddSectionButtonProps = {
  containerId: string | null;
};

export const NavigationMenuAddSectionButton = ({
  containerId,
}: NavigationMenuAddSectionButtonProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const { isBuiltInSectionAvailable } =
    useNavigationMenuBuiltInSectionAvailability();
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const isFirstRow = useIsNavigationMenuContainerEmpty(containerId);
  const hiddenNavigationMenuItems =
    useHiddenNavigationMenuItemsInTab(containerId);
  const { createItem } = useNavigationMenuItemEditController('workspace');
  const { animateNavigationMenuRowsChange } =
    useAnimateNavigationMenuRowsChange('workspace');
  const setNavigationMenuItemIdToRename = useSetAtomState(
    navigationMenuItemIdToRenameState,
  );
  const { restoreHiddenNavigationMenuItem } =
    useRestoreHiddenNavigationMenuItem();
  const { closeDropdown } = useCloseDropdown();
  const { openDropdown } = useOpenDropdown();
  const dropdownId = `navigation-menu-add-section-${containerId ?? 'home'}`;

  if (!isCustomizableSidebarEnabled) {
    return null;
  }

  const builtInSectionsToOffer = NAVIGATION_MENU_BUILT_IN_SECTIONS.filter(
    (builtInSection) =>
      isBuiltInSectionAvailable(builtInSection.key) &&
      canAddBuiltInSectionToContainer({
        builtInSectionKey: builtInSection.key,
        containerId,
        items: workspaceNavigationMenuItems,
      }),
  );

  const handleCustomSectionClick = () => {
    const sectionId = animateNavigationMenuRowsChange(() =>
      createItem(
        { type: NavigationMenuItemType.SECTION, name: t`New section` },
        { targetFolderId: containerId },
      ),
    );
    setNavigationMenuItemIdToRename(sectionId);
    closeDropdown(dropdownId);
  };

  const handleBuiltInSectionClick = ({
    key,
    defaultVisibleItemLimit,
  }: {
    key: BuiltInSectionKey;
    defaultVisibleItemLimit?: number;
  }) => {
    const hiddenBuiltInSection = hiddenNavigationMenuItems.find(
      (hiddenNavigationMenuItem) =>
        hiddenNavigationMenuItem.builtInSectionKey === key &&
        (hiddenNavigationMenuItem.parentId ?? null) === containerId,
    );

    animateNavigationMenuRowsChange(() => {
      if (isDefined(hiddenBuiltInSection)) {
        restoreHiddenNavigationMenuItem({
          navigationMenuItemId: hiddenBuiltInSection.id,
          fallbackParentId: containerId,
        });

        return;
      }

      createItem(
        {
          type: NavigationMenuItemType.SECTION,
          builtInSectionKey: key,
          visibleItemLimit: defaultVisibleItemLimit ?? null,
        },
        { targetFolderId: containerId },
      );
    });
    closeDropdown(dropdownId);
  };

  return (
    <NavigationDrawerSection
      className={
        isFirstRow
          ? `${addSectionClassName} ${firstRowAddSectionClassName}`
          : addSectionClassName
      }
    >
      <NavigationMenuItemEntrance>
        <DropdownRoot dropdownId={dropdownId} type="menu">
          <Dropdown.Trigger
            nativeButton={false}
            render={
              <div>
                <NavigationDrawerSectionTitle
                  label={t`Add section`}
                  onClick={() =>
                    openDropdown({
                      dropdownComponentInstanceIdFromProps: dropdownId,
                    })
                  }
                  rightIcon={
                    <StyledAddSectionIcon>
                      <IconPlus size="12px" stroke={theme.icon.stroke.lg} />
                    </StyledAddSectionIcon>
                  }
                  alwaysShowRightIcon
                />
              </div>
            }
          />
          <DropdownContent
            side="right"
            align="start"
            width={GenericDropdownContentWidth.ExtraLarge}
            aria-label={t`Add section`}
          >
            {isNonEmptyArray(builtInSectionsToOffer) && (
              <>
                <Dropdown.Section>
                  {builtInSectionsToOffer.map((builtInSection) => (
                    <NavigationMenuItemSelectableItem
                      key={builtInSection.key}
                      item={{
                        id: builtInSection.key,
                        label: t(builtInSection.label),
                        icon: (
                          <ColoredIcon
                            Icon={builtInSection.Icon}
                            color={builtInSection.color}
                          />
                        ),
                        onClick: () =>
                          handleBuiltInSectionClick(builtInSection),
                      }}
                    />
                  ))}
                </Dropdown.Section>
                <Dropdown.Separator />
              </>
            )}
            <Dropdown.Section>
              <NavigationMenuItemSelectableItem
                item={{
                  id: NavigationMenuItemType.SECTION,
                  label: t`Custom section`,
                  Icon: IconPlus,
                  onClick: handleCustomSectionClick,
                }}
              />
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      </NavigationMenuItemEntrance>
    </NavigationDrawerSection>
  );
};
