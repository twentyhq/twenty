import { useQuery } from '@apollo/client/react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  GetSharedItemsDocument,
  PermissionFlagType,
  type RecordSharePrincipalInput,
} from '~/generated-metadata/graphql';

export const useSharedItems = (principal: RecordSharePrincipalInput) => {
  const isMetadataSharingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);

  const { data, error } = useQuery(GetSharedItemsDocument, {
    variables: { principal },
    fetchPolicy: 'cache-and-network',
    skip: !isMetadataSharingEnabled || !canManageRoles,
  });

  return { sharedItems: data?.sharedItems ?? [], error };
};
