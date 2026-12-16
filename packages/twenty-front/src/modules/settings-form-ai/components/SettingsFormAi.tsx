import { useId } from 'react';

import { SettingsFormAiPanel } from '@/settings-form-ai/components/SettingsFormAiPanel';
import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { useCanUseSettingsFormAi } from '@/settings-form-ai/hooks/useCanUseSettingsFormAi';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';

type SettingsFormAiProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAi = ({ integration }: SettingsFormAiProps) => {
  const instanceId = `settings-form-ai-${useId()}`;
  const canUseSettingsFormAi = useCanUseSettingsFormAi();

  if (!canUseSettingsFormAi) {
    return null;
  }

  return (
    <SettingsFormAiComponentInstanceContext.Provider value={{ instanceId }}>
      <SettingsFormAiPanel integration={integration} />
    </SettingsFormAiComponentInstanceContext.Provider>
  );
};
