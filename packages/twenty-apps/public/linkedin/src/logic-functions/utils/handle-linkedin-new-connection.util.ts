import { isNonEmptyString } from '@sniptt/guards';
import { emitEvent, listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_NEW_CONNECTION_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinWebhookEventResult } from 'src/logic-functions/types/linkedin-webhook-event-result.type';
import { buildLinkedinEventId } from 'src/logic-functions/utils/build-linkedin-event-id.util';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { createLinkedinCounterpartResolver } from 'src/logic-functions/utils/create-linkedin-counterpart-resolver.util';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { matchLinkedinParticipantPersonId } from 'src/logic-functions/utils/match-linkedin-participant-person-id.util';
import { splitLinkedinUserName } from 'src/logic-functions/utils/split-linkedin-user-name.util';
import { type UnipileUserRelation } from 'src/unipile/types/unipile-user-relation.type';

export const handleLinkedinNewConnection = async ({
  connectedAccountId,
  unipileAccountId,
  relation,
  receivedAt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  relation: UnipileUserRelation;
  receivedAt: string;
  deadlineAtMs: number;
}): Promise<LinkedinWebhookEventResult> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getLinkedinSettings(connectedAccountId);
  const user = await createLinkedinCounterpartResolver(unipileAccountId, {
    dailyLookupLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
    deadlineAtMs,
  })({ user: relation.user });
  const personId = await matchLinkedinParticipantPersonId({
    user,
    isNameMatchingEnabled: settings.isNameMatchingEnabled,
  });
  const profileUrl = buildLinkedinProfileHandle(user);
  const handle = getLinkedinProfileIdentifier(profileUrl);
  const accountProfileHandle = getLinkedinProfileIdentifier(channel.handle);
  const { firstName, lastName } = splitLinkedinUserName(user);

  await emitEvent({
    eventUniversalIdentifier:
      LINKEDIN_NEW_CONNECTION_EVENT_UNIVERSAL_IDENTIFIER,
    // Unipile can report a relation again: a stable id runs each workflow once
    id: buildLinkedinEventId({
      eventName: 'new-connection',
      stableParts: [connectedAccountId, relation.user.id],
    }),
    properties: {
      connectedAccountId,
      accountProfileUrl: channel.handle,
      ...(isDefined(accountProfileHandle) ? { accountProfileHandle } : {}),
      ...(isDefined(personId) ? { personId } : {}),
      profileUrl,
      ...(isDefined(handle) ? { handle } : {}),
      name: user.display_name,
      ...(isNonEmptyString(firstName) ? { firstName } : {}),
      ...(isNonEmptyString(lastName) ? { lastName } : {}),
      connectedAt: relation.created_at ?? receivedAt,
    },
  });

  return { handled: true };
};
