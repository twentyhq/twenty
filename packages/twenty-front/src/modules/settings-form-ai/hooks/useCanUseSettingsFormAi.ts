import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

export const useCanUseSettingsFormAi = () => {
  const hasAiPermission = useHasPermissionFlag(PermissionFlagType.AI);
  const isSettingsFormAiEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_SETTINGS_FORM_AI_ENABLED,
  );

  return hasAiPermission && isSettingsFormAiEnabled;
};
