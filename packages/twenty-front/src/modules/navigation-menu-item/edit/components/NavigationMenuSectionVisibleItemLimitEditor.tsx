import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent, useRef, useState } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { NumberStepper } from 'twenty-ui/components/input';

import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAXIMUM } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMaximum';
import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MINIMUM } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMinimum';
import { NavigationMenuSectionVisibleItemLimitInputFocusEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuSectionVisibleItemLimitInputFocusEffect';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';

type NavigationMenuSectionVisibleItemLimitEditorProps = {
  sectionId: string;
  visibleItemLimit: number | null;
  onSubmit: () => void;
};

export const NavigationMenuSectionVisibleItemLimitEditor = ({
  sectionId,
  visibleItemLimit,
  onSubmit,
}: NavigationMenuSectionVisibleItemLimitEditorProps) => {
  const { t } = useLingui();
  const { updateItem } = useNavigationMenuItemEditController('workspace');
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(visibleItemLimit);

  const handleChange = (nextValue: number | null) => {
    const limit = isDefined(nextValue)
      ? Math.min(
          Math.max(
            Math.floor(nextValue),
            NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MINIMUM,
          ),
          NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAXIMUM,
        )
      : null;

    setValue(limit);
    void updateItem(sectionId, { visibleItemLimit: limit });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key !== Key.Enter ||
      isKeyboardEventComposing(event.nativeEvent)
    ) {
      return;
    }

    event.preventDefault();
    event.currentTarget.blur();
    onSubmit();
  };

  return (
    <DropdownMenuItemsContainer>
      <NavigationMenuSectionVisibleItemLimitInputFocusEffect
        inputRef={inputRef}
      />
      <NumberStepper
        ref={inputRef}
        inputMode="numeric"
        value={value}
        min={NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MINIMUM}
        max={NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAXIMUM}
        allowOutOfRange
        placeholder={t`All items`}
        aria-label={t`Number of items to show`}
        decrementLabel={t`Decrease value`}
        incrementLabel={t`Increase value`}
        onValueChange={handleChange}
        onKeyDown={handleKeyDown}
      />
    </DropdownMenuItemsContainer>
  );
};
