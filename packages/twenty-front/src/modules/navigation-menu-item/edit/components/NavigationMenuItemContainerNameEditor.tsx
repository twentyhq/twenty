import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useState } from 'react';
import { Key } from 'ts-key-enum';
import { themeCssVariables } from 'twenty-ui/theme';

import { NAVIGATION_MENU_TAB_ICON_DEFAULT } from '@/navigation-menu-item/common/constants/NavigationMenuTabIconDefault';
import { navigationMenuTabIdToPickIconState } from '@/navigation-menu-item/common/states/navigationMenuTabIdToPickIconState';
import { NavigationMenuItemDropdownOpenEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemDropdownOpenEffect';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { TextInput } from '@/ui/input/components/TextInput';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const StyledIconAndName = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

type NavigationMenuItemContainerNameEditorProps = {
  item: Pick<NavigationMenuItem, 'id' | 'name' | 'icon'>;
  placeholder: string;
  hasIconPicker?: boolean;
  onSubmit: () => void;
};

export const NavigationMenuItemContainerNameEditor = ({
  item,
  placeholder,
  hasIconPicker = false,
  onSubmit,
}: NavigationMenuItemContainerNameEditorProps) => {
  const { updateItem } = useNavigationMenuItemEditController('workspace');
  const [name, setName] = useState(item.name ?? '');
  const [navigationMenuTabIdToPickIcon, setNavigationMenuTabIdToPickIcon] =
    useAtomState(navigationMenuTabIdToPickIconState);
  const iconPickerDropdownId = `navigation-menu-item-${item.id}-icon-picker`;

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key !== Key.Enter ||
      isKeyboardEventComposing(event.nativeEvent)
    ) {
      return;
    }

    event.preventDefault();
    onSubmit();
  };

  return (
    <DropdownMenuItemsContainer>
      <StyledIconAndName>
        {hasIconPicker && navigationMenuTabIdToPickIcon === item.id && (
          <NavigationMenuItemDropdownOpenEffect
            dropdownId={iconPickerDropdownId}
            onOpen={() => setNavigationMenuTabIdToPickIcon(null)}
          />
        )}
        {hasIconPicker && (
          <IconPicker
            size="sm"
            dropdownId={iconPickerDropdownId}
            selectedIconKey={item.icon ?? NAVIGATION_MENU_TAB_ICON_DEFAULT}
            onChange={({ iconKey }) =>
              void updateItem(item.id, { icon: iconKey })
            }
          />
        )}
        <TextInput
          value={name}
          placeholder={placeholder}
          aria-label={placeholder}
          autoFocus
          onFocus={(event) => event.target.select()}
          autoGrow={false}
          sizeVariant="sm"
          fullWidth
          onChange={(value) => {
            setName(value);
            if (isNonEmptyString(value.trim())) {
              void updateItem(item.id, { name: value.trim() });
            }
          }}
          onKeyDown={handleKeyDown}
        />
      </StyledIconAndName>
    </DropdownMenuItemsContainer>
  );
};
