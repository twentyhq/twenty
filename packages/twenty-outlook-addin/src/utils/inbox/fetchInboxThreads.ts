import { isNonEmptyString } from '@sniptt/guards';
import {
  AgentChatThreadConversationType,
  computeAgentChatThreadPresetFilterGqlFilter,
} from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isPlainObject, pascalCase } from 'twenty-shared/utils';

import { GRAPHQL_NAME_PATTERN } from '../../constants/GRAPHQL_NAME_PATTERN';
import { INBOX_THREADS_LIMIT } from '../../constants/INBOX_THREADS_LIMIT';
import { i18n } from '../../shared/i18n';
import { type InboxFilter } from '../../types/InboxFilter';
import { type InboxThread } from '../../types/InboxThread';
import { type InboxThreadsPage } from '../../types/InboxThreadsPage';
import { fetchObjectMetadata } from '../metadata/fetchObjectMetadata';
import { requestGraphql } from '../requestGraphql';
import { requireFreshSession } from '../requireFreshSession';
import { fetchCurrentWorkspaceMemberId } from './fetchCurrentWorkspaceMemberId';
import { findInboxThreadObjectMetadata } from './findInboxThreadObjectMetadata';

const readNullableString = (value: unknown) =>
  isNonEmptyString(value) ? value : null;

const toInboxThread = (node: Record<string, unknown>): InboxThread | null =>
  isNonEmptyString(node.id)
    ? {
        id: node.id,
        title: readNullableString(node.title),
        lastMessageText: readNullableString(node.lastMessageText),
        lastActivityAt: readNullableString(node.lastActivityAt),
        isDirectMessage:
          node.conversationType ===
          AgentChatThreadConversationType.DIRECT_MESSAGE,
      }
    : null;

// Same filters and order as Twenty's Inbox list, read through the threads object
export const fetchInboxThreads = async ({
  filter,
  after = null,
}: {
  filter: InboxFilter;
  after?: string | null;
}): Promise<InboxThreadsPage> => {
  const [objectMetadataItems, workspaceMemberId] = await Promise.all([
    fetchObjectMetadata(),
    fetchCurrentWorkspaceMemberId(),
  ]);
  const threadObjectMetadata =
    findInboxThreadObjectMetadata(objectMetadataItems);

  if (
    !isDefined(threadObjectMetadata) ||
    !GRAPHQL_NAME_PATTERN.test(threadObjectMetadata.nameSingular) ||
    !GRAPHQL_NAME_PATTERN.test(threadObjectMetadata.namePlural)
  ) {
    throw new Error(i18n._('The Inbox is not available in this workspace.'));
  }

  const { nameSingular, namePlural } = threadObjectMetadata;
  const typeName = pascalCase(nameSingular);
  const data = await requestGraphql<Record<string, unknown>>({
    session: await requireFreshSession(),
    endpoint: 'graphql',
    query: doNotTranslate(
      `query OutlookAddinInboxThreads($filter: ${typeName}FilterInput, $orderBy: [${typeName}OrderByInput], $after: String) { ${namePlural}(filter: $filter, orderBy: $orderBy, first: ${INBOX_THREADS_LIMIT}, after: $after) { pageInfo { hasNextPage endCursor } edges { node { id title conversationType lastActivityAt lastMessageText } } } }`,
    ),
    variables: {
      filter: {
        and: [
          { deletedAt: { is: 'NULL' } },
          computeAgentChatThreadPresetFilterGqlFilter({
            presetFilter: filter,
            workspaceMemberId,
          }),
        ],
      },
      orderBy: [{ lastActivityAt: 'DescNullsLast' }],
      after,
    },
  });

  const connection = data[namePlural];

  if (!isPlainObject(connection) || !Array.isArray(connection.edges)) {
    return { threads: [], endCursor: null, hasNextPage: false };
  }

  const pageInfo = isPlainObject(connection.pageInfo)
    ? connection.pageInfo
    : {};

  return {
    threads: connection.edges
      .map((edge: unknown) =>
        isPlainObject(edge) && isPlainObject(edge.node)
          ? toInboxThread(edge.node)
          : null,
      )
      .filter(isDefined),
    endCursor: readNullableString(pageInfo.endCursor),
    hasNextPage: pageInfo.hasNextPage === true,
  };
};
