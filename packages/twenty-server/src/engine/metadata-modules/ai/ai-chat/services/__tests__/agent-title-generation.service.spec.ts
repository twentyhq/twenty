import { Logger } from '@nestjs/common';

import { MockLanguageModelV4 } from 'ai/test';

import { AgentTitleGenerationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-title-generation.service';

const MESSAGE_CONTENT = 'How do I import my contacts from a CSV file?';

const buildModelAnswering = (answer: unknown) =>
  new MockLanguageModelV4({
    doGenerate: {
      content: [{ type: 'text', text: JSON.stringify(answer) }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: {
        inputTokens: {
          total: 10,
          noCache: 10,
          cacheRead: undefined,
          cacheWrite: undefined,
        },
        outputTokens: { total: 5, text: 5, reasoning: undefined },
      },
      warnings: [],
    },
  });

const generateThreadTitleAndAvatar = (model: MockLanguageModelV4) => {
  const service = new AgentTitleGenerationService(
    {
      findDefaultModelForTier: () => ({ model, modelId: 'test-model' }),
    } as never,
    {
      assertAiExecutionAllowed: jest.fn(),
      calculateAndBillUsage: jest.fn(),
    } as never,
    {
      getAiDataPolicyOrThrow: jest.fn(),
      isContentRecordingAllowedOrThrow: jest.fn().mockResolvedValue(false),
    } as never,
  );

  return service.generateThreadTitleAndAvatar(
    MESSAGE_CONTENT,
    'workspace-id',
    'user-workspace-id',
  );
};

describe('AgentTitleGenerationService generateThreadTitleAndAvatar', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  it('returns the generated title with the picked avatar', async () => {
    const model = buildModelAnswering({
      title: '"Importing contacts from CSV"',
      avatarGlyph: 'IconFileImport',
      avatarColor: 'green',
    });

    await expect(generateThreadTitleAndAvatar(model)).resolves.toEqual({
      title: 'Importing contacts from CSV',
      avatar: {
        iconName: 'IconFileImport',
        emoji: null,
        files: null,
        iconColor: 'green',
        backgroundColor: 'green',
      },
    });
    expect(model.doGenerateCalls).toHaveLength(1);
  });

  it.each([
    [
      'an unknown icon',
      { avatarGlyph: 'IconDoesNotExist', avatarColor: 'green' },
    ],
    ['an unknown colour', { avatarGlyph: '📥', avatarColor: 'magenta' }],
  ])(
    'keeps the generated title and drops the avatar picked with %s',
    async (_label, generatedAvatar) => {
      const model = buildModelAnswering({
        title: 'Importing contacts from CSV',
        ...generatedAvatar,
      });

      await expect(generateThreadTitleAndAvatar(model)).resolves.toEqual({
        title: 'Importing contacts from CSV',
        avatar: null,
      });
    },
  );

  it('falls back to the start of the message, with no avatar, when the model call fails', async () => {
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        throw new Error('provider unavailable');
      },
    });

    await expect(generateThreadTitleAndAvatar(model)).resolves.toEqual({
      title: MESSAGE_CONTENT,
      avatar: null,
    });
  });
});
