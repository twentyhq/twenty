import { Injectable } from '@nestjs/common';
import { isString } from '@sniptt/guards';
import {
  INBOX_OBJECT_NAMES_BY_LEGACY_NAME,
  type LegacyInboxObjectName,
} from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';

import { AgentHistoryStorageException } from 'src/engine/metadata-modules/ai/ai-history/exceptions/agent-history-storage.exception';
import { type AgentHistoryObjectName } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-object-name.type';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { validateAgentHistoryConversationRecordsOrThrow } from 'src/engine/metadata-modules/ai/ai-history/utils/validate-agent-history-conversation-records-or-throw.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

@Injectable()
export class AgentHistoryTransactionService {
  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {}

  async run<TResult>({
    workspaceId,
    threadId,
    work,
  }: {
    workspaceId: string;
    threadId: string | null;
    work: (scope: AgentHistoryTransactionScope) => Promise<TResult>;
  }): Promise<TResult> {
    return this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      (transactionScope) => {
        const getRepository = (name: LegacyInboxObjectName) =>
          transactionScope.getRepositoryWithoutPermissionChecks(
            INBOX_OBJECT_NAMES_BY_LEGACY_NAME[name],
            { shouldSkipEventEmission: true },
          );

        const writtenMessageIds = new Set<string>();
        const trackWrittenMessages = ({
          name,
          identifiers,
        }: {
          name: AgentHistoryObjectName;
          identifiers: { id?: unknown }[];
        }) => {
          const recordIds = identifiers.map(({ id }) => {
            if (!isString(id)) {
              throw new AgentHistoryStorageException({
                code: 'INVALID_RECORD_IDENTIFIER',
                message: doNotTranslate(
                  `Agent history ${name} write returned a non-string record ID`,
                ),
              });
            }

            return id;
          });

          if (name === 'agentMessage') {
            for (const recordId of recordIds) {
              writtenMessageIds.add(recordId.toLowerCase());
            }
          }
        };

        return work({
          threadId,
          executeRawQuery: transactionScope.executeRawQuery,
          insert: async ({ name, values }) => {
            validateAgentHistoryConversationRecordsOrThrow({
              name,
              values,
              threadId,
              writtenMessageIds,
            });

            const { identifiers } = await getRepository(name).insert(values);

            trackWrittenMessages({ name, identifiers });
          },
          update: async ({ name, where, values }) => {
            const result = await getRepository(name).update(where, values);

            return result.generatedMaps.length;
          },
          upsert: async ({ name, values, conflictPaths }) => {
            const normalizedValues = { ...values };

            if (isString(normalizedValues.id)) {
              normalizedValues.id = normalizedValues.id.toLowerCase();
            }

            validateAgentHistoryConversationRecordsOrThrow({
              name,
              values: normalizedValues,
              threadId,
              writtenMessageIds,
            });

            const identity = [...conflictPaths]
              .sort()
              .map((field) => [field, normalizedValues[field]]);

            await transactionScope.executeRawQuery(
              'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
              [
                `agent-history-upsert:${workspaceId}:${name}:${JSON.stringify(identity)}`,
              ],
            );

            const { identifiers } = await getRepository(name).upsert(
              normalizedValues,
              conflictPaths,
            );

            trackWrittenMessages({ name, identifiers });
          },
          delete: async ({ name, where }) => {
            const { raw } = await getRepository(name).delete(where);

            return raw.length;
          },
          afterCommit: transactionScope.afterCommit,
        });
      },
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }
}
