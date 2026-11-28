import { useRunConnectionCheck } from '@/settings/applications/hooks/useRunConnectionCheck';
import { useEffect } from 'react';

type SettingsApplicationConnectionCheckEffectProps = {
  connectedAccountId: string;
};

export const SettingsApplicationConnectionCheckEffect = ({
  connectedAccountId,
}: SettingsApplicationConnectionCheckEffectProps) => {
  const { runConnectionCheck } = useRunConnectionCheck();

  // A check's action is usually fixed at the provider, in another tab, so check again on return.
  useEffect(() => {
    runConnectionCheck(connectedAccountId);

    const checkAgainOnFocus = () => {
      if (document.visibilityState === 'visible') {
        runConnectionCheck(connectedAccountId);
      }
    };

    window.addEventListener('focus', checkAgainOnFocus);

    return () => window.removeEventListener('focus', checkAgainOnFocus);
  }, [connectedAccountId, runConnectionCheck]);

  return null;
};
