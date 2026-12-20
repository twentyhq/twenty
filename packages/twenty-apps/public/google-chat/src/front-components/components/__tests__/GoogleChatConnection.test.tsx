// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GOOGLE_CHAT_SETUP_GUIDE_URL } from 'src/constants/google-chat-setup-guide-url';
import { GoogleChatConnection } from 'src/front-components/components/GoogleChatConnection';
import { GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-connection-status-route-path';
import { type GoogleChatConnectionStatus } from 'src/logic-functions/types/google-chat-connection-status.type';

const { restPostMock } = vi.hoisted(() => ({ restPostMock: vi.fn() }));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: vi.fn(),
  useTranslate: () => ({
    t: (message: string, values: Record<string, string> = {}) =>
      message.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? ''),
  }),
}));

vi.mock('twenty-client-sdk/rest', () => ({
  RestApiClient: class {
    post = restPostMock;
  },
}));

vi.mock('src/logic-functions/utils/current-user-has-roles-permission', () => ({
  currentUserHasRolesPermission: async () => true,
}));

const CONNECTED_STATUS: GoogleChatConnectionStatus = {
  isConfigured: true,
  endpointUrl: 'https://twenty.example.com/webhooks/server/registration/app',
  connectedDomains: [
    {
      domainId: 'acme-domain',
      connectedByEmail: 'admin@acme.com',
      connectedAt: '2026-12-20T10:00:00.000Z',
    },
  ],
};

const mockRoutes = (connectionStatus: GoogleChatConnectionStatus) =>
  restPostMock.mockImplementation(async (path: string) => {
    if (path === `/s${GOOGLE_CHAT_CONNECTION_STATUS_ROUTE_PATH}`) {
      return connectionStatus;
    }

    throw new Error(`Unexpected route ${path}`);
  });

describe('GoogleChatConnection', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(cleanup);

  it('links to the setup guide while the server is not configured', async () => {
    mockRoutes({ ...CONNECTED_STATUS, isConfigured: false });

    render(<GoogleChatConnection />);

    const setupGuideLink = await screen.findByRole('link', {
      name: 'Open the setup guide',
    });

    expect(setupGuideLink.getAttribute('href')).toBe(
      GOOGLE_CHAT_SETUP_GUIDE_URL,
    );
    expect(setupGuideLink.getAttribute('target')).toBe('_blank');
  });
});
