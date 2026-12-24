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
    [toolCall({ toolName: 'find_many_companies' }), 'Looking up companies…'],
    [
      toolCall({ toolName: 'find_one_survey_result' }),
      'Looking up one survey result…',
    ],
    [toolCall({ toolName: 'create_one_person' }), 'Creating one person…'],
    [
      toolCall({ toolName: 'group_by_opportunities' }),
      'Summarizing opportunities…',
    ],
    [
      toolCall({
        toolName: 'find_records',
        input: { objectName: 'surveyResult' },
      }),
      'Looking up survey result records…',
    ],
    [toolCall({ toolName: 'update_record' }), 'Updating records…'],
    [
      toolCall({ toolName: 'search_records', input: { query: 'acme' } }),
      'Searching records…',
    ],
    [toolCall({ toolName: 'send_email' }), 'Running send email…'],
    [
      toolCall({
        toolName: 'execute_tool',
        input: {
          toolName: 'find_many_companies',
          arguments: { limit: 5 },
        },
      }),
      'Looking up companies…',
    ],
    [
      toolCall({
        toolName: 'execute_tool',
        input: {
          toolName: 'find_records',
          arguments: { objectName: 'company' },
        },
      }),
      'Looking up company records…',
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
    ).toBe('Updating one company…');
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
