import { useRunConnectionChecks } from '@/settings/applications/hooks/useRunConnectionChecks';
import { useEffect } from 'react';

type SettingsApplicationConnectionChecksEffectProps = {
  applicationId: string;
};

export const SettingsApplicationConnectionChecksEffect = ({
  applicationId,
}: SettingsApplicationConnectionChecksEffectProps) => {
  const { runConnectionChecks } = useRunConnectionChecks();

  useEffect(() => {
    runConnectionChecks(applicationId);
  }, [applicationId, runConnectionChecks]);

  return null;
};
