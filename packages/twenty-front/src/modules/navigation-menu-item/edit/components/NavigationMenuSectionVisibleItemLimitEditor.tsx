import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useState } from 'react';
import { Key } from 'ts-key-enum';

import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MIN } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMin';
import { NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAX } from '@/navigation-menu-item/common/constants/NavigationMenuSectionVisibleItemLimitMax';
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
  const [value, setValue] = useState(visibleItemLimit?.toString() ?? '');

  const handleChange = (nextValue: string) => {
    setValue(nextValue);

    if (!isNonEmptyString(nextValue.trim())) {
      void updateItem(sectionId, { visibleItemLimit: null });
      return;
    }

    const parsedValue = Number(nextValue);

    if (!Number.isFinite(parsedValue)) {
      return;
    }

    const limit = Math.min(
      Math.max(
        Math.floor(parsedValue),
        NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MIN,
      ),
      NAVIGATION_MENU_SECTION_VISIBLE_ITEM_LIMIT_MAX,
    );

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
    onSubmit();
  };

  return (
    <DropdownMenuItemsContainer>
      <TextInput
        type="number"
        inputMode="numeric"
        value={value}
        placeholder={t`All items`}
        aria-label={t`Number of items to show`}
        autoFocus
        onFocus={(event) => event.target.select()}
        autoGrow={false}
        sizeVariant="sm"
        fullWidth
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />
    </DropdownMenuItemsContainer>
  );
};
