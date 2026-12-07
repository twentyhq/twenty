import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';

import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type NavigationMenuItemSelectableItemProps = {
  item: NavigationMenuItemOption;
  isPreviewed?: boolean;
};

export const NavigationMenuItemSelectableItem = ({
  item,
  isPreviewed = false,
}: NavigationMenuItemSelectableItemProps) => {
  const { t } = useLingui();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const alreadyAddedText = isCustomizableSidebarEnabled
    ? t`Already in this section`
    : t`Already in sidebar`;

  return (
    <Dropdown.OptionItem
      data-agent-preview-id={
        typeof item.icon === 'function' ? item.id : undefined
      }
      color={item.accent === 'danger' ? 'danger' : 'neutral'}
      startIcon={
        <>
          <SelectOptionIcon Icon={item.Icon} />
          {typeof item.icon === 'function' ? item.icon(isPreviewed) : item.icon}
        </>
      }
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
