import { describe, expect, it } from 'vitest';

import { buildGoogleChatAssistantStatusText } from 'src/logic-functions/utils/build-google-chat-assistant-status-text';

const toolCall = (toolName: string, input: unknown = {}) => ({
  type: 'tool-input-available',
  toolCallId: `call-${toolName}`,
  toolName,
  input,
});

describe('building the Google Chat assistant status text', () => {
  it.each([
    [toolCall('find_many_companies'), '_Looking up companies…_'],
    [toolCall('find_one_survey_result'), '_Looking up one survey result…_'],
    [toolCall('create_one_person'), '_Creating one person…_'],
    [toolCall('group_by_opportunities'), '_Summarizing opportunities…_'],
    [
      toolCall('find_records', { objectName: 'surveyResult' }),
      '_Looking up survey result records…_',
    ],
    [toolCall('update_record'), '_Updating records…_'],
    [toolCall('search_records', { query: 'acme' }), '_Searching records…_'],
    [toolCall('send_email'), '_Running send email…_'],
    [
      toolCall('execute_tool', {
        toolName: 'find_many_companies',
        arguments: { limit: 5 },
      }),
      '_Looking up companies…_',
    ],
    [
      toolCall('execute_tool', {
        toolName: 'find_records',
        arguments: { objectName: 'company' },
      }),
      '_Looking up company records…_',
    ],
  ])('describes %o', (chunk, expected) => {
    expect(buildGoogleChatAssistantStatusText([chunk])).toBe(expected);
  });

  it('describes the latest tool call a reader can make sense of', () => {
    expect(
      buildGoogleChatAssistantStatusText([
        toolCall('find_many_companies'),
        { type: 'tool-output-available', toolCallId: 'call-1', output: [] },
        toolCall('update_one_company'),
        toolCall('learn_tools', { toolNames: ['send_email'] }),
        { type: 'text-delta', id: 'text-1', delta: 'Done' },
      ]),
    ).toBe('_Updating one company…_');
  });

  it('has nothing to say before the agent calls a tool', () => {
    expect(
      buildGoogleChatAssistantStatusText([
        { type: 'start' },
        { type: 'tool-input-start', toolCallId: 'call-1', toolName: 'x' },
        toolCall('learn_tools'),
        toolCall('execute_tool', 'not an object'),
      ]),
    ).toBeUndefined();
  });
});
