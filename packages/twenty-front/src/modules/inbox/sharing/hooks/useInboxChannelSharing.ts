import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRunInboxChannelMutation } from '@/inbox/hooks/useRunInboxChannelMutation';
import { type InboxChannelAccessLevel } from '@/inbox/sharing/types/InboxChannelAccessLevel';
import { buildInboxChannelSharing } from '@/inbox/sharing/utils/buildInboxChannelSharing';
import { getShareIdsWithoutAiAccess } from '@/inbox/sharing/utils/getShareIdsWithoutAiAccess';
import { type SharingState } from '@/object-record/record-sharing/types/SharingState';
import {
  GetInboxChannelSharingDocument,
  type InboxChannelSharingFieldsFragment,
  RemoveInboxChannelShareDocument,
  SetInboxChannelShareDocument,
} from '~/generated-metadata/graphql';

export const useInboxChannelSharing = (channelId: string) => {
  const { runInboxChannelMutation } = useRunInboxChannelMutation();
  const [isSaving, setIsSaving] = useState(false);
  const { data, loading, error, refetch, updateQuery } = useQuery(
    GetInboxChannelSharingDocument,
    { variables: { channelId }, fetchPolicy: 'network-only' },
  );
  const channelSharing = data?.agentChatChannelSharing;

  const changeSharing = async (
    mutate: () => Promise<InboxChannelSharingFieldsFragment | undefined>,
  ) => {
    setIsSaving(true);

    const updatedSharing = await mutate();

    setIsSaving(false);

    if (!isDefined(updatedSharing)) {
      return undefined;
    }

    updateQuery(() => ({ agentChatChannelSharing: updatedSharing }));

    return buildInboxChannelSharing(updatedSharing);
  };

  const sharingState: SharingState<InboxChannelAccessLevel> = {
    sharing: isDefined(channelSharing)
      ? buildInboxChannelSharing(channelSharing)
      : undefined,
    loading,
    error,
    saving: isSaving,
    setShare: ({ principal }) =>
      changeSharing(
        async () =>
          (
            await runInboxChannelMutation({
              mutation: SetInboxChannelShareDocument,
              variables: { channelId, principal },
            })
          )?.setAgentChatChannelShare,
      ),
    removeShare: ({ principal }) =>
      changeSharing(
        async () =>
          (
            await runInboxChannelMutation({
              mutation: RemoveInboxChannelShareDocument,
              variables: { channelId, principal },
            })
          )?.removeAgentChatChannelShare,
      ),
    refetch,
  };

  const shareIdsWithoutAiAccess = getShareIdsWithoutAiAccess(
    channelSharing?.shares ?? [],
  );

  return { sharingState, shareIdsWithoutAiAccess };
};
