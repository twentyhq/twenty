import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { type AiChatMessageDisplayParts } from '@/ai-chat/messages/types/AiChatMessageDisplayParts';
import { mergeAiChatContinuationDisplayParts } from '@/ai-chat/messages/utils/mergeAiChatContinuationDisplayParts';
import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';

const [FIRST_STEP, SECOND_STEP, THIRD_STEP] = ['First', 'Second', 'Third'].map(
  (text): ThinkingStepPart => ({ type: 'reasoning', text, state: 'done' }),
);

const TEXT_PART: ExtendedUIMessagePart = { type: 'text', text: 'Answer' };

const buildDisplayParts = (
  overrides: Partial<AiChatMessageDisplayParts> = {},
): AiChatMessageDisplayParts => ({
  thinkingSteps: [],
  latestThinkingSteps: overrides.thinkingSteps ?? [],
  bodyParts: [],
  endsWithThinkingStep: false,
  frontComponentIdByToolName: new Map(),
  hasSucceededCompleteWorkspaceSetupToolPart: false,
  hasHiddenReasoning: false,
  ...overrides,
});

describe('mergeAiChatContinuationDisplayParts', () => {
  it.each<{
    description: string;
    displayParts: AiChatMessageDisplayParts;
    continuationDisplayParts: AiChatMessageDisplayParts[];
    expected: Partial<AiChatMessageDisplayParts>;
  }>([
    {
      description:
        'appends the steps of each continuation in order and keeps the body of the message',
      displayParts: buildDisplayParts({
        thinkingSteps: [FIRST_STEP],
        bodyParts: [TEXT_PART],
      }),
      continuationDisplayParts: [
        buildDisplayParts({ thinkingSteps: [SECOND_STEP] }),
        buildDisplayParts({ thinkingSteps: [THIRD_STEP] }),
      ],
      expected: {
        thinkingSteps: [FIRST_STEP, SECOND_STEP, THIRD_STEP],
        latestThinkingSteps: [THIRD_STEP],
        bodyParts: [TEXT_PART],
      },
    },
    {
      description:
        'takes the latest steps from the last continuation even when it has none',
      displayParts: buildDisplayParts({ thinkingSteps: [FIRST_STEP] }),
      continuationDisplayParts: [
        buildDisplayParts({ thinkingSteps: [SECOND_STEP] }),
        buildDisplayParts({ bodyParts: [TEXT_PART] }),
      ],
      expected: {
        thinkingSteps: [FIRST_STEP, SECOND_STEP],
        latestThinkingSteps: [],
        endsWithThinkingStep: false,
      },
    },
    {
      description: 'ends on a step when the last continuation does',
      displayParts: buildDisplayParts({ bodyParts: [TEXT_PART] }),
      continuationDisplayParts: [
        buildDisplayParts({ bodyParts: [TEXT_PART] }),
        buildDisplayParts({
          thinkingSteps: [THIRD_STEP],
          endsWithThinkingStep: true,
        }),
      ],
      expected: { endsWithThinkingStep: true },
    },
    {
      description: 'does not end on a step when only an earlier part did',
      displayParts: buildDisplayParts({
        thinkingSteps: [FIRST_STEP],
        endsWithThinkingStep: true,
      }),
      continuationDisplayParts: [buildDisplayParts({ bodyParts: [TEXT_PART] })],
      expected: { endsWithThinkingStep: false },
    },
    {
      description: 'treats an empty last continuation as a trailing step',
      displayParts: buildDisplayParts({ bodyParts: [TEXT_PART] }),
      continuationDisplayParts: [buildDisplayParts()],
      expected: { endsWithThinkingStep: true },
    },
    {
      description:
        'does not treat a continuation holding only a succeeded workspace setup as trailing',
      displayParts: buildDisplayParts({ bodyParts: [TEXT_PART] }),
      continuationDisplayParts: [
        buildDisplayParts({ hasSucceededCompleteWorkspaceSetupToolPart: true }),
      ],
      expected: {
        endsWithThinkingStep: false,
        hasSucceededCompleteWorkspaceSetupToolPart: true,
      },
    },
    {
      description: 'keeps hidden reasoning from any message of the reply',
      displayParts: buildDisplayParts({ bodyParts: [TEXT_PART] }),
      continuationDisplayParts: [
        buildDisplayParts({ hasHiddenReasoning: true }),
        buildDisplayParts({ bodyParts: [TEXT_PART] }),
      ],
      expected: { hasHiddenReasoning: true },
    },
  ])('$description', ({ displayParts, continuationDisplayParts, expected }) => {
    expect(
      mergeAiChatContinuationDisplayParts({
        displayParts,
        continuationDisplayParts,
      }),
    ).toMatchObject(expected);
  });
});
