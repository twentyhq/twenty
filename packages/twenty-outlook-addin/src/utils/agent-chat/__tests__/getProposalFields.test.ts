import { describe, expect, it } from 'vitest';

import { getProposalFields } from '../getProposalFields';

describe('getProposalFields', () => {
  it('shows composite fields as their main value', () => {
    expect(
      getProposalFields({
        objectName: 'company',
        name: 'Invus',
        domainName: {
          primaryLinkUrl: 'https://invus.com',
          primaryLinkLabel: 'Website',
        },
        annualRecurringRevenue: {
          amountMicros: 1_500_000,
          currencyCode: 'EUR',
        },
        employees: null,
      }),
    ).toMatchObject([
      { name: 'name', label: 'Name', value: 'Invus' },
      { name: 'domainName', label: 'Domain name', value: 'invus.com' },
      {
        name: 'annualRecurringRevenue',
        label: 'Annual recurring revenue',
        value: '1.5 EUR',
      },
    ]);
  });

  it('shows the single record of a record tool flat', () => {
    expect(
      getProposalFields({
        objectName: 'person',
        records: [
          {
            name: { firstName: 'Corentin', lastName: 'Le Garo' },
            emails: { primaryEmail: 'clegaro@invus.com' },
          },
        ],
      }),
    ).toMatchObject([
      { name: 'name', label: 'Name', value: 'Corentin Le Garo' },
      { name: 'emails', label: 'Emails', value: 'clegaro@invus.com' },
    ]);
  });
});

describe('formatFieldValue', () => {
  it('hides empty composites instead of showing their JSON', async () => {
    const { formatFieldValue } = await import('../formatFieldValue');

    expect(
      formatFieldValue({ primaryLinkUrl: '', primaryLinkLabel: '' }),
    ).toBeNull();
    expect(
      formatFieldValue({ amountMicros: null, currencyCode: null }),
    ).toBeNull();
    expect(
      formatFieldValue({
        addressStreet1: '',
        addressCity: '',
        addressCountry: '',
      }),
    ).toBeNull();
    expect(
      formatFieldValue({
        id: 'd4759253-de06-415b-bca6-ede94a586804',
        source: 'EMAIL',
      }),
    ).toBe('EMAIL');
  });
});
