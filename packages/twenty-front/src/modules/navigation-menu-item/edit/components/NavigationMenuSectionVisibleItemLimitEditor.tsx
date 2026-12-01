import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useRef, useState } from 'react';
import { Key } from 'ts-key-enum';

import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MINIMUM } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMinimum';
import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAXIMUM } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMaximum';
import { NavigationMenuSectionVisibleItemLimitInputFocusEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuSectionVisibleItemLimitInputFocusEffect';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { TextInput } from '@/ui/input/components/TextInput';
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
  const [value, setValue] = useState(visibleItemLimit?.toString() ?? '');
  const [savedLimit, setSavedLimit] = useState(visibleItemLimit);

  const saveLimit = (limit: number | null) => {
    setSavedLimit(limit);
    void updateItem(sectionId, { visibleItemLimit: limit });
  };

  const showSavedLimit = () => setValue(savedLimit?.toString() ?? '');

  const handleChange = (nextValue: string) => {
    setValue(nextValue);

    if (!isNonEmptyString(nextValue.trim())) {
      saveLimit(null);
      return;
    }

    const parsedValue = Number(nextValue);

    if (!Number.isFinite(parsedValue)) {
      return;
    }

    saveLimit(
      Math.min(
        Math.max(
          Math.floor(parsedValue),
          NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MINIMUM,
        ),
        NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAXIMUM,
      ),
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key !== Key.Enter ||
      isKeyboardEventComposing(event.nativeEvent)
    ) {
      return;
    }

    event.preventDefault();
    showSavedLimit();
    onSubmit();
  };

  return (
    <DropdownMenuItemsContainer>
      <NavigationMenuSectionVisibleItemLimitInputFocusEffect
        inputRef={inputRef}
      />
      <TextInput
        ref={inputRef}
        type="number"
        inputMode="numeric"
        value={value}
        placeholder={t`All items`}
        aria-label={t`Number of items to show`}
        autoGrow={false}
        sizeVariant="sm"
        fullWidth
        onChange={handleChange}
        onBlur={showSavedLimit}
        onKeyDown={handleKeyDown}
      />
    </DropdownMenuItemsContainer>
  );
};
