import { useFocusedPaneLocation } from '@/pane-page/hooks/useFocusedPaneLocation';
import { NavigationDrawerAnimatedCollapseWrapper } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerAnimatedCollapseWrapper';
import { NavigationDrawerOpenedSectionCollapsible } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerOpenedSectionCollapsible';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';
import { NavigationDrawerSectionTitle } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSectionTitle';
import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { IconRocket, type TablerIconsProps } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const GettingStartedOpenedSection = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const { pathname: focusedPanePathname } = useFocusedPaneLocation();
  const isGettingStartedPageOpen = isMatchingPathname(
    focusedPanePathname,
    AppPath.GettingStarted,
  );

  return (
    <NavigationDrawerOpenedSectionCollapsible isOpen={isGettingStartedPageOpen}>
      <NavigationDrawerSection>
        <NavigationDrawerAnimatedCollapseWrapper>
          <NavigationDrawerSectionTitle label={t`Opened`} />
        </NavigationDrawerAnimatedCollapseWrapper>
        <NavigationDrawerItem
          label={t`Getting started`}
          to={AppPath.GettingStarted}
          Icon={({ size, stroke }: TablerIconsProps) => (
            <IconRocket
              size={size}
              stroke={stroke}
              color={theme.tag.text.purple}
            />
          )}
          active={isGettingStartedPageOpen}
        />
      </NavigationDrawerSection>
    </NavigationDrawerOpenedSectionCollapsible>
  );
};
