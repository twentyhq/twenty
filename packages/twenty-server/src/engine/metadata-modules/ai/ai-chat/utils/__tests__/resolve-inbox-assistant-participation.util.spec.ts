import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { resolveInboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-assistant-participation.util';

const DEFAULT_PARTICIPATION = {
  mode: AiChatAssistantMode.MENTION_ONLY,
  audience: InboxAudience.CONVERSATION,
  isAssistantParticipant: false,
  isAssistantMentioned: false,
} satisfies Parameters<typeof resolveInboxAssistantParticipation>[0];

describe('resolveInboxAssistantParticipation', () => {
  it.each(Object.values(AiChatAssistantMode))(
    'includes Marcel in its own direct chat when workspace mode is %s',
    (mode) => {
      expect(
        resolveInboxAssistantParticipation({
          ...DEFAULT_PARTICIPATION,
          mode,
          audience: InboxAudience.ASSISTANT_CHAT,
          isInitialAssistantParticipant: false,
        }),
      ).toBe(true);
    },
  );

  it('removes existing participation and rejects mention joins under Never', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        mode: AiChatAssistantMode.NEVER,
        isAssistantParticipant: true,
        isAssistantMentioned: true,
        isInitialAssistantParticipant: true,
      }),
    ).toBe(false);
  });

  it('includes Marcel in automatic DMs despite individual opt-outs', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        mode: AiChatAssistantMode.AUTOMATIC,
        audience: InboxAudience.DIRECT_MESSAGE,
        isInitialAssistantParticipant: false,
      }),
    ).toBe(true);
  });

  it('does not use an individual initial choice to join a mention-only DM', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        audience: InboxAudience.DIRECT_MESSAGE,
        isInitialMessage: true,
        isInitialAssistantParticipant: true,
      }),
    ).toBe(false);
  });

  it('starts a mention-only DM without Marcel despite the stored field default', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        audience: InboxAudience.DIRECT_MESSAGE,
        isAssistantParticipant: true,
        isInitialMessage: true,
        isInitialAssistantParticipant: true,
      }),
    ).toBe(false);
  });

  it('keeps Marcel participating in a mention-only DM after the first mention', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        audience: InboxAudience.DIRECT_MESSAGE,
        isAssistantParticipant: true,
      }),
    ).toBe(true);
  });

  it('preserves ordinary chat recipient exclusion when workspace mode allows Marcel', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        mode: AiChatAssistantMode.AUTOMATIC,
        isAssistantParticipant: true,
        isInitialMessage: true,
        isInitialAssistantParticipant: false,
      }),
    ).toBe(false);
  });

  it('joins Marcel on an allowed explicit mention despite ordinary chat recipient exclusion', () => {
    expect(
      resolveInboxAssistantParticipation({
        ...DEFAULT_PARTICIPATION,
        isAssistantMentioned: true,
        isInitialAssistantParticipant: false,
      }),
    ).toBe(true);
  });
});
