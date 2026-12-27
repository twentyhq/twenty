import { useStore } from 'jotai';
import { useCallback } from 'react';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { AI_CHAT_THREAD_RECORD_GQL_FIELDS } from '@/ai-chat/threads/constants/AiChatThreadRecordGqlFields';
import { AI_CHAT_THREADS_FILTER } from '@/ai-chat/threads/constants/AiChatThreadsFilter';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { useStoreLoadedAiChatThreads } from '@/ai-chat/threads/hooks/useStoreLoadedAiChatThreads';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

// Runs above the routes, where the object metadata the record hooks require
// may not be loaded yet, and reads a missing thread as null rather than an error
export const useLoadAiChatThread = () => {
  const store = useStore();
  const apolloCoreClient = useApolloCoreClient();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
  const { storeLoadedAiChatThreads } = useStoreLoadedAiChatThreads();

  const loadAiChatThread = useCallback(
    async (threadId: string) => {
      const objectPermissionsByObjectMetadataId = store.get(
        objectPermissionsByObjectMetadataIdSelector.atom,
      );
      const aiChatThreadObjectMetadataItem = store.get(
        aiChatThreadObjectMetadataItemSelector.atom,
      );

      if (
        !store.get(permissionFlagMapSelector.atom)[PermissionFlagType.AI] ||
        store.get(currentWorkspaceState.atom)?.activationStatus ===
          WorkspaceActivationStatus.SUSPENDED ||
        !isDefined(aiChatThreadObjectMetadataItem) ||
        !isNonEmptyArray(aiChatThreadObjectMetadataItem.readableFields) ||
        !canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions: getObjectPermissionsForObject(
            objectPermissionsByObjectMetadataId,
            aiChatThreadObjectMetadataItem.id,
          ),
          operationType: 'read',
        })
      ) {
        return undefined;
      }

      const result = await apolloCoreClient
        .query<RecordGqlOperationFindManyResult>({
          query: generateFindManyRecordsQuery({
            objectMetadataItem: aiChatThreadObjectMetadataItem,
            objectMetadataItems: store.get(objectMetadataItemsSelector.atom),
            recordGqlFields: AI_CHAT_THREAD_RECORD_GQL_FIELDS,
            objectPermissionsByObjectMetadataId,
          }).query,
          variables: {
            filter: { and: [AI_CHAT_THREADS_FILTER, { id: { eq: threadId } }] },
            limit: 1,
          },
          fetchPolicy: 'network-only',
        })
        .catch((error) => {
          logError(error);

          return undefined;
        });

      const connection =
        result?.data?.[aiChatThreadObjectMetadataItem.namePlural];

      if (!isDefined(connection)) {
        return undefined;
      }

      const [thread] = getRecordsFromRecordConnection<LoadedAiChatThread>({
        recordConnection: connection,
      });

      if (!isDefined(thread)) {
        return null;
      }

      await refreshAiChatThreadPermissions([thread.id]);

      const [loadedThread] = storeLoadedAiChatThreads([thread]);

      return loadedThread;
    },
    [
      apolloCoreClient,
      refreshAiChatThreadPermissions,
      store,
      storeLoadedAiChatThreads,
    ],
  );

  return { loadAiChatThread };
};
