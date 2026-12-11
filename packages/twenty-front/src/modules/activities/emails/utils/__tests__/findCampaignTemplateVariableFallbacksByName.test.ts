import { type Editor } from '@tiptap/core';

import { findCampaignTemplateVariableFallbacksByName } from '@/activities/emails/utils/findCampaignTemplateVariableFallbacksByName';

describe('findCampaignTemplateVariableFallbacksByName', () => {
  it('reads fallbacks from the subject and the HTML being edited', () => {
    const fallbacksByName = findCampaignTemplateVariableFallbacksByName({
      subject: 'Hello {{firstName | default: "there"}}',
      activeEmailEditor: {
        mode: 'html',
        html: '<p>Hi {{personId | default: "friend"}}</p>',
        insertAtCursor: jest.fn(),
      },
    });

    expect(fallbacksByName.get('firstName')).toBe('there');
    expect(fallbacksByName.get('personId')).toBe('friend');
  });

  it('reads fallbacks from the rich editor document', () => {
    const editor = {
      getJSON: () => ({
        type: 'doc',
        content: [
          {
            type: 'variableTag',
            attrs: { variable: '{{lastName | default: "friend"}}' },
          },
        ],
      }),
    } as unknown as Editor;

    const fallbacksByName = findCampaignTemplateVariableFallbacksByName({
      subject: null,
      activeEmailEditor: { mode: 'rich', editor },
    });

    expect(fallbacksByName.get('lastName')).toBe('friend');
  });
});
