import request from 'supertest';

import {
  CalendarChannelVisibility,
  ConnectedAccountProvider,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { generateTransientToken } from 'test/integration/utils/generate-transient-token.util';
import {
  deleteConnectedAccount,
  queryCalendarChannels,
  queryMessageChannels,
} from 'test/integration/utils/query-messaging.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

type ConnectMessagingAccountInput = {
  provider: ConnectedAccountProvider;
  handle: string;
  skipChannelConfiguration?: boolean;
};

type ConnectMessagingAccountResult = {
  channelId: string;
  calendarChannelId: string;
  connectedAccountId: string;
  handle: string;
  cleanup: () => Promise<void>;
};

const OAUTH_CALLBACK_PATH: Partial<Record<ConnectedAccountProvider, string>> = {
  [ConnectedAccountProvider.GOOGLE]: '/auth/google-apis/get-access-token',
  [ConnectedAccountProvider.MICROSOFT]: '/auth/microsoft-apis/get-access-token',
};

export const connectMessagingAccount = async ({
  provider,
  handle,
  skipChannelConfiguration = true,
}: ConnectMessagingAccountInput): Promise<ConnectMessagingAccountResult> => {
  const callbackPath = OAUTH_CALLBACK_PATH[provider];

  if (!callbackPath) {
    throw new Error(`Unsupported OAuth provider: ${provider}`);
  }

  const transientToken = await generateTransientToken();
  const state = JSON.stringify({
    transientToken,
    messageVisibility: MessageChannelVisibility.SHARE_EVERYTHING,
    calendarVisibility: CalendarChannelVisibility.SHARE_EVERYTHING,
    skipMessageChannelConfiguration: skipChannelConfiguration,
  });

  const callbackResponse = await request(`http://localhost:${APP_PORT}`)
    .get(callbackPath)
    .set(await buildSignedInBrowserHeaders({ transientToken }))
    .query({ code: 'mock-authorization-code', state });

  await waitForAllJobsToFinish();

  const connectedChannel = (await queryMessageChannels()).find(
    (channel) => channel.handle === handle,
  );

  if (!connectedChannel) {
    throw new Error(
      `OAuth connect for ${provider} created no message channel for ${handle} (callback redirected to ${callbackResponse.headers.location})`,
    );
  }

  const [calendarChannel] = await queryCalendarChannels(
    connectedChannel.connectedAccountId,
  );

  if (!calendarChannel) {
    throw new Error(
      `OAuth connect for ${provider} created no calendar channel for ${handle}`,
    );
  }

  return {
    channelId: connectedChannel.id,
    calendarChannelId: calendarChannel.id,
    connectedAccountId: connectedChannel.connectedAccountId,
    handle,
    cleanup: () => deleteConnectedAccount(connectedChannel.connectedAccountId),
  };
};
