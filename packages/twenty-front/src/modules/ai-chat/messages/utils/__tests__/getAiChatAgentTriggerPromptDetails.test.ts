import { type JSONValue } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { getAiChatAgentTriggerPromptDetails } from '@/ai-chat/messages/utils/getAiChatAgentTriggerPromptDetails';

const TRIGGER = {
  agentId: 'agent-id',
  instructions: 'Qualify the company',
};

const buildMessage = (
  agentTrigger: JSONValue,
): Pick<ExtendedUIMessage, 'parts'> => ({
  parts: [
    {
      type: 'text',
      text: 'You were started by the "company.updated" event.',
      providerMetadata: { twenty: { agentTrigger } },
    },
  ],
});

describe('getAiChatAgentTriggerPromptDetails', () => {
  it('reads the records a database event started the run on', () => {
    expect(
      getAiChatAgentTriggerPromptDetails(
        buildMessage({
          ...TRIGGER,
          type: 'DATABASE_EVENT',
          eventName: 'company.updated',
          objectNameSingular: 'company',
          records: [
            {
              objectNameSingular: 'company',
              recordId: 'company-id',
              displayName: 'Acme',
              diff: { name: { before: 'New company', after: 'Acme' } },
            },
          ],
        }),
      ),
    ).toEqual({
      ...TRIGGER,
      type: 'DATABASE_EVENT',
      eventName: 'company.updated',
      objectNameSingular: 'company',
      records: [
        {
          objectNameSingular: 'company',
          recordId: 'company-id',
          displayName: 'Acme',
          diff: { name: { before: 'New company', after: 'Acme' } },
        },
      ],
    });
  });

  it('reads a scheduled run', () => {
    expect(
      getAiChatAgentTriggerPromptDetails(
        buildMessage({ ...TRIGGER, type: 'CRON' }),
      ),
    ).toEqual({ ...TRIGGER, type: 'CRON' });
  });

  it('ignores a prompt without trigger details', () => {
    expect(
      getAiChatAgentTriggerPromptDetails({
        parts: [{ type: 'text', text: 'Summarize the pipeline' }],
      }),
    ).toBeUndefined();
  });

  it('ignores malformed trigger details', () => {
    expect(
      getAiChatAgentTriggerPromptDetails(
        buildMessage({
          ...TRIGGER,
          type: 'DATABASE_EVENT',
          eventName: 'company.updated',
          objectNameSingular: 'company',
          records: [{ recordId: 'incomplete-reference' }],
        }),
      ),
    ).toBeUndefined();
  });
});
