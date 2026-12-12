import { billingState } from '@/client-config/states/billingState';
import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_ADMIN_TABS } from '@/settings/admin-panel/constants/SettingsAdminTabs';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { IconKey } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

export const useSettingsAdminTabs = () => {
  const { t } = useLingui();
  const billing = useAtomStateValue(billingState);
  const { hasRequiredAccess } = useSettingsRequiredAccess();

  const isBillingEnabled = billing?.isBillingEnabled;

  return [
    ...Object.entries(SETTINGS_ADMIN_PAGE.tabs).map(([id, tab]) => ({
      id,
      title: t(tab.label),
      Icon: tab.Icon,
      disabled: !hasRequiredAccess(tab),
    })),
    ...(!isBillingEnabled
      ? [
          {
            id: SETTINGS_ADMIN_TABS.ORGANIZATION,
            title: t`Organization`,
            Icon: IconKey,
            disabled: false,
          },
        ]
      : []),
  ];
};
