import { useLingui } from '@lingui/react/macro';

import { SettingsBillingPartnerCodeForm } from '@/settings/billing/components/SettingsBillingPartnerCodeForm';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';

export const SettingsPartner = () => {
  const { t } = useLingui();

  return (
    <SettingsPageLayout
      title={t`Partner`}
      section="workspace"
      links={[{ children: t`Partner` }]}
    >
      <SettingsPageContainer>
        <SettingsBillingPartnerCodeForm />
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
