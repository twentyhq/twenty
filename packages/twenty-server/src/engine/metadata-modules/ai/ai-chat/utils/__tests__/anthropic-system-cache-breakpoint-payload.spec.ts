import { createAnthropic } from '@ai-sdk/anthropic';
import { generateText, type SystemModelMessage } from 'ai';

import {
  getCacheProviderOptions,
  getCallLevelProviderOptions,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/provider-options.util';
import { AI_SDK_ANTHROPIC } from 'src/engine/metadata-modules/ai/ai-models/constants/ai-sdk-package.constant';
import { ModelFamily } from 'src/engine/metadata-modules/ai/ai-models/types/model-family.enum';

type AnthropicBody = {
  cache_control?: unknown;
  system?: { type: string; text: string; cache_control?: unknown }[];
};

describe('the shared system prompt against the Anthropic Messages payload', () => {
  beforeAll(() => jest.useRealTimers());

  it('caches the shared prompt on its own and leaves the conversation prompt after it', async () => {
    const payloads: AnthropicBody[] = [];

    const anthropic = createAnthropic({
      apiKey: 'test-api-key',
      fetch: (async (_url: string, init: { body: string }) => {
        payloads.push(JSON.parse(init.body));

        return new Response(
          JSON.stringify({
            id: 'msg_1',
            type: 'message',
            role: 'assistant',
            model: 'claude-test',
            content: [{ type: 'text', text: 'done' }],
            stop_reason: 'end_turn',
            usage: { input_tokens: 10, output_tokens: 5 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }) as unknown as typeof fetch,
    });

    const sharedSystemMessage: SystemModelMessage = {
      role: 'system',
      content: 'shared instructions',
      providerOptions: getCacheProviderOptions({
        sdkPackage: AI_SDK_ANTHROPIC,
        modelFamily: ModelFamily.CLAUDE,
      }),
    };

    await generateText({
      model: anthropic('claude-test'),
      instructions: [
        sharedSystemMessage,
        { role: 'system', content: 'conversation context' },
      ],
      messages: [{ role: 'user', content: 'hello' }],
      providerOptions: getCallLevelProviderOptions({
        sdkPackage: AI_SDK_ANTHROPIC,
      }),
    });

    const [payload] = payloads;

    expect(payload.cache_control).toEqual({ type: 'ephemeral' });
    expect(payload.system).toEqual([
      {
        type: 'text',
        text: 'shared instructions',
        cache_control: { type: 'ephemeral' },
      },
      { type: 'text', text: 'conversation context' },
    ]);
  });
});
