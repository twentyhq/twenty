import { listOneAlloConnectionPerTeamOrThrow } from 'src/logic-functions/utils/list-one-allo-connection-per-team-or-throw.util';
import { startAlloPeopleSyncOrThrow } from 'src/logic-functions/utils/start-allo-people-sync-or-throw.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

export const alloStartPeopleSyncHandler = async (): Promise<{
  startedConnectionCount: number;
}> => {
  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    return { startedConnectionCount: 0 };
  }

  const connections = await listOneAlloConnectionPerTeamOrThrow();

  for (const { id } of connections) {
    await startAlloPeopleSyncOrThrow(id);
  }

  return { startedConnectionCount: connections.length };
};
