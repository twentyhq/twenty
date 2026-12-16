import { SettingsApplicationHealthBanner } from '@/settings/applications/components/SettingsApplicationHealthBanner';
import {
  type ConnectionCheckBanner,
  type ConnectionCheckBannerAction,
} from '@/settings/applications/utils/getConnectionCheckBanner';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { openUrlInNewTab } from '~/utils/openUrlInNewTab';

type SettingsApplicationConnectionCheckBannerProps = {
  connectionCheckBanner: ConnectionCheckBanner;
  onCheckAgain: () => void;
};

export const SettingsApplicationConnectionCheckBanner = ({
  connectionCheckBanner,
  onCheckAgain,
}: SettingsApplicationConnectionCheckBannerProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [isWaitingForProviderFix, setIsWaitingForProviderFix] = useState(false);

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
    onCheckAgain();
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
