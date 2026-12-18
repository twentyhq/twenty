import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  Dropdown,
  type DropdownOptionItemProps,
} from 'twenty-ui/components/navigation';

import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';

type NavigationMenuItemSelectableItemProps = {
  item: NavigationMenuItemOption;
} & Pick<
  DropdownOptionItemProps,
  'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur'
>;

export const NavigationMenuItemSelectableItem = ({
  item,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
}: NavigationMenuItemSelectableItemProps) => {
  const { t } = useLingui();
  const alreadyAddedText = t`Already in this section`;

  return (
    <Dropdown.OptionItem
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      color={item.accent === 'danger' ? 'danger' : 'neutral'}
      startIcon={
        <>
          <SelectOptionIcon Icon={item.Icon} />
          {item.icon}
        </>
      }
      endIcon={isDefined(item.EndIcon) ? <item.EndIcon /> : undefined}
      onSelect={item.onClick}
      closeOnSelect={!item.hasSubMenu}
      disabled={item.isDisabled}
      description={
        item.isAlreadyInSidebar ? alreadyAddedText : item.contextualText
      }
      descriptionPlacement={item.contextualTextPlacement}
      hasSubmenu={item.hasSubMenu}
    >
      {item.label}
    </Dropdown.OptionItem>
  );
};
