import {
  type ExtendedUIMessagePart,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
} from 'twenty-shared/ai';

import { getAiChatMessageDisplayParts } from '@/ai-chat/messages/utils/getAiChatMessageDisplayParts';

const TEXT_PART: ExtendedUIMessagePart = { type: 'text', text: 'Final answer' };

const WEB_SEARCH_PART: ExtendedUIMessagePart = {
  type: 'tool-web_search',
  toolCallId: 'web-search-call',
  state: 'output-available',
  input: { query: 'crm software' },
  output: { result: { ok: true } },
};

const PREFIXED_CODE_INTERPRETER_PART: ExtendedUIMessagePart = {
  type: 'tool-functions.code_interpreter',
  toolCallId: 'code-call',
  state: 'output-available',
  input: { code: 'print(1)' },
  output: { result: { stdout: '1' } },
};

const CODE_EXECUTION_PART: ExtendedUIMessagePart = {
  type: 'data-code-execution',
  data: {
    executionId: 'exec-1',
    state: 'running',
    code: 'print(1)',
    language: 'python',
    stdout: '',
    stderr: '',
    files: [],
  },
};

const PREVIEW_FRONT_COMPONENT_PART: ExtendedUIMessagePart = {
  type: `tool-${PREVIEW_FRONT_COMPONENT_TOOL_NAME}`,
  toolCallId: 'preview-call',
  state: 'output-available',
  input: {},
  output: { success: true, result: { draftId: 'draft' } },
};

const getDisplayParts = (
  messageParts: ExtendedUIMessagePart[],
  {
    frontComponentIdByToolName = new Map<string, string>(),
    isFrontComponentPreviewEnabled = false,
  }: {
    frontComponentIdByToolName?: Map<string, string>;
    isFrontComponentPreviewEnabled?: boolean;
  } = {},
) =>
  getAiChatMessageDisplayParts({
    messageParts,
    frontComponentIdByToolName,
    isFrontComponentPreviewEnabled,
  });

describe('getAiChatMessageDisplayParts', () => {
  it('drops the thread title, no_reply calls and finished empty reasoning, but keeps streaming empty reasoning as a step', () => {
    const streamingEmptyReasoningPart: ExtendedUIMessagePart = {
      type: 'reasoning',
      text: '',
      state: 'streaming',
    };

    const { thinkingSteps, bodyParts } = getDisplayParts([
      { type: 'data-thread-title', data: { title: 'CRM research' } },
      {
        type: 'tool-no_reply',
        toolCallId: 'no-reply-call',
        state: 'output-available',
        input: {},
        output: { success: true },
      },
      { type: 'reasoning', text: '  ', state: 'done' },
      streamingEmptyReasoningPart,
      TEXT_PART,
    ]);

    expect(thinkingSteps).toEqual([streamingEmptyReasoningPart]);
    expect(bodyParts).toEqual([TEXT_PART]);
  });

  it('flags hidden reasoning and a succeeded workspace setup while keeping them out of steps and body', () => {
    const displayParts = getDisplayParts([
      { type: 'reasoning', text: '', state: 'done' },
      WEB_SEARCH_PART,
      {
        type: 'tool-complete_workspace_setup',
        toolCallId: 'workspace-setup-call',
        state: 'output-available',
        input: {},
        output: { success: true, message: 'Setup marked as finished.' },
      },
      TEXT_PART,
    ]);

    expect(displayParts).toMatchObject({
      hasHiddenReasoning: true,
      hasSucceededCompleteWorkspaceSetupToolPart: true,
      thinkingSteps: [WEB_SEARCH_PART],
      bodyParts: [TEXT_PART],
    });
  });

  it('drops a functions.code_interpreter call only when a code execution data part exists', () => {
    expect(
      getDisplayParts([PREFIXED_CODE_INTERPRETER_PART, CODE_EXECUTION_PART])
        .thinkingSteps,
    ).toEqual([]);
    expect(
      getDisplayParts([PREFIXED_CODE_INTERPRETER_PART]).thinkingSteps,
    ).toEqual([PREFIXED_CODE_INTERPRETER_PART]);
  });

  it('renders a call that has a front component standalone unless its input is still streaming', () => {
    const finishedAppPart: ExtendedUIMessagePart = {
      type: 'tool-app_show_chart',
      toolCallId: 'finished-app-call',
      state: 'output-available',
      input: {},
      output: {},
    };
    const streamingAppPart: ExtendedUIMessagePart = {
      type: 'tool-app_show_chart',
      toolCallId: 'streaming-app-call',
      state: 'input-streaming',
      input: {},
    };

    expect(
      getDisplayParts([finishedAppPart, streamingAppPart], {
        frontComponentIdByToolName: new Map([
          ['app_show_chart', '20202020-0000-4000-8000-000000000001'],
        ]),
      }),
    ).toMatchObject({
      bodyParts: [finishedAppPart],
      thinkingSteps: [streamingAppPart],
    });
  });

  it.each<{
    isFrontComponentPreviewEnabled: boolean;
    expectedList: 'bodyParts' | 'thinkingSteps';
  }>([
    { isFrontComponentPreviewEnabled: true, expectedList: 'bodyParts' },
    { isFrontComponentPreviewEnabled: false, expectedList: 'thinkingSteps' },
  ])(
    'puts a preview_front_component call in $expectedList when previews enabled is $isFrontComponentPreviewEnabled',
    ({ isFrontComponentPreviewEnabled, expectedList }) => {
      expect(
        getDisplayParts([PREVIEW_FRONT_COMPONENT_PART], {
          isFrontComponentPreviewEnabled,
        })[expectedList],
      ).toEqual([PREVIEW_FRONT_COMPONENT_PART]);
    },
  );
});
