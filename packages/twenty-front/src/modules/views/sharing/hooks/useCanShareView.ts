import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { type View } from '@/views/types/View';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useCanShareView = (
  view: Pick<View, 'callerPermissions'> | undefined,
) => {
  const isMetadataSharingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
  );

  return isMetadataSharingEnabled && view?.callerPermissions?.canShare === true;
};
