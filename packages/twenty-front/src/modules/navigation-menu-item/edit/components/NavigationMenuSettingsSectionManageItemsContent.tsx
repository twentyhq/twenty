import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  NavigationMenuItemType,
  SETTINGS_NATIVE_PAGE_KEYS,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Checkbox } from 'twenty-ui/primitives/input';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { billingState } from '@/client-config/states/billingState';
import { NATIVE_PAGE_NAVIGATION_MENU_ITEM_CONFIGS } from '@/navigation-menu-item/display/native-page/constants/NativePageNavigationMenuItemConfigs';
import { hasNativePagePermission } from '@/navigation-menu-item/display/native-page/utils/hasNativePagePermission';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { useNavigationMenuItemMoveRemove } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemMoveRemove';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledCheckbox = styled.span`
  display: flex;
  pointer-events: none;
`;

type NavigationMenuSettingsSectionManageItemsContentProps = {
  pageId: string;
  sectionId: string;
};

export const NavigationMenuSettingsSectionManageItemsContent = ({
  pageId,
  sectionId,
}: NavigationMenuSettingsSectionManageItemsContentProps) => {
  const { t } = useLingui();
  const [search, setSearch] = useState('');
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const isBillingEnabled =
    useAtomStateValue(billingState)?.isBillingEnabled ?? false;
  const { currentItems, createItem } =
    useNavigationMenuItemEditController('workspace');
  const { remove } = useNavigationMenuItemMoveRemove('workspace');

  const sectionItems = currentItems.filter(
    (item) => item.parentId === sectionId,
  );
  const normalizedSearch = normalizeSearchText(search.trim());

  const settingsPages = SETTINGS_NATIVE_PAGE_KEYS.filter(
    (nativePageKey) =>
      (nativePageKey !== 'settingsBilling' || isBillingEnabled) &&
      hasNativePagePermission({ item: { nativePageKey }, permissionFlagMap }),
  )
    .map((nativePageKey) => {
      const { label, Icon } =
        NATIVE_PAGE_NAVIGATION_MENU_ITEM_CONFIGS[nativePageKey];

      return {
        nativePageKey,
        label: t(label),
        Icon,
        item: sectionItems.find(
          (sectionItem) => sectionItem.nativePageKey === nativePageKey,
        ),
      };
    })
    .filter(({ label }) =>
      normalizeSearchText(label).includes(normalizedSearch),
    );

  const toggleSettingsPage = (settingsPage: (typeof settingsPages)[number]) => {
    if (isDefined(settingsPage.item)) {
      void remove(settingsPage.item.id);
      return;
    }

    createItem(
      {
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: settingsPage.nativePageKey,
      },
      { targetFolderId: sectionId },
    );
  };

  return (
    <Dropdown.Page id={pageId} type="picker">
      <Dropdown.Header>
        <Dropdown.Title>{t`Manage items`}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
      <Dropdown.Search
        autoFocus
        value={search}
        onValueChange={setSearch}
        placeholder={t`Search...`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        {settingsPages.map((settingsPage) => (
          <Dropdown.OptionItem
            key={settingsPage.nativePageKey}
            closeOnSelect={false}
            startIcon={<settingsPage.Icon />}
            endIcon={
              <StyledCheckbox>
                <Checkbox
                  checked={isDefined(settingsPage.item)}
                  readOnly
                  tabIndex={-1}
                  aria-hidden
                  hoverable={false}
                />
              </StyledCheckbox>
            }
            onSelect={() => toggleSettingsPage(settingsPage)}
          >
            {settingsPage.label}
          </Dropdown.OptionItem>
        ))}
        {!isNonEmptyArray(settingsPages) && (
          <Dropdown.Empty>{t`No results found`}</Dropdown.Empty>
        )}
      </Dropdown.Section>
    </Dropdown.Page>
  );
};
