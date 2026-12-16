import { getAppEventSelectOptions } from '@/workflow/workflow-trigger/utils/getAppEventSelectOptions';

const LINKEDIN_APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const WHATSAPP_APPLICATION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('getAppEventSelectOptions', () => {
  it('should tell apart two apps declaring the same event label', () => {
    const options = getAppEventSelectOptions({
      appEvents: [
        {
          universalIdentifier: 'linkedin-message-received',
          applicationId: LINKEDIN_APPLICATION_ID,
          label: 'Message received',
        },
        {
          universalIdentifier: 'whatsapp-message-received',
          applicationId: WHATSAPP_APPLICATION_ID,
          label: 'Message received',
        },
      ],
      currentWorkspace: {
        workspaceCustomApplication: null,
        installedApplications: [
          { id: LINKEDIN_APPLICATION_ID, name: 'LinkedIn' },
          { id: WHATSAPP_APPLICATION_ID, name: 'WhatsApp' },
        ],
      },
    });

    expect(
      options.map(({ label, contextualText, value }) => ({
        label,
        contextualText,
        value,
      })),
    ).toEqual([
      {
        label: 'Message received',
        contextualText: 'LinkedIn',
        value: 'linkedin-message-received',
      },
      {
        label: 'Message received',
        contextualText: 'WhatsApp',
        value: 'whatsapp-message-received',
      },
    ]);
    expect(options[1].searchKeywords).toContain('WhatsApp');
  });
});
