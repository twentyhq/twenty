import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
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
      const inboxThreadObjectMetadataItem = get(
        objectMetadataItemFamilySelector,
        {
          objectName: StandardObjectNameSingular.AgentChatThread,
          objectNameType: 'singular',
        },
      );

      if (!isInboxViewsEnabled || !isDefined(inboxThreadObjectMetadataItem)) {
        return null;
      }

      return {
        nameSingular: inboxThreadObjectMetadataItem.nameSingular,
        namePlural: inboxThreadObjectMetadataItem.namePlural,
      };
    },
  });
