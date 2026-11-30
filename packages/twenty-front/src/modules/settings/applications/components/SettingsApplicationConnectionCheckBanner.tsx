import { SettingsApplicationHealthBanner } from '@/settings/applications/components/SettingsApplicationHealthBanner';
import { useRunConnectionChecks } from '@/settings/applications/hooks/useRunConnectionChecks';
import { connectionCheckFamilyState } from '@/settings/applications/states/connectionCheckFamilyState';
import {
  type ConnectionCheckBannerAction,
  getConnectionCheckBanner,
} from '@/settings/applications/utils/getConnectionCheckBanner';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { openUrlInNewTab } from '~/utils/openUrlInNewTab';

type SettingsApplicationConnectionCheckBannerProps = {
  applicationId: string;
  connectedAccountId: string;
};

export const SettingsApplicationConnectionCheckBanner = ({
  applicationId,
  connectedAccountId,
}: SettingsApplicationConnectionCheckBannerProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { runConnectionChecks } = useRunConnectionChecks();
  const [isWaitingForProviderFix, setIsWaitingForProviderFix] = useState(false);
  const connectionCheck = useAtomFamilyStateValue(
    connectionCheckFamilyState,
    connectedAccountId,
  );

  const connectionCheckBanner = getConnectionCheckBanner(connectionCheck);

  if (!isDefined(connectionCheckBanner)) {
    return null;
  }

  const handleActionClick = (action: ConnectionCheckBannerAction) => {
    if (action.kind === 'internal') {
      navigate(action.to);

      return;
    }

    openUrlInNewTab(action.url);
    setIsWaitingForProviderFix(true);
  };

  const handleCheckAgainClick = () => {
    setIsWaitingForProviderFix(false);
    runConnectionChecks(applicationId);
  };

  const { action } = connectionCheckBanner;

  const providerAction = isDefined(action)
    ? { label: action.label, onClick: () => handleActionClick(action) }
    : undefined;

  return (
    <SettingsApplicationHealthBanner
      healthStatus={connectionCheckBanner.status}
      title={connectionCheckBanner.title}
      description={connectionCheckBanner.description}
      action={
        isWaitingForProviderFix
          ? { label: t`Check again`, onClick: handleCheckAgainClick }
          : providerAction
      }
    />
  );
};
