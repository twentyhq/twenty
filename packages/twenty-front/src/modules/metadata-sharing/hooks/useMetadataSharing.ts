import { useMutation, useQuery } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { SHARE_PERMISSION_FLAG_BY_METADATA_NAME } from '@/metadata-sharing/constants/SharePermissionFlagByMetadataName';
import { buildMetadataSharing } from '@/metadata-sharing/utils/buildMetadataSharing';
import { buildReadOnlySharing } from '@/metadata-sharing/utils/buildReadOnlySharing';
import { type SharingState } from '@/object-record/record-sharing/types/SharingState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import {
  BillingEntitlementKey,
  GetMetadataSharingDocument,
  type MetadataShareAccessLevel,
  type MetadataSharingFieldsFragment,
  RemoveMetadataShareDocument,
  SetMetadataShareDocument,
  type ShareableMetadataInput,
} from '~/generated-metadata/graphql';

export const useMetadataSharing = ({
  metadata,
  isPrivate,
  canManageSharing,
}: {
  metadata: ShareableMetadataInput;
  isPrivate: boolean;
  canManageSharing: boolean;
}): Omit<SharingState<MetadataShareAccessLevel>, 'setPrivate'> => {
  const { enqueueToast } = useToast();
  const hasSharePermission = useHasPermissionFlag(
    SHARE_PERMISSION_FLAG_BY_METADATA_NAME[metadata.metadataName],
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const hasSharingEntitlement = checkIfBillingEntitlementIsEnabledOnWorkspace(
    BillingEntitlementKey.RECORD_SHARING,
    currentWorkspace,
  );
  const { data, loading, error, refetch, updateQuery } = useQuery(
    GetMetadataSharingDocument,
    {
      variables: { metadata },
      fetchPolicy: 'network-only',
      skip: !canManageSharing,
    },
  );
  const [setShareMutation, { loading: savingShare }] = useMutation(
    SetMetadataShareDocument,
  );
  const [removeShareMutation, { loading: removingShare }] = useMutation(
    RemoveMetadataShareDocument,
  );

  const buildSharing = (
    metadataSharing: MetadataSharingFieldsFragment | undefined,
  ) =>
    isDefined(metadataSharing) && isDefined(currentWorkspaceMember)
      ? buildMetadataSharing({
          metadataSharing,
          isPrivate,
          ownerWorkspaceMemberId: currentWorkspaceMember.id,
        })
      : undefined;

  const changeSharing = async (
    mutate: () => Promise<MetadataSharingFieldsFragment | undefined>,
  ) => {
    try {
      const metadataSharing = await mutate();

      if (isDefined(metadataSharing)) {
        updateQuery(() => ({ metadataSharing }));
      }

      return buildSharing(metadataSharing);
    } catch (mutationError) {
      enqueueToast(getToastOptionsFromError({ error: mutationError }));

      return undefined;
    }
  };

  const setShare: SharingState<MetadataShareAccessLevel>['setShare'] = ({
    principal,
    accessLevel,
  }) =>
    changeSharing(
      async () =>
        (
          await setShareMutation({
            variables: { metadata, principal, accessLevel },
          })
        ).data?.setMetadataShare,
    );

  return {
    sharing: canManageSharing
      ? buildSharing(data?.metadataSharing)
      : buildReadOnlySharing(isPrivate),
    loading,
    error,
    saving: savingShare || removingShare,
    isUpgradeRequired: hasSharePermission && !hasSharingEntitlement,
    setShare:
      hasSharePermission && hasSharingEntitlement ? setShare : undefined,
    removeShare: ({ principal }) =>
      changeSharing(
        async () =>
          (await removeShareMutation({ variables: { metadata, principal } }))
            .data?.removeMetadataShare,
      ),
    refetch,
  };
};
