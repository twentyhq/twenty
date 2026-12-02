import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

// TODO(@bosiraphael): remove with IS_INBOX_VIEWS_ENABLED, inbox threads then always use their object routes
export const inboxRecordRouteObjectNamesSelector =
  createAtomSelector<InboxRecordRouteObjectNames | null>({
    key: 'inboxRecordRouteObjectNamesSelector',
    areEqual: isDeeplyEqual,
    get: ({ get }) => {
      const currentWorkspace = get(currentWorkspaceState);
      const isInboxViewsEnabled =
        checkIfFeatureFlagIsEnabledOnWorkspace(
          FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
          currentWorkspace,
        ) &&
        checkIfFeatureFlagIsEnabledOnWorkspace(
          FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
          currentWorkspace,
        );
      const aiChatThreadObjectMetadataItem = get(
        aiChatThreadObjectMetadataItemSelector,
      );

      if (!isInboxViewsEnabled || !isDefined(aiChatThreadObjectMetadataItem)) {
        return null;
      }

      return {
        nameSingular: aiChatThreadObjectMetadataItem.nameSingular,
        namePlural: aiChatThreadObjectMetadataItem.namePlural,
      };
    },
  });
