import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_ENABLED_APPLICATION_VARIABLE_KEY } from 'src/features/chat/constants/chat-enabled-application-variable-key';
import { TEAMS_ASSISTANT_CHAT_OFF_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-chat-off-text';
import { TEAMS_ASSISTANT_HELP_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-help-text';
import { TEAMS_ASSISTANT_NOTICE_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-notice-ttl-ms';
import { TEAMS_ASSISTANT_SUGGESTED_PROMPTS } from 'src/features/chat/logic-functions/constants/teams-assistant-suggested-prompts';
import { TEAMS_ASSISTANT_WELCOME_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-welcome-ttl-ms';
import { type TeamsActivitiesDispatchPayload } from 'src/features/chat/logic-functions/types/teams-activities-dispatch-payload.type';
import { enqueueTeamsAssistantRequest } from 'src/features/chat/logic-functions/utils/enqueue-teams-assistant-request';

const {
  captureReferenceMock,
  enqueueTeamsAssistantRequestRecordMock,
  replyWithHelpMock,
  sendNoticeMock,
} = vi.hoisted(() => ({
  captureReferenceMock: vi.fn(),
  sendNoticeMock: vi.fn(),
  enqueueTeamsAssistantRequestRecordMock: vi.fn(),
  replyWithHelpMock: vi.fn(),
}));

vi.mock(
  'src/features/chat/logic-functions/utils/enqueue-teams-assistant-request-record',
  () => ({
    enqueueTeamsAssistantRequestRecord: enqueueTeamsAssistantRequestRecordMock,
  }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/reply-with-teams-assistant-help',
  () => ({ replyWithTeamsAssistantHelp: replyWithHelpMock }),
);

vi.mock(
  'src/features/chat/logic-functions/utils/send-teams-assistant-notice',
  () => ({ sendTeamsAssistantNotice: sendNoticeMock }),
);

vi.mock('twenty-client-sdk/core', () => ({ CoreApiClient: vi.fn() }));

vi.mock(
  'src/features/chat/logic-functions/utils/capture-teams-personal-conversation-reference',
  () => ({ captureTeamsPersonalConversationReference: captureReferenceMock }),
);

const PAYLOAD: TeamsActivitiesDispatchPayload = {
  activity: {
    type: 'message',
    id: '1700000000000',
    text: 'how many open deals does Acme have?',
    from: { id: '29:user-id' },
    recipient: { id: '28:bot-app-id' },
    conversation: {
      id: 'a:personal-conversation',
      conversationType: 'personal',
    },
  },
  serviceUrl: 'https://smba.trafficmanager.net/amer/',
  tenantId: 'tenant-id',
};

describe('enqueueTeamsAssistantRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env[CHAT_ENABLED_APPLICATION_VARIABLE_KEY] = 'true';
    enqueueTeamsAssistantRequestRecordMock.mockResolvedValue({
      ok: true,
      request: { id: 'request-1' },
    });
    replyWithHelpMock.mockResolvedValue({ ok: true });
    sendNoticeMock.mockResolvedValue(true);
    captureReferenceMock.mockResolvedValue(undefined);
  });

  it('should answer a help request with the help text instead of running the assistant', async () => {
    const result = await enqueueTeamsAssistantRequest({
      ...PAYLOAD,
      activity: { ...PAYLOAD.activity, text: 'help' },
    });

    expect(result).toEqual({ ok: true });
    expect(replyWithHelpMock).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        teamsActivityId: '1700000000000',
        teamsConversationId: 'a:personal-conversation',
      }),
    );
    expect(enqueueTeamsAssistantRequestRecordMock).not.toHaveBeenCalled();
  });

  const buildInstallPayload = () => ({
    ...PAYLOAD,
    activity: {
      ...PAYLOAD.activity,
      from: { id: '29:user-id', aadObjectId: 'aad-user' },
      type: 'installationUpdate',
      action: 'add',
      text: undefined,
    },
  });

  it('should capture the personal reference for every activity before the gates', async () => {
    await enqueueTeamsAssistantRequest(buildInstallPayload());

    expect(captureReferenceMock).toHaveBeenCalledExactlyOnceWith({
      client: expect.anything(),
      teamsTenantId: 'tenant-id',
      teamsUserAadObjectId: 'aad-user',
      conversationType: 'personal',
      serviceUrl: PAYLOAD.serviceUrl,
      conversationId: 'a:personal-conversation',
    });
  });

  it('should still welcome when capturing the personal reference fails', async () => {
    captureReferenceMock.mockRejectedValue(new Error('capture failed'));

    expect(await enqueueTeamsAssistantRequest(buildInstallPayload())).toEqual({
      ok: true,
    });
    expect(sendNoticeMock).toHaveBeenCalledOnce();
  });

  it('should welcome the conversation when the bot is installed', async () => {
    const installPayload = buildInstallPayload();

    expect(await enqueueTeamsAssistantRequest(installPayload)).toEqual({
      ok: true,
    });
    expect(sendNoticeMock).toHaveBeenCalledExactlyOnceWith({
      payload: installPayload,
      kind: 'welcome',
      text: TEAMS_ASSISTANT_HELP_TEXT,
      ttlMs: TEAMS_ASSISTANT_WELCOME_TTL_MS,
      suggestedActions: {
        actions: TEAMS_ASSISTANT_SUGGESTED_PROMPTS.map((prompt) => ({
          type: 'imBack',
          title: prompt,
          value: prompt,
        })),
      },
    });
    expect(enqueueTeamsAssistantRequestRecordMock).not.toHaveBeenCalled();
  });

  it('should answer a bare mention with a hint instead of recording it', async () => {
    replyWithHelpMock.mockResolvedValue({ ok: true });

    const result = await enqueueTeamsAssistantRequest({
      ...PAYLOAD,
      activity: {
        ...PAYLOAD.activity,
        text: '<at>Twenty</at>',
        entities: [
          {
            type: 'mention',
            text: '<at>Twenty</at>',
            mentioned: { id: '28:bot-app-id' },
          },
        ],
        conversation: {
          id: '19:channel@thread.tacv2;messageid=1699999999999',
          conversationType: 'channel',
        },
      },
    });

    expect(result).toEqual({ ok: true });
    expect(replyWithHelpMock).toHaveBeenCalledExactlyOnceWith({
      teamsActivityId: '1700000000000',
      teamsConversationId: '19:channel@thread.tacv2;messageid=1699999999999',
      teamsConversationType: 'channel',
      teamsServiceUrl: PAYLOAD.serviceUrl,
    });
    expect(enqueueTeamsAssistantRequestRecordMock).not.toHaveBeenCalled();
  });

  it('should record a message when chat is enabled', async () => {
    const result = await enqueueTeamsAssistantRequest(PAYLOAD);

    expect(enqueueTeamsAssistantRequestRecordMock).toHaveBeenCalledWith(
      expect.objectContaining({
        teamsActivityId: '1700000000000',
        teamsTenantId: 'tenant-id',
        requestText: 'how many open deals does Acme have?',
      }),
    );
    expect(result).toEqual({ ok: true, request: { id: 'request-1' } });
  });

  it('should tell the sender chat is off when the workspace turned it off', async () => {
    process.env[CHAT_ENABLED_APPLICATION_VARIABLE_KEY] = 'false';

    expect(await enqueueTeamsAssistantRequest(PAYLOAD)).toEqual({
      ok: true,
      skipped: 'Chat is disabled',
    });
    expect(sendNoticeMock).toHaveBeenCalledExactlyOnceWith({
      payload: PAYLOAD,
      kind: 'chat-off',
      text: TEAMS_ASSISTANT_CHAT_OFF_TEXT,
      ttlMs: TEAMS_ASSISTANT_NOTICE_TTL_MS,
    });
    expect(enqueueTeamsAssistantRequestRecordMock).not.toHaveBeenCalled();
  });
});
