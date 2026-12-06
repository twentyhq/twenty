import { i18n } from '@lingui/core';
import { type ToolUIPart } from 'ai';

import { type ThinkingStepPart } from '@/ai-chat/thinking-steps/types/ThinkingStepPart';
import { getThinkingStepsWorkingLabel } from '@/ai-chat/thinking-steps/utils/getThinkingStepsWorkingLabel';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';

const EMPTY_TOOL_DISPLAY_CONTEXT: ToolDisplayContext = {
  labelByName: new Map(),
  indexByName: new Map(),
  objectMetadataItems: [],
};

const activeToolPart = (
  type: `tool-${string}`,
  input: Record<string, unknown>,
  toolCallId = 'tool-call',
): ToolUIPart => ({ type, toolCallId, state: 'input-available', input });

const THINKING = { workingLabelKey: 'thinking', workingLabel: 'Thinking' };

describe('getThinkingStepsWorkingLabel', () => {
  beforeAll(() => {
    i18n.load('en', {});
    i18n.activate('en');
  });

  it.each<{
    description: string;
    parts: ThinkingStepPart[];
    displayContext?: ToolDisplayContext;
    expected: { workingLabelKey: string; workingLabel: string };
  }>([
    {
      description: 'keys active reasoning by the thinking key',
      parts: [
        {
          type: 'reasoning',
          text: '**Searching records**',
          state: 'streaming',
        },
      ],
      expected: {
        workingLabelKey: 'thinking',
        workingLabel: 'Searching records',
      },
    },
    {
      description: 'keys an active tool by its toolCallId',
      parts: [activeToolPart('tool-web_search', { query: 'CRM tools' })],
      expected: {
        workingLabelKey: 'tool-call',
        workingLabel: 'Searching the web for CRM tools',
      },
    },
    {
      description: 'picks the last of two active parts',
      parts: [
        activeToolPart('tool-web_search', { query: 'CRM tools' }, 'first'),
        activeToolPart(
          'tool-code_interpreter',
          { loadingMessage: 'Crunching numbers' },
          'second',
        ),
      ],
      expected: {
        workingLabelKey: 'second',
        workingLabel: 'Crunching numbers',
      },
    },
    {
      description: 'shows the inner tool of a resolved execute_tool',
      parts: [
        activeToolPart('tool-execute_tool', {
          toolName: 'web_search',
          arguments: { query: 'CRM tools' },
        }),
      ],
      expected: {
        workingLabelKey: 'tool-call',
        workingLabel: 'Searching the web for CRM tools',
      },
    },
    {
      description: 'reads Thinking for a nested execute_tool',
      parts: [
        activeToolPart('tool-execute_tool', {
          toolName: 'execute_tool',
          arguments: { toolName: 'web_search', arguments: {} },
        }),
      ],
      expected: THINKING,
    },
    {
      description: 'reads Thinking for an unresolved functions.execute_tool',
      parts: [activeToolPart('tool-functions.execute_tool', {})],
      expected: THINKING,
    },
    {
      description:
        'reads Thinking for an unresolved execute_tool that has an index label',
      parts: [activeToolPart('tool-execute_tool', {})],
      displayContext: {
        ...EMPTY_TOOL_DISPLAY_CONTEXT,
        labelByName: new Map([['execute_tool', 'Execute a tool']]),
      },
      expected: THINKING,
    },
  ])(
    '$description',
    ({ parts, displayContext = EMPTY_TOOL_DISPLAY_CONTEXT, expected }) => {
      expect(
        getThinkingStepsWorkingLabel({
          parts,
          isLastMessageStreaming: true,
          isTrailingWhileStreaming: false,
          displayContext,
        }),
      ).toEqual({ isWorking: true, ...expected });
    },
  );
});
