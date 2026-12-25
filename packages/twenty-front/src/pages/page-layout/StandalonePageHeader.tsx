import { StandalonePageCommandMenu } from '@/command-menu-item/components/StandalonePageCommandMenu';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';

type StandalonePageHeaderProps = {
  pageLayoutId: string;
};

export const StandalonePageHeader = ({
  pageLayoutId,
}: StandalonePageHeaderProps) => {
  const { getIcon } = useIcons();
  const theme = useTheme();
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const navigationMenuItem = navigationMenuItems.find(
    (item) => item.pageLayoutId === pageLayoutId,
  );

  const title = navigationMenuItem?.name ?? '';
  const Icon = isDefined(navigationMenuItem?.icon)
    ? getIcon(navigationMenuItem.icon)
    : undefined;

  return (
    <>
      {isNonEmptyString(title) && <PageTitle title={title} />}
      <PageCardHeader
        icon={isDefined(Icon) ? <Icon size={theme.icon.size.md} /> : undefined}
        title={title}
        actionButton={
          <>
            <StandalonePageCommandMenu />
            {!isLayoutCustomizationModeEnabled && <SidePanelToggleButton />}
          </>
        }
      />
    </>
  );
};
