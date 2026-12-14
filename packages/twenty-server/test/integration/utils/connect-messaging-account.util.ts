import request from 'supertest';

import {
  CalendarChannelVisibility,
  ConnectedAccountProvider,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { readFlowCookie } from 'test/integration/metadata/suites/connection-provider/utils/read-flow-cookie.util';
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

const OAUTH_START_PATH: Partial<Record<ConnectedAccountProvider, string>> = {
  [ConnectedAccountProvider.GOOGLE]: '/auth/google-apis',
  [ConnectedAccountProvider.MICROSOFT]: '/auth/microsoft-apis',
};

export const connectMessagingAccount = async ({
  provider,
  handle,
  skipChannelConfiguration = true,
}: ConnectMessagingAccountInput): Promise<ConnectMessagingAccountResult> => {
  const startPath = OAUTH_START_PATH[provider];

  if (!startPath) {
    throw new Error(`Unsupported OAuth provider: ${provider}`);
  }

  const client = request(`http://localhost:${APP_PORT}`);
  const transientToken = await generateTransientToken();

  const startResponse = await client
    .get(startPath)
    .set(await buildSignedInBrowserHeaders({ transientToken }))
    .query({
      transientToken,
      messageVisibility: MessageChannelVisibility.SHARE_EVERYTHING,
      calendarVisibility: CalendarChannelVisibility.SHARE_EVERYTHING,
      ...(skipChannelConfiguration
        ? { skipMessageChannelConfiguration: true }
        : {}),
    });

  const state = new URL(startResponse.headers.location).searchParams.get(
    'state',
  );

  if (!state) {
    throw new Error(
      `OAuth start for ${provider} did not reach the provider (redirected to ${startResponse.headers.location})`,
    );
  }

  const callbackResponse = await client
    .get(`${startPath}/get-access-token`)
    .set('Cookie', readFlowCookie(startResponse) ?? '')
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
