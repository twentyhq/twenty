import {
  definePostInstallLogicFunction,
  type InstallPayload,
} from 'twenty-sdk/define';
import {
  kv,
  listConnections,
  listMessageChannels,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PERSON_FILES_INTRODUCED_VERSION } from 'src/constants/linkedin-person-files-introduced-version.constant';
import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';
import { LINKEDIN_SELECTED_DEFAULT_INTRODUCED_VERSION } from 'src/constants/linkedin-selected-default-introduced-version.constant';
import { LINKEDIN_POST_INSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { bindLinkedinMessagingProvider } from 'src/logic-functions/utils/bind-linkedin-messaging-provider.util';
import { enqueueLinkedinBackfillPersonFilesJob } from 'src/logic-functions/utils/enqueue-linkedin-backfill-person-files-job.util';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { isVersionLowerThan } from 'src/logic-functions/utils/is-version-lower-than.util';
import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

const keepConnectionsOnAllChats = async (
  previousVersion: string | undefined,
): Promise<number> => {
  if (
    !isDefined(previousVersion) ||
    !isVersionLowerThan({
      version: previousVersion,
      targetVersion: LINKEDIN_SELECTED_DEFAULT_INTRODUCED_VERSION,
    })
  ) {
    return 0;
  }

  const connections = await listConnections({
    providerName: LINKEDIN_PROVIDER_NAME,
  });
  let keptOnAllChatsConnectionCount = 0;

  for (const connection of connections) {
    const settingsKey = getLinkedinConnectionKvKey({
      kind: 'settings',
      connectedAccountId: connection.id,
    });
    const storedSettings = await kv.get<Partial<LinkedinSettings>>(settingsKey);

    if (isDefined(storedSettings?.importPolicy)) {
      continue;
    }

    // These members were on All chats through the previous default, which nothing stored
    await kv.set(settingsKey, { ...storedSettings, importPolicy: 'ALL' });
    keptOnAllChatsConnectionCount += 1;
  }

  return keptOnAllChatsConnectionCount;
};

const startPersonFilesBackfill = async (
  previousVersion: string | undefined,
): Promise<boolean> => {
  if (
    !isDefined(previousVersion) ||
    !isVersionLowerThan({
      version: previousVersion,
      targetVersion: LINKEDIN_PERSON_FILES_INTRODUCED_VERSION,
    })
  ) {
    return false;
  }

  await enqueueLinkedinBackfillPersonFilesJob({
    importedBefore: new Date().toISOString(),
    pageIndex: 0,
  });

  return true;
};

export const linkedinPostInstallHandler = async ({
  previousVersion,
}: InstallPayload): Promise<{
  boundChannelCount: number;
  keptOnAllChatsConnectionCount: number;
  hasStartedPersonFilesBackfill: boolean;
}> => {
  const channels = await listMessageChannels();
  let boundChannelCount = 0;

  for (const channel of channels) {
    if (await bindLinkedinMessagingProvider(channel)) {
      boundChannelCount += 1;
    }
  }

  const keptOnAllChatsConnectionCount =
    await keepConnectionsOnAllChats(previousVersion);

  const hasStartedPersonFilesBackfill =
    await startPersonFilesBackfill(previousVersion);

  return {
    boundChannelCount,
    keptOnAllChatsConnectionCount,
    hasStartedPersonFilesBackfill,
  };
};

export default definePostInstallLogicFunction({
  universalIdentifier: LINKEDIN_POST_INSTALL_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-post-install',
  description:
    'Lets members reply from Twenty in LinkedIn conversations connected before replies existed, keeps connections made before Selected chats became the default import policy on All chats, and starts adding files of messages imported before files reached People to their contacts.',
  timeoutSeconds: 60,
  shouldRunOnVersionUpgrade: true,
  shouldRunSynchronously: true,
  handler: linkedinPostInstallHandler,
});
