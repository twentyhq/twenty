import { useCallback, useMemo } from 'react';
import {
  StandardObjectNameSingular,
  type RecordGqlFields,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { getActivityTargetsFilter } from '@/activities/utils/getActivityTargetsFilter';
import { type AiChatThreadTargetRecord } from '@/ai-chat/threads/types/AiChatThreadTargetRecord';
import { fetchAllAiChatThreadLinkIds } from '@/ai-chat/threads/utils/fetchAllAiChatThreadLinkIds';
import { getAiChatThreadsForRecordPage } from '@/ai-chat/threads/utils/getAiChatThreadsForRecordPage';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { buildIdentifierGqlFields } from '@/object-record/graphql/record-gql-fields/utils/buildIdentifierGqlFields';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useFindManyRecordsQuery } from '@/object-record/hooks/useFindManyRecordsQuery';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { useObjectMorphJunctionConfig } from '@/object-record/record-field/ui/hooks/useObjectMorphJunctionConfig';
import { isFetchingMoreRecordsFamilyState } from '@/object-record/states/isFetchingMoreRecordsFamilyState';
import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';
import { type TargetRecordIdentifier } from '@/ui/layout/contexts/TargetRecordIdentifier';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const CHAT_THREADS_FOR_RECORD_PAGE_SIZE = 20;

const CHAT_THREAD_LINK_GQL_FIELDS = {
  id: true,
  threadId: true,
} satisfies RecordGqlFields;

const CHAT_THREADS_FOR_RECORD_GQL_FIELDS = {
  id: true,
  threadId: true,
  thread: {
    id: true,
    title: true,
    conversationType: true,
    directMessageFirstWorkspaceMemberId: true,
    directMessageSecondWorkspaceMemberId: true,
    deletedAt: true,
    createdAt: true,
    updatedAt: true,
    channelId: true,
    lastActivityAt: true,
    lastMessageText: true,
    lastMessageSenderWorkspaceMemberId: true,
    writerWorkspaceMemberIds: true,
    workspaceMemberId: true,
    pendingQuestionMessageId: true,
  },
} satisfies RecordGqlFields;

const LINK_OPERATION_TYPES: ObjectRecordOperation['type'][] = [
  'create-one',
  'create-many',
];

const THREAD_OPERATION_TYPES: ObjectRecordOperation['type'][] = [
  'delete-one',
  'delete-many',
  'restore-one',
  'restore-many',
  'destroy-one',
  'destroy-many',
];

export const useAiChatThreadsForRecord = ({
  id,
  targetObjectNameSingular,
}: TargetRecordIdentifier) => {
  const apolloCoreClient = useApolloCoreClient();
  const { objectMetadataItems } = useObjectMetadataItems();
  const junctionConfig = useObjectMorphJunctionConfig({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
  });

  const filter = useMemo(
    () =>
      isDefined(junctionConfig)
        ? getActivityTargetsFilter({
            targetableObjects: [{ id, targetObjectNameSingular }],
            activityTargetObjectMetadata: junctionConfig.junctionObjectMetadata,
            objectMetadataItems,
          })
        : undefined,
    [id, junctionConfig, objectMetadataItems, targetObjectNameSingular],
  );

  const isRecordLinkable = isNonEmptyArray(filter?.or);
  const chatObjectMetadataItem = objectMetadataItems.find(
    ({ nameSingular }) =>
      nameSingular === StandardObjectNameSingular.InboxThread,
  );

  const recordGqlFields = useMemo(
    () => ({
      ...CHAT_THREADS_FOR_RECORD_GQL_FIELDS,
      thread: {
        ...CHAT_THREADS_FOR_RECORD_GQL_FIELDS.thread,
        ...(isDefined(chatObjectMetadataItem) &&
          buildIdentifierGqlFields(chatObjectMetadataItem)),
      },
    }),
    [chatObjectMetadataItem],
  );

  const {
    records: links,
    loading,
    error,
    refetch,
    fetchMoreRecords,
    hasNextPage,
    queryIdentifier,
  } = useFindManyRecords<AiChatThreadTargetRecord>({
    objectNameSingular: StandardObjectNameSingular.InboxThreadTarget,
    skip: !isRecordLinkable,
    filter,
    orderBy: [
      {
        thread: { lastActivityAt: 'DescNullsLast' },
      },
    ] satisfies RecordGqlOperationOrderBy,
    recordGqlFields,
    limit: CHAT_THREADS_FOR_RECORD_PAGE_SIZE,
  });

  const { findManyRecordsQuery: findThreadLinksQuery } =
    useFindManyRecordsQuery({
      objectNameSingular: StandardObjectNameSingular.InboxThreadTarget,
      recordGqlFields: CHAT_THREAD_LINK_GQL_FIELDS,
    });
  const junctionObjectPermissions = useObjectPermissionsForObject(
    junctionConfig?.junctionObjectMetadata.id ?? '',
  );
  const canReadSomeRecords = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: junctionObjectPermissions,
    operationType: 'read',
  });

  const { threads, refetchLimit } = getAiChatThreadsForRecordPage({
    links,
    pageSize: CHAT_THREADS_FOR_RECORD_PAGE_SIZE,
  });

  const isFetchingMoreRecords = useAtomFamilyStateValue(
    isFetchingMoreRecordsFamilyState,
    queryIdentifier,
  );

  const fetchMoreThreads = useCallback(() => {
    if (!isRecordLinkable || !hasNextPage || loading || isFetchingMoreRecords) {
      return;
    }

    return fetchMoreRecords();
  }, [
    fetchMoreRecords,
    hasNextPage,
    isFetchingMoreRecords,
    isRecordLinkable,
    loading,
  ]);

  const operationSignature = useMemo(
    () => ({
      objectNameSingular: StandardObjectNameSingular.InboxThreadTarget,
      variables: { filter },
    }),
    [filter],
  );

  useListenToEventsForQuery({
    queryId: `chat-threads-for-record-${targetObjectNameSingular}-${id}`,
    operationSignature,
    skip: !isRecordLinkable,
  });

  const refetchThreads = useCallback(
    () =>
      refetch({
        limit: refetchLimit,
        lastCursor: undefined,
      }),
    [refetchLimit, refetch],
  );

  const refetchLinks = useCallback(() => {
    void refetchThreads();
  }, [refetchThreads]);

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: refetchLinks,
    objectMetadataItemId: junctionConfig?.junctionObjectMetadata.id,
    operationTypes: LINK_OPERATION_TYPES,
    enabled: isRecordLinkable,
  });

  const getAllLinkIdsToThread = async (threadId: string) => {
    if (
      !isRecordLinkable ||
      !canReadSomeRecords ||
      !isDefined(junctionConfig) ||
      !isDefined(filter)
    ) {
      return [];
    }

    return fetchAllAiChatThreadLinkIds({
      apolloCoreClient,
      query: findThreadLinksQuery,
      filter: {
        and: [
          filter,
          { [junctionConfig.sourceJoinColumnName]: { eq: threadId } },
        ],
      },
      objectNamePlural: junctionConfig.junctionObjectMetadata.namePlural,
    });
  };

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: refetchLinks,
    objectMetadataItemId: chatObjectMetadataItem?.id,
    operationTypes: THREAD_OPERATION_TYPES,
    enabled: isRecordLinkable && isDefined(chatObjectMetadataItem),
  });

  return {
    threads,
    getAllLinkIdsToThread,
    loading,
    error,
    refetch: refetchThreads,
    fetchMoreThreads,
    hasNextPage,
    isFetchingMoreThreads: isFetchingMoreRecords,
  };
};
