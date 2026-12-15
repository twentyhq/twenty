import { useId } from 'react';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { SettingsFormAiPanel } from '@/settings-form-ai/components/SettingsFormAiPanel';
import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

type SettingsFormAiProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAi = ({ integration }: SettingsFormAiProps) => {
  const instanceId = `settings-form-ai-${useId()}`;
  const hasAiPermission = useHasPermissionFlag(PermissionFlagType.AI);
  const isSettingsFormAiEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_SETTINGS_FORM_AI_ENABLED,
  );

  if (!hasAiPermission || !isSettingsFormAiEnabled) {
    return null;
  }

  return (
    <SettingsFormAiComponentInstanceContext.Provider value={{ instanceId }}>
      <SettingsFormAiPanel integration={integration} />
    </SettingsFormAiComponentInstanceContext.Provider>
  );
};
