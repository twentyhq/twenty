import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { InboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-decision.enum';
import { resolveInboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-reply-decision.util';

const DEFAULT_REPLY_CONTEXT = {
  mode: AiChatAssistantMode.AUTOMATIC,
  audience: InboxAudience.CONVERSATION,
  isAssistantParticipant: true,
  isAssistantMentioned: false,
} satisfies Parameters<typeof resolveInboxReplyDecision>[0];

describe('resolveInboxReplyDecision', () => {
  it.each(Object.values(AiChatAssistantMode))(
    'replies in a direct assistant chat when workspace mode is %s',
    (mode) => {
      expect(
        resolveInboxReplyDecision({
          ...DEFAULT_REPLY_CONTEXT,
          mode,
          audience: InboxAudience.ASSISTANT_CHAT,
          isAssistantParticipant: false,
          isReplyRequested: false,
        }),
      ).toBe(InboxReplyDecision.ASSISTANT_CHAT_REPLY);
    },
  );

  it('skips a conversation reply when the member opts out despite a mention', () => {
    expect(
      resolveInboxReplyDecision({
        ...DEFAULT_REPLY_CONTEXT,
        isAssistantMentioned: true,
        isReplyRequested: false,
      }),
    ).toBe(InboxReplyDecision.SKIP);
  });

  it('skips a mention under Never', () => {
    expect(
      resolveInboxReplyDecision({
        ...DEFAULT_REPLY_CONTEXT,
        mode: AiChatAssistantMode.NEVER,
        isAssistantMentioned: true,
      }),
    ).toBe(InboxReplyDecision.SKIP);
  });

  it.each([AiChatAssistantMode.MENTION_ONLY, AiChatAssistantMode.AUTOMATIC])(
    'replies to a mention without evaluation under %s',
    (mode) => {
      expect(
        resolveInboxReplyDecision({
          ...DEFAULT_REPLY_CONTEXT,
          mode,
          isAssistantParticipant: false,
          isAssistantMentioned: true,
        }),
      ).toBe(InboxReplyDecision.REPLY);
    },
  );

  it('skips an unmentioned message under mention-only', () => {
    expect(
      resolveInboxReplyDecision({
        ...DEFAULT_REPLY_CONTEXT,
        mode: AiChatAssistantMode.MENTION_ONLY,
      }),
    ).toBe(InboxReplyDecision.SKIP);
  });

  it('skips an unmentioned automatic message while Marcel is absent', () => {
    expect(
      resolveInboxReplyDecision({
        ...DEFAULT_REPLY_CONTEXT,
        isAssistantParticipant: false,
      }),
    ).toBe(InboxReplyDecision.SKIP);
  });

  it.each([
    {
      audience: InboxAudience.CONVERSATION,
      isAssistantParticipant: true,
    },
    {
      audience: InboxAudience.DIRECT_MESSAGE,
      isAssistantParticipant: false,
    },
  ] as const)(
    'evaluates an unmentioned automatic message with %o',
    (participation) => {
      expect(
        resolveInboxReplyDecision({
          ...DEFAULT_REPLY_CONTEXT,
          ...participation,
        }),
      ).toBe(InboxReplyDecision.EVALUATE);
    },
  );
});
