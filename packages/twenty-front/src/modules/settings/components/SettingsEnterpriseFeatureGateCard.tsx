import { useLingui } from '@lingui/react/macro';
import { currentUserState } from '@/auth/states/currentUserState';
import { billingState } from '@/client-config/states/billingState';
import { SettingsOptionCardContentButton } from '@/settings/components/SettingsOptions/SettingsOptionCardContentButton';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SettingsPath } from 'twenty-shared/types';
import { IconArrowUp, IconLock } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Card } from 'twenty-ui/primitives/surfaces';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const SettingsEnterpriseFeatureGateCard = ({
  description,
}: {
  description: string;
}) => {
  const { t } = useLingui();
  const currentUser = useAtomStateValue(currentUserState);
  const billing = useAtomStateValue(billingState);
  const navigateSettings = useNavigateSettings();

  const isBillingEnabled = billing?.isBillingEnabled ?? false;
  const canAccessAdminPanel = currentUser?.canAccessFullAdminPanel ?? false;
  const canDisplayUpgradeButton = isBillingEnabled || canAccessAdminPanel;
  const upgradeSettingsPath = isBillingEnabled
    ? SettingsPath.BillingPlans
    : SettingsPath.AdminPanelOrganization;

  return (
    <Card.Root>
      <SettingsOptionCardContentButton
        Icon={IconLock}
        title={t`Organization feature`}
        description={description}
        Button={
          canDisplayUpgradeButton ? (
            <Button
              size="sm"
              startIcon={<IconArrowUp />}
              onClick={() => navigateSettings(upgradeSettingsPath)}
              variant="solid"
              color="accent"
            >
              {t`Activate`}
            </Button>
          ) : undefined
        }
      />
    </Card.Root>
  );
};
