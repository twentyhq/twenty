import { describe, expect, it } from 'vitest';

import { buildGoogleChatRecordCard } from 'src/logic-functions/utils/build-google-chat-record-card';

const URL = 'https://acme.twenty.example/object/person/1';

const buildCard = (
  parameters: Parameters<typeof buildGoogleChatRecordCard>[0],
) => {
  const built = buildGoogleChatRecordCard(parameters);

  return {
    header: built?.card.header,
    fields: built?.card.sections[0].widgets.flatMap((widget) =>
      'decoratedText' in widget
        ? [[widget.decoratedText.topLabel, widget.decoratedText.text]]
        : [],
    ),
  };
};

describe('building the card of a record', () => {
  it('shows a person with the fields that hold a value', () => {
    expect(
      buildCard({
        recordLink: { objectNameSingular: 'person', url: URL },
        record: {
          name: { firstName: 'Ada', lastName: 'Lovelace' },
          jobTitle: '',
          emails: { primaryEmail: 'ada@acme.example' },
          company: null,
        },
      }),
    ).toEqual({
      header: { title: 'Ada Lovelace', subtitle: 'Person' },
      fields: [['Email', 'ada@acme.example']],
    });
  });

  it('shows a company with its owner', () => {
    expect(
      buildCard({
        recordLink: { objectNameSingular: 'company', url: URL },
        record: {
          name: 'Acme',
          domainName: { primaryLinkUrl: 'acme.example' },
          address: { addressCity: 'Paris' },
          accountOwner: { name: { firstName: 'Ada', lastName: null } },
        },
      }),
    ).toEqual({
      header: { title: 'Acme', subtitle: 'Company' },
      fields: [
        ['Domain', 'acme.example'],
        ['City', 'Paris'],
        ['Account owner', 'Ada'],
      ],
    });
  });

  it('escapes the markup of a field so it is shown as written', () => {
    expect(
      buildCard({
        recordLink: { objectNameSingular: 'person', url: URL },
        record: {
          name: { firstName: 'Ada' },
          jobTitle: '<b>R&D</b> <a href="https://evil.example">lead</a>',
        },
      }).fields,
    ).toEqual([
      [
        'Job title',
        '&lt;b&gt;R&amp;D&lt;/b&gt; &lt;a href="https://evil.example"&gt;lead&lt;/a&gt;',
      ],
    ]);
  });

  it('shows an amount without a currency and skips an empty one', () => {
    expect(
      buildCard({
        recordLink: { objectNameSingular: 'opportunity', url: URL },
        record: { name: 'Renewal', amount: { amountMicros: 1500000 } },
      }).fields,
    ).toEqual([['Amount', '1.5']]);
    expect(
      buildCard({
        recordLink: { objectNameSingular: 'opportunity', url: URL },
        record: { name: 'Renewal', amount: { amountMicros: null } },
      }).fields,
    ).toEqual([]);
  });

  it.each([{ name: null }, { name: '' }, { name: { firstName: '' } }, {}])(
    'builds no card for a record without a name: %j',
    (record) => {
      expect(
        buildGoogleChatRecordCard({
          recordLink: { objectNameSingular: 'person', url: URL },
          record,
        }),
      ).toBeUndefined();
    },
  );
});
