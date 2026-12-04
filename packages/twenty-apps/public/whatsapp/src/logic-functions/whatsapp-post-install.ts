import {
  definePostInstallLogicFunction,
  type InstallPayload,
} from 'twenty-sdk/define';
import { kv, listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_POST_INSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { WHATSAPP_CONTACTS_ONLY_DEFAULT_INTRODUCED_VERSION } from 'src/constants/whatsapp-contacts-only-default-introduced-version.constant';
import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';
import { WHATSAPP_SELECTED_DEFAULT_INTRODUCED_VERSION } from 'src/constants/whatsapp-selected-default-introduced-version.constant';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';
import { isVersionLowerThan } from 'src/logic-functions/utils/is-version-lower-than.util';
import { type WhatsappImportPolicy } from 'src/types/whatsapp-import-policy.type';
import { type WhatsappSettings } from 'src/types/whatsapp-settings.type';

const getPreviousDefaultImportPolicy = (
  previousVersion: string,
): WhatsappImportPolicy | undefined => {
  if (
    isVersionLowerThan({
      version: previousVersion,
      targetVersion: WHATSAPP_CONTACTS_ONLY_DEFAULT_INTRODUCED_VERSION,
    })
  ) {
    return 'ALL';
  }

  if (
    isVersionLowerThan({
      version: previousVersion,
      targetVersion: WHATSAPP_SELECTED_DEFAULT_INTRODUCED_VERSION,
    })
  ) {
    return 'CONTACTS_ONLY';
  }

  return undefined;
};

export const whatsappPostInstallHandler = async ({
  previousVersion,
}: InstallPayload): Promise<{
  keptOnPreviousDefaultConnectionCount: number;
}> => {
  const previousDefaultImportPolicy = isDefined(previousVersion)
    ? getPreviousDefaultImportPolicy(previousVersion)
    : undefined;

  if (!isDefined(previousDefaultImportPolicy)) {
    return { keptOnPreviousDefaultConnectionCount: 0 };
  }

  const connections = await listConnections({
    providerName: WHATSAPP_PROVIDER_NAME,
  });
  let keptOnPreviousDefaultConnectionCount = 0;

  for (const connection of connections) {
    const settingsKey = getWhatsappConnectionKvKey({
      kind: 'settings',
      connectedAccountId: connection.id,
    });
    const storedSettings = await kv.get<Partial<WhatsappSettings>>(settingsKey);

    if (isDefined(storedSettings?.importPolicy)) {
      continue;
    }

    // These members were on the previous default, which nothing stored
    await kv.set(settingsKey, {
      ...storedSettings,
      importPolicy: previousDefaultImportPolicy,
    });
    keptOnPreviousDefaultConnectionCount += 1;
  }

  return { keptOnPreviousDefaultConnectionCount };
};

export default definePostInstallLogicFunction({
  universalIdentifier: WHATSAPP_POST_INSTALL_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-post-install',
  description:
    'Keeps connections made before a default import policy change on the policy they had.',
  timeoutSeconds: 60,
  shouldRunOnVersionUpgrade: true,
  shouldRunSynchronously: false,
  handler: whatsappPostInstallHandler,
});
