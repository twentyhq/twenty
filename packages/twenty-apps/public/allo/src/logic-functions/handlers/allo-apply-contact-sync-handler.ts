import { isNonEmptyArray } from '@sniptt/guards';

import { listOneAlloConnectionPerTeamOrThrow } from 'src/logic-functions/utils/list-one-allo-connection-per-team-or-throw.util';
import { startAlloPeopleSyncOrThrow } from 'src/logic-functions/utils/start-allo-people-sync-or-throw.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

export const alloApplyContactSyncHandler = async ({
  isContactSyncEnabled,
}: {
  isContactSyncEnabled?: boolean;
}): Promise<{
  startedConnectionCount: number;
}> => {
  if (isContactSyncEnabled === false) {
    console.log('[allo] Contact sync turned off');

    return { startedConnectionCount: 0 };
  }

  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    console.log(
      '[allo] Contact sync turned on, then off before it started: nobody is sent to Allo',
    );

    return { startedConnectionCount: 0 };
  }

  const connections = await listOneAlloConnectionPerTeamOrThrow();

  if (!isNonEmptyArray(connections)) {
    console.warn(
      '[allo] Contact sync turned on, but no Allo account is connected: people are sent once one is',
    );

    return { startedConnectionCount: 0 };
  }

  for (const { id } of connections) {
    await startAlloPeopleSyncOrThrow(id);
  }

  console.log(
    '[allo] Contact sync turned on: sending everyone with a phone number to Allo',
  );

  return { startedConnectionCount: connections.length };
};
