import { describe, expect, it } from 'vitest';

import { buildGoogleChatRecordCard } from 'src/logic-functions/utils/build-google-chat-record-card';

const URL = 'https://acme.twenty.example/object/person/1';

describe('building the card of a record link', () => {
  it.each([
    ['person', 'Person'],
    ['company', 'Company'],
    ['opportunity', 'Opportunity'],
  ] as const)('names a %s and links to it', (objectNameSingular, title) => {
    expect(
      buildGoogleChatRecordCard({ objectNameSingular, url: URL }).card,
    ).toEqual({
      header: { title, subtitle: 'Twenty' },
      sections: [
        {
          widgets: [
            {
              buttonList: {
                buttons: [
                  {
                    text: 'Open in Twenty',
                    onClick: { openLink: { url: URL } },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
  });
});
