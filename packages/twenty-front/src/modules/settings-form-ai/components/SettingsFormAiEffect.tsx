import { useEffect } from 'react';

import { useStopSettingsFormAiRun } from '@/settings-form-ai/hooks/useStopSettingsFormAiRun';
import { settingsFormAiIntegrationComponentState } from '@/settings-form-ai/states/settingsFormAiIntegrationComponentState';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

type SettingsFormAiEffectProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAiEffect = ({
  integration,
}: SettingsFormAiEffectProps) => {
  const setSettingsFormAiIntegration = useSetAtomComponentState(
    settingsFormAiIntegrationComponentState,
  );
  const stopSettingsFormAiRun = useStopSettingsFormAiRun();

  useEffect(() => {
    setSettingsFormAiIntegration(integration);
  }, [integration, setSettingsFormAiIntegration]);

  useEffect(
    () => () => {
      stopSettingsFormAiRun();
    },
    [stopSettingsFormAiRun],
  );

  return null;
};
