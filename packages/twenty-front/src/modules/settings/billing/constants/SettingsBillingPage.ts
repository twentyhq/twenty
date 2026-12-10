import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconCreditCard } from 'twenty-ui/icon';

import { SETTINGS_BILLING_SECTION_IDS } from '@/settings/billing/constants/SettingsBillingSectionIds';
import { SETTINGS_BILLING_TAB_ID } from '@/settings/billing/constants/SettingsBillingTabId';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_BILLING_PAGE = {
  path: SettingsPath.Billing,
  label: msg`Billing`,
  Icon: IconCreditCard,
  tabs: {
    [SETTINGS_BILLING_TAB_ID]: {
      label: msg`Billing`,
      Icon: IconCreditCard,
      sections: {
        [SETTINGS_BILLING_SECTION_IDS.BILLING_INFORMATION]: {
          label: msg`Manage billing information`,
          keywords: [msg`Invoices`, msg`Payment method`],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
