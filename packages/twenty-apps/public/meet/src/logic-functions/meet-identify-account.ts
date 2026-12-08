import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MEET_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_USER_INFO_URL } from 'src/logic-functions/constants/google-user-info.constant';
import { MeetException } from 'src/logic-functions/types/meet-exception.type';
import { type GoogleUserInfo } from 'src/logic-functions/types/google-user-info.type';
import { fetchMeetJson } from 'src/logic-functions/utils/fetch-meet-json.util';
import { findMeetEventSubscription } from 'src/logic-functions/utils/find-meet-event-subscription.util';
import { hasMeetConnectionForGoogleAccount } from 'src/logic-functions/utils/has-meet-connection-for-google-account.util';
import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

export const meetIdentifyAccountHandler = async (
  { accessToken }: IdentifyAccountPayload,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<IdentifyAccountResult> => {
  const userInfo = await fetchMeetJson<GoogleUserInfo>({
    accessToken,
    url: GOOGLE_USER_INFO_URL,
  });

  if (!isNonEmptyString(userInfo.sub)) {
    throw new MeetException({
      message: 'Google did not return the id of the connected account',
      code: 'ACCOUNT_NOT_IDENTIFIED',
    });
  }

  const existingSubscription = await findMeetEventSubscription({
    accessToken,
    googleUserId: userInfo.sub,
  });

  // Reconnects pass, so accounts connected in two workspaces before this
  // check keep their daily import
  if (
    isDefined(existingSubscription) &&
    (await isMeetEventSubscriptionClaimedByAnotherWorkspace({
      subscriptionName: existingSubscription.name,
      workspaceId: context.workspaceId,
    })) &&
    !(await hasMeetConnectionForGoogleAccount(userInfo.sub))
  ) {
    throw new MeetException({
      message:
        'This Google account is already connected to Meet in another workspace. Disconnect it there to connect it here.',
      code: 'ACCOUNT_CONNECTED_IN_ANOTHER_WORKSPACE',
    });
  }

  return {
    externalAccountId: userInfo.sub,
    ...(isNonEmptyString(userInfo.email) ? { handle: userInfo.email } : {}),
    ...(isNonEmptyString(userInfo.name) ? { name: userInfo.name } : {}),
  };
};

export default defineLogicFunction({
  universalIdentifier: MEET_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER,
  name: 'meet-identify-account',
  description:
    'Returns the Google account id behind a connection, so a reconnect cannot switch it to another Google account, and the name the connection is shown under. Refuses an account whose Meet events another workspace receives.',
  timeoutSeconds: 10,
  handler: meetIdentifyAccountHandler,
});
