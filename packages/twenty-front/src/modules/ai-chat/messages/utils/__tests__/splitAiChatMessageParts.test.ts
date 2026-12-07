import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { splitAiChatMessageParts } from '@/ai-chat/messages/utils/splitAiChatMessageParts';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

const createReasoningPart = ({
  state = 'done',
  text = 'Reasoning content',
}: {
  state?: string;
  text?: string;
} = {}): ThinkingStepPart =>
  ({
    type: 'reasoning',
    text,
    state,
  }) as ThinkingStepPart;

const createToolPart = ({
  errorText,
  input = {},
  output,
  state = 'output-available',
  type = 'tool-web_search',
}: {
  type?: `tool-${string}`;
  input?: Record<string, unknown>;
  output?: unknown;
  errorText?: string;
  state?: string;
} = {}): ThinkingStepPart =>
  ({
    type,
    toolCallId: 'tool-call-id',
    input,
    output,
    errorText,
    state,
  }) as ThinkingStepPart;

describe('splitAiChatMessageParts', () => {
  it('collects activity and body content in their respective chronological order', () => {
    const parts = [
      { type: 'text', text: 'hello' } as ExtendedUIMessagePart,
      { type: 'step-start' } as ExtendedUIMessagePart,
      createReasoningPart({ text: 'reasoning-1' }) as ExtendedUIMessagePart,
      createToolPart({
        type: 'tool-web_search',
        input: { query: 'crm software' },
      }) as ExtendedUIMessagePart,
      createToolPart({
        type: 'tool-create_task',
        output: { result: { id: 'task-1' } },
      }) as ExtendedUIMessagePart,
      { type: 'step-start' } as ExtendedUIMessagePart,
      { type: 'text', text: 'final answer' } as ExtendedUIMessagePart,
      createToolPart({
        type: 'tool-code_interpreter',
        output: { result: { stdout: 'done' } },
      }) as ExtendedUIMessagePart,
    ];

    expect(splitAiChatMessageParts({ parts })).toEqual({
      thinkingSteps: [parts[2], parts[3], parts[4], parts[7]],
      bodyParts: [parts[0], parts[6]],
      endsWithThinkingStep: true,
    });
  });

  it('keeps a pausing tool and a standalone tool in the body', () => {
    const stepPart = createToolPart({ type: 'tool-web_search' });
    const pausingPart = createToolPart({ type: 'tool-ask_question' });
    const standalonePart = createToolPart({ type: 'tool-app_show_chart' });
    const parts: ExtendedUIMessagePart[] = [
      stepPart,
      pausingPart,
      standalonePart,
    ];

    expect(
      splitAiChatMessageParts({
        parts,
        shouldRenderStandalone: (part) => part === standalonePart,
      }),
    ).toEqual({
      thinkingSteps: [stepPart],
      bodyParts: [pausingPart, standalonePart],
      endsWithThinkingStep: false,
    });
  });

  it('treats a step that started after reply text as trailing activity', () => {
    const parts = [
      { type: 'text', text: 'first answer' } as ExtendedUIMessagePart,
      { type: 'step-start' } as ExtendedUIMessagePart,
    ];

    expect(splitAiChatMessageParts({ parts }).endsWithThinkingStep).toBe(true);
  });

  it('ends on body content once text follows the new step', () => {
    const parts = [
      { type: 'step-start' } as ExtendedUIMessagePart,
      { type: 'text', text: 'final answer' } as ExtendedUIMessagePart,
    ];

    expect(splitAiChatMessageParts({ parts }).endsWithThinkingStep).toBe(false);
  });
});
