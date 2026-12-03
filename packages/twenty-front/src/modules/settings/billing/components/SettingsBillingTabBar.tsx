import { billingState } from '@/client-config/states/billingState';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { TAB_LIST_GAP } from '@/ui/layout/tab-list/constants/TabListGap';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { matchPath, useLocation } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { NavigationLink } from '@/ui/input/components/NavigationLink';
import { SETTINGS_BILLING_PAGE } from '@/settings/billing/constants/SettingsBillingPage';
import { SETTINGS_BILLING_TAB_ID } from '@/settings/billing/constants/SettingsBillingTabId';
import { TabButton } from 'twenty-ui/components/navigation';
import { IconColorSwatch, IconGauge } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const BILLING_TAB = SETTINGS_BILLING_PAGE.tabs[SETTINGS_BILLING_TAB_ID];

const StyledTabBar = styled.div`
  display: flex;
  flex: 1;
  gap: ${TAB_LIST_GAP}px;
  justify-content: center;
  min-width: 0;
`;

export const SettingsBillingTabBar = () => {
  const { t } = useLingui();
  const location = useLocation();
  const billing = useAtomStateValue(billingState);
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);

  const isBillingEnabled = billing?.isBillingEnabled ?? false;

  if (!isBillingEnabled) {
    return null;
  }

  const billingPath = getSettingsPath(SettingsPath.Billing);
  const plansPath = getSettingsPath(SettingsPath.BillingPlans);
  const limitsPath = getSettingsPath(SettingsPath.BillingLimits);

  const isTabActive = (path: string) =>
    isDefined(matchPath({ path, end: true }, location.pathname));

  const tabs = [
    {
      id: SETTINGS_BILLING_TAB_ID,
      title: t(BILLING_TAB.label),
      Icon: BILLING_TAB.Icon,
      path: billingPath,
      permissionFlag: PermissionFlagType.BILLING,
    },
    {
      id: 'plans',
      title: t`Plans`,
      Icon: IconColorSwatch,
      path: plansPath,
      permissionFlag: PermissionFlagType.BILLING,
    },
    {
      id: 'limits',
      title: t`Limits`,
      Icon: IconGauge,
      path: limitsPath,
      permissionFlag: PermissionFlagType.WORKSPACE,
    },
  ].filter(({ permissionFlag }) => permissionFlagMap[permissionFlag]);

  return (
    <StyledTabBar>
      {tabs.map(({ id, title, Icon, path }) => (
        <NavigationLink key={id} to={path}>
          {({ href, render }) => (
            <TabButton
              data-testid={`tab-${id}`}
              startIcon={<Icon />}
              active={isTabActive(path)}
              aria-current={isTabActive(path) ? 'page' : undefined}
              href={href}
              render={render}
              nativeButton={false}
              role="link"
            >
              {title}
            </TabButton>
          )}
        </NavigationLink>
      ))}
    </StyledTabBar>
  );
};
