import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as LogicFunctionRuntime from 'twenty-sdk/logic-function';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  getUserProfile: vi.fn(),
  getUserChat: vi.fn(),
  sendMessage: vi.fn(),
  createRelationRequest: vi.fn(),
  wait: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<typeof LogicFunctionRuntime>()),
  listConnections: mocks.listConnections,
}));

vi.mock('@unipile/sdk', () => ({
  UnipileMessaging: class {
    getUserChat = mocks.getUserChat;
    sendMessage = mocks.sendMessage;
  },
  UnipileUsers: class {
    getUserProfile = mocks.getUserProfile;
    createRelationRequest = mocks.createRelationRequest;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({ consumeLinkedinProfileLookupOrThrow: vi.fn() }),
);

vi.mock('src/utils/wait.util', () => ({ wait: mocks.wait }));

const { linkedinSendMessageActionHandler } =
  await import('src/logic-functions/linkedin-send-message-action');
const { linkedinSendConnectionRequestActionHandler } =
  await import('src/logic-functions/linkedin-send-connection-request-action');

const INPUT = {
  connectedAccountId: 'connection-ada',
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
  messageText: 'Hello Grace',
};
const CONTEXT = { userWorkspaceId: 'ada-member' };

describe('LinkedIn workflow action deadlines', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.listConnections.mockResolvedValue([
      {
        id: INPUT.connectedAccountId,
        externalAccountId: 'acc_ada',
        scope: 'USER',
        userWorkspaceId: CONTEXT.userWorkspaceId,
      },
    ]);
    mocks.getUserProfile.mockResolvedValue({ data: { id: 'ACoGRACE' } });
  });

  it.each([
    ['message', linkedinSendMessageActionHandler],
    ['connection request', linkedinSendConnectionRequestActionHandler],
  ] as const)(
    'returns a rate-limit error before the %s action times out',
    async (_name, runAction) => {
      mocks.getUserProfile.mockRejectedValue({
        status: 429,
        title: 'Too many requests',
      });

      expect(await runAction(INPUT, CONTEXT)).toEqual({
        success: false,
        error: 'Unipile get user profile failed (429): Too many requests',
      });
      expect(mocks.getUserProfile).toHaveBeenCalledOnce();
      expect(mocks.wait).not.toHaveBeenCalled();
      expect(mocks.sendMessage).not.toHaveBeenCalled();
      expect(mocks.createRelationRequest).not.toHaveBeenCalled();
    },
  );

  it('does not wait beyond the action deadline to retry the conversation lookup', async () => {
    mocks.getUserChat.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    expect(await linkedinSendMessageActionHandler(INPUT, CONTEXT)).toEqual({
      success: false,
      error: 'Unipile get user chat failed (429): Too many requests',
    });
    expect(mocks.getUserChat).toHaveBeenCalledOnce();
    expect(mocks.wait).not.toHaveBeenCalled();
    expect(mocks.sendMessage).not.toHaveBeenCalled();
  });
});
