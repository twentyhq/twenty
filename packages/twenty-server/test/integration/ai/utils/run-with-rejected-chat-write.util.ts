import { randomUUID } from 'node:crypto';

import { isDefined } from 'twenty-shared/utils';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeLiteral } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const CHAT_WRITE_REJECTION_PREFIX = 'reject_chat_write_';
const CHAT_WRITE_REJECTION_OPERATIONS = {
  message: {
    tableName: 'inboxMessage',
    triggerOperations: 'INSERT',
    condition: 'NEW."threadId" = TG_ARGV[0]::uuid',
  },
  restore: {
    tableName: 'inboxThread',
    triggerOperations: 'UPDATE',
    condition:
      'NEW.id = TG_ARGV[0]::uuid AND OLD."deletedAt" IS NOT NULL AND NEW."deletedAt" IS NULL',
  },
  participant: {
    tableName: 'inboxThreadParticipant',
    triggerOperations: 'INSERT',
    condition:
      'NEW."threadId" = TG_ARGV[0]::uuid AND (TG_NARGS < 2 OR NEW."workspaceMemberId"::text = TG_ARGV[1])',
  },
};

export const runWithRejectedChatWrite = async <TResult>({
  workspaceId,
  threadId,
  operation,
  principalId,
  work,
}: {
  workspaceId: string;
  threadId: string;
  operation: 'message' | 'restore' | 'participant';
  principalId?: string;
  work: () => Promise<TResult>;
}): Promise<TResult> => {
  const schema = getWorkspaceSchemaName(workspaceId);
  const triggerName = `${CHAT_WRITE_REJECTION_PREFIX}${randomUUID()}`;
  const { tableName, triggerOperations, condition } =
    CHAT_WRITE_REJECTION_OPERATIONS[operation];
  const triggerArguments = [threadId];

  if (isDefined(principalId)) {
    triggerArguments.push(principalId);
  }

  const triggerArgumentsSql = triggerArguments
    .map((argument) => escapeLiteral(argument))
    .join(', ');

  await global.testDataSource.query(
    `CREATE FUNCTION "${schema}"."${triggerName}"() RETURNS trigger LANGUAGE plpgsql AS $body$
     BEGIN
       IF ${condition} THEN RAISE EXCEPTION 'Rejected conversation test write'; END IF;
       RETURN NEW;
     END;
     $body$`,
  );

  try {
    await global.testDataSource.query(
      `CREATE TRIGGER "${triggerName}" BEFORE ${triggerOperations} ON "${schema}"."${tableName}"
       FOR EACH ROW EXECUTE FUNCTION "${schema}"."${triggerName}"(${triggerArgumentsSql})`,
    );

    return await work();
  } finally {
    await global.testDataSource.query(
      `DROP TRIGGER IF EXISTS "${triggerName}" ON "${schema}"."${tableName}"`,
    );
    await global.testDataSource.query(
      `DROP FUNCTION "${schema}"."${triggerName}"()`,
    );
  }
};
