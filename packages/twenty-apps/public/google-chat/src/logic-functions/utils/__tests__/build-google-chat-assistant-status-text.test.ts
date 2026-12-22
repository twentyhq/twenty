import { describe, expect, it } from 'vitest';

import { buildGoogleChatAssistantStatusText } from 'src/logic-functions/utils/build-google-chat-assistant-status-text';

const toolCall = ({
  toolName,
  input = {},
}: {
  toolName: string;
  input?: unknown;
}) => ({
  type: 'tool-input-available',
  toolCallId: `call-${toolName}`,
  toolName,
  input,
});

describe('building the Google Chat assistant status text', () => {
  it.each([
    [toolCall({ toolName: 'find_many_companies' }), '_Looking up companies…_'],
    [
      toolCall({ toolName: 'find_one_survey_result' }),
      '_Looking up one survey result…_',
    ],
    [toolCall({ toolName: 'create_one_person' }), '_Creating one person…_'],
    [
      toolCall({ toolName: 'group_by_opportunities' }),
      '_Summarizing opportunities…_',
    ],
    [
      toolCall({
        toolName: 'find_records',
        input: { objectName: 'surveyResult' },
      }),
      '_Looking up survey result records…_',
    ],
    [toolCall({ toolName: 'update_record' }), '_Updating records…_'],
    [
      toolCall({ toolName: 'search_records', input: { query: 'acme' } }),
      '_Searching records…_',
    ],
    [toolCall({ toolName: 'send_email' }), '_Running send email…_'],
    [
      toolCall({
        toolName: 'execute_tool',
        input: {
          toolName: 'find_many_companies',
          arguments: { limit: 5 },
        },
      }),
      '_Looking up companies…_',
    ],
    [
      toolCall({
        toolName: 'execute_tool',
        input: {
          toolName: 'find_records',
          arguments: { objectName: 'company' },
        },
      }),
      '_Looking up company records…_',
    ],
  ])('describes %o', (chunk, expected) => {
    expect(buildGoogleChatAssistantStatusText([chunk])).toBe(expected);
  });

  it('describes the latest tool call a reader can make sense of', () => {
    expect(
      buildGoogleChatAssistantStatusText([
        toolCall({ toolName: 'find_many_companies' }),
        { type: 'tool-output-available', toolCallId: 'call-1', output: [] },
        toolCall({ toolName: 'update_one_company' }),
        toolCall({
          toolName: 'learn_tools',
          input: { toolNames: ['send_email'] },
        }),
        { type: 'text-delta', id: 'text-1', delta: 'Done' },
      ]),
    ).toBe('_Updating one company…_');
  });

  it('has nothing to say before the agent calls a tool', () => {
    expect(
      buildGoogleChatAssistantStatusText([
        { type: 'start' },
        { type: 'tool-input-start', toolCallId: 'call-1', toolName: 'x' },
        toolCall({ toolName: 'learn_tools' }),
        toolCall({ toolName: 'execute_tool', input: 'not an object' }),
      ]),
    ).toBeUndefined();
  });
});
