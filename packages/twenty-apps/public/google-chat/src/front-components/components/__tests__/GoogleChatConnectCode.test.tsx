// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GoogleChatConnection } from 'src/front-components/components/GoogleChatConnection';
import { GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS } from 'src/logic-functions/constants/google-chat-connect-code-lifetime-ms';
import { GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connect-code-route-path';
import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { type GoogleChatConnectCodeResult } from 'src/logic-functions/types/google-chat-connect-code-result.type';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';

const { restPostMock, enqueueSnackbarMock, translate } = vi.hoisted(() => ({
  restPostMock: vi.fn(),
  enqueueSnackbarMock: vi.fn(),
  translate: (message: string, values: Record<string, string> = {}) =>
    message.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? ''),
}));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: enqueueSnackbarMock,
  useTranslate: () => ({ t: translate }),
}));

vi.mock('twenty-client-sdk/rest', () => ({
  RestApiClient: class {
    post = restPostMock;
  },
}));

vi.mock('src/logic-functions/utils/current-user-has-roles-permission', () => ({
  currentUserHasRolesPermission: async () => true,
}));

vi.mock(
  'src/front-components/constants/google-chat-connection-status-poll-interval-ms',
  () => ({ GOOGLE_CHAT_CONNECTION_STATUS_POLL_INTERVAL_MS: 10 }),
);

const NOT_CONNECTED_STATUS: GoogleChatConnectionStatus = {
  isConfigured: true,
  endpointUrl: 'https://twenty.example.com/webhooks/server/registration/app',
  connectedDomains: [],
};

const buildConnectedStatus = (
  connectedAt: string,
): GoogleChatConnectionStatus => ({
  ...NOT_CONNECTED_STATUS,
  connectedDomains: [
    {
      domainId: 'acme-domain',
      connectedByEmail: 'admin@acme.com',
      connectedAt,
    },
  ],
});

const mockRoutes = ({
  connectionStatuses,
  connectCodeResult,
}: {
  connectionStatuses: GoogleChatConnectionStatus[];
  connectCodeResult: GoogleChatConnectCodeResult;
}) => {
  let statusCallCount = 0;

  restPostMock.mockImplementation(async (path: string) => {
    if (path === `/s${GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH}`) {
      const status =
        connectionStatuses[
          Math.min(statusCallCount, connectionStatuses.length - 1)
        ];

      statusCallCount += 1;

      return status;
    }

    if (path === `/s${GOOGLE_CHAT_CONNECT_CODE_ROUTE_PATH}`) {
      return connectCodeResult;
    }

    throw new Error(`Unexpected route ${path}`);
  });
};

describe('GoogleChatConnection connect code', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(cleanup);

  it('shows the organization and drops the code once the code is used in Google Chat', async () => {
    const user = userEvent.setup();
    // One clock read, or a tick between the two dates makes the connection look older than the code
    const nowMs = Date.now();

    mockRoutes({
      connectionStatuses: [
        NOT_CONNECTED_STATUS,
        NOT_CONNECTED_STATUS,
        buildConnectedStatus(new Date(nowMs).toISOString()),
      ],
      connectCodeResult: {
        success: true,
        code: 'ABCD1234',
        expiresAtMs: nowMs + GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS,
      },
    });

    render(<GoogleChatConnection />);

    await user.click(
      await screen.findByRole('button', { name: 'Create a connect code' }),
    );

    expect(
      screen.getByText('Send this message to the Twenty app in Google Chat'),
    ).toBeTruthy();
    expect(
      await screen.findByText('acme.com, connected by admin@acme.com'),
    ).toBeTruthy();
    expect(
      screen.queryByText('Send this message to the Twenty app in Google Chat'),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Create a connect code' }),
    ).toBeTruthy();
    expect(enqueueSnackbarMock).toHaveBeenCalledWith({
      message: 'Organization connected by admin@acme.com',
      variant: 'success',
    });
  });

  it('keeps the code when the organization was connected before the code was created', async () => {
    const user = userEvent.setup();

    mockRoutes({
      connectionStatuses: [
        NOT_CONNECTED_STATUS,
        buildConnectedStatus(new Date(Date.now() - 60_000).toISOString()),
      ],
      connectCodeResult: {
        success: true,
        code: 'ABCD1234',
        expiresAtMs: Date.now() + GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS,
      },
    });

    render(<GoogleChatConnection />);

    await user.click(
      await screen.findByRole('button', { name: 'Create a connect code' }),
    );

    expect(
      await screen.findByText('acme.com, connected by admin@acme.com'),
    ).toBeTruthy();
    expect(
      screen.getByText('Send this message to the Twenty app in Google Chat'),
    ).toBeTruthy();
    expect(enqueueSnackbarMock).not.toHaveBeenCalled();
  });

  it('drops the code once it expires', async () => {
    const user = userEvent.setup();

    mockRoutes({
      connectionStatuses: [NOT_CONNECTED_STATUS],
      connectCodeResult: {
        success: true,
        code: 'ABCD1234',
        expiresAtMs: Date.now() + 50,
      },
    });

    render(<GoogleChatConnection />);

    await user.click(
      await screen.findByRole('button', { name: 'Create a connect code' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByText(
          'Send this message to the Twenty app in Google Chat',
        ),
      ).toBeNull(),
    );
    expect(
      screen.getByText('No Google Workspace organization is connected yet.'),
    ).toBeTruthy();
    expect(enqueueSnackbarMock).not.toHaveBeenCalled();
  });
});
