import { type ApolloCache, type StoreObject } from '@apollo/client';
import { isBefore } from 'date-fns';
import { applyInboxAction, type InboxAction } from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import {
  getEdgeTypename,
  getNodeTypename,
  isDefined,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { AI_CHAT_THREAD_PARTICIPANT_UNSAVED_UPDATED_AT } from '@/ai-chat/threads/constants/AiChatThreadParticipantUnsavedUpdatedAt';
import { isCachedRelationCopyWithArguments } from '@/apollo/optimistic-effect/utils/isCachedRelationCopyWithArguments';
import { getRefName } from '@/object-record/cache/utils/getRefName';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { type AgentChatThreadParticipantFieldsFragment } from '~/generated-metadata/graphql';

const PARTICIPANT_OBJECT_NAME =
  StandardObjectNameSingular.InboxThreadParticipant;

type ParticipantChange =
  | AgentChatThreadParticipantFieldsFragment
  | { threadId: string; action: InboxAction; now: Date; snoozedUntil?: string };

export const updateCachedInboxThreadParticipant = ({
  cache,
  workspaceMemberId,
  change,
}: {
  cache: ApolloCache;
  workspaceMemberId: string;
  change: ParticipantChange;
}) => {
  const { threadId } = change;

  cache.modify<StoreObject>({
    id: getRefName(StandardObjectNameSingular.InboxThread, threadId),
    fields: {
      participants: (
        connection,
        { readField, toReference, storeFieldName },
      ) => {
        if (
          isCachedRelationCopyWithArguments({
            storeFieldName,
            relationFieldName: 'participants',
          }) ||
          !isObjectRecordConnectionWithRefs(PARTICIPANT_OBJECT_NAME, connection)
        ) {
          return connection;
        }

        const current = connection.edges.find(
          ({ node }) =>
            readField('workspaceMemberId', node) === workspaceMemberId,
        )?.node;
        const updatedAt = current && readField<string>('updatedAt', current);

        if (
          'updatedAt' in change &&
          isDefined(updatedAt) &&
          isBefore(change.updatedAt, updatedAt)
        ) {
          return connection;
        }

        const readDate = (field: string) =>
          readField<string>(field, current) ?? null;
        const participant =
          'action' in change
            ? {
                id: (current && readField<string>('id', current)) ?? v4(),
                updatedAt:
                  updatedAt ?? AI_CHAT_THREAD_PARTICIPANT_UNSAVED_UPDATED_AT,
                threadId,
                ...applyInboxAction({
                  ...change,
                  threadLastActivityAt: readField<string>('lastActivityAt'),
                  participant: current && {
                    lastReadAt: readDate('lastReadAt'),
                    archivedAt: readDate('archivedAt'),
                    snoozedUntil: readDate('snoozedUntil'),
                    isSubscribed:
                      readField<boolean>('isSubscribed', current) ?? false,
                    lastMentionedAt: readDate('lastMentionedAt'),
                    mentionsResolvedAt: readDate('mentionsResolvedAt'),
                  },
                }),
              }
            : change;
        const node = toReference(
          {
            ...participant,
            workspaceMemberId,
            __typename: getNodeTypename(PARTICIPANT_OBJECT_NAME),
          },
          true,
        );

        if (!isDefined(node) || current?.__ref === node.__ref) {
          return connection;
        }

        return {
          ...connection,
          edges: [
            ...connection.edges.filter((edge) => edge.node !== current),
            {
              __typename: getEdgeTypename(PARTICIPANT_OBJECT_NAME),
              node,
              cursor: '',
            },
          ],
        };
      },
    },
  });
};
