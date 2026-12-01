import { describe, expect, it } from 'vitest';

import { getProposalFields } from '../getProposalFields';

describe('getProposalFields', () => {
  it('shows composite fields as their main value', () => {
    expect(
      getProposalFields({
        objectName: 'company',
        name: 'Navy',
        domainName: {
          primaryLinkUrl: 'https://navy.example',
          primaryLinkLabel: 'Website',
        },
        annualRecurringRevenue: {
          amountMicros: 1_500_000,
          currencyCode: 'EUR',
        },
        employees: null,
      }),
    ).toMatchObject([
      { name: 'name', label: 'Name', value: 'Navy' },
      { name: 'domainName', label: 'Domain name', value: 'navy.example' },
      {
        name: 'annualRecurringRevenue',
        label: 'Annual recurring revenue',
        value: '1.5 EUR',
      },
      { name: 'employees', label: 'Employees', value: 'Empty', isEmpty: true },
    ]);
  });

  it('shows cleared values instead of hiding them, and long values in full', () => {
    const longNote = 'a'.repeat(400);

    expect(
      getProposalFields({ jobTitle: null, city: '', note: longNote }),
    ).toMatchObject([
      { name: 'jobTitle', value: 'Empty', isEmpty: true },
      { name: 'city', value: 'Empty', isEmpty: true },
      { name: 'note', value: longNote, isEmpty: false },
    ]);
  });

  it('shows the single record of a record tool flat', () => {
    expect(
      getProposalFields({
        objectName: 'person',
        records: [
          {
            name: { firstName: 'Grace', lastName: 'Hopper' },
            emails: { primaryEmail: 'grace@navy.example' },
          },
        ],
      }),
    ).toMatchObject([
      { name: 'name', label: 'Name', value: 'Grace Hopper' },
      { name: 'emails', label: 'Emails', value: 'grace@navy.example' },
    ]);
  });

  it('shows an email body as text and leaves out the account id', () => {
    const fields = getProposalFields({
      recipients: { to: 'yasmin@sterling-dental.example' },
      subject: 'Congratulations',
      body: { type: 'text', text: 'Hi Yasmin,\n\nCongratulations!' },
      connectedAccountId: '24b3c2d4-2b9f-4688-a481-252b33ebaad8',
    });

    expect(fields.map(({ name }) => name)).not.toContain('connectedAccountId');
    expect(fields.find(({ name }) => name === 'body')?.value).toBe(
      'Hi Yasmin,\n\nCongratulations!',
    );
  });
});
