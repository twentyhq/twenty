import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { InboxReplyExecutionDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-execution-decision.enum';
import { resolveInboxReplyExecutionDecision } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-reply-execution-decision.util';

const DEFAULT_REPLY_CONTEXT = {
  isAssistantMentioned: false,
  isDirectAssistantChat: false,
};

const DEFAULT_EXECUTION = {
  mode: AiChatAssistantMode.AUTOMATIC,
  audience: InboxAudience.CONVERSATION,
  isAssistantParticipant: true,
  context: DEFAULT_REPLY_CONTEXT,
} satisfies Parameters<typeof resolveInboxReplyExecutionDecision>[0];

describe('resolveInboxReplyExecutionDecision', () => {
  it.each([
    {
      mode: AiChatAssistantMode.NEVER,
      expected: InboxReplyExecutionDecision.SKIP,
    },
    {
      mode: AiChatAssistantMode.MENTION_ONLY,
      expected: InboxReplyExecutionDecision.EXECUTE,
    },
    {
      mode: AiChatAssistantMode.AUTOMATIC,
      expected: InboxReplyExecutionDecision.EXECUTE,
    },
  ])(
    'preserves legacy context-free execution under $mode',
    ({ mode, expected }) => {
      expect(
        resolveInboxReplyExecutionDecision({
          ...DEFAULT_EXECUTION,
          mode,
          context: undefined,
        }),
      ).toBe(expected);
    },
  );

  it('preserves the legacy assistant-chat exemption under Never', () => {
    expect(
      resolveInboxReplyExecutionDecision({
        ...DEFAULT_EXECUTION,
        mode: AiChatAssistantMode.NEVER,
        audience: InboxAudience.ASSISTANT_CHAT,
        context: undefined,
      }),
    ).toBe(InboxReplyExecutionDecision.EXECUTE);
  });

  it('does not grant an earlier group message a new assistant-chat exemption', () => {
    expect(
      resolveInboxReplyExecutionDecision({
        ...DEFAULT_EXECUTION,
        mode: AiChatAssistantMode.NEVER,
        audience: InboxAudience.ASSISTANT_CHAT,
      }),
    ).toBe(InboxReplyExecutionDecision.SKIP);
  });

  it('keeps the exemption while an assistant-only chat remains assistant-only', () => {
    expect(
      resolveInboxReplyExecutionDecision({
        ...DEFAULT_EXECUTION,
        mode: AiChatAssistantMode.NEVER,
        audience: InboxAudience.ASSISTANT_CHAT,
        context: { ...DEFAULT_REPLY_CONTEXT, isDirectAssistantChat: true },
      }),
    ).toBe(InboxReplyExecutionDecision.EXECUTE);
  });

  it('reevaluates an assistant-only message after its audience expands', () => {
    expect(
      resolveInboxReplyExecutionDecision({
        ...DEFAULT_EXECUTION,
        context: { ...DEFAULT_REPLY_CONTEXT, isDirectAssistantChat: true },
      }),
    ).toBe(InboxReplyExecutionDecision.REEVALUATE);
  });

  it('retains an earlier group reply decision without repeating evaluation', () => {
    expect(resolveInboxReplyExecutionDecision(DEFAULT_EXECUTION)).toBe(
      InboxReplyExecutionDecision.EXECUTE,
    );
  });

  it('skips a reply after Marcel leaves a group conversation', () => {
    expect(
      resolveInboxReplyExecutionDecision({
        ...DEFAULT_EXECUTION,
        isAssistantParticipant: false,
      }),
    ).toBe(InboxReplyExecutionDecision.SKIP);
  });
});
