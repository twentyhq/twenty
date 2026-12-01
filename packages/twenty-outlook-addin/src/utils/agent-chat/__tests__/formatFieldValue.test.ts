import { describe, expect, it } from 'vitest';

import { formatFieldValue } from '../formatFieldValue';

describe('formatFieldValue', () => {
  it('hides empty composites instead of showing their JSON', () => {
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

  it('shows an amount in its currency', () => {
    expect(
      formatFieldValue({ amountMicros: 1_500_000, currencyCode: 'USD' }),
    ).toBe('1.5 USD');
  });

  it('shows every address, link and phone of a composite', () => {
    expect(
      formatFieldValue({
        primaryEmail: 'ada@acme.com',
        additionalEmails: ['ada@navy.example'],
      }),
    ).toBe('ada@acme.com, ada@navy.example');
    expect(
      formatFieldValue({
        primaryLinkUrl: 'https://acme.com/',
        secondaryLinks: [{ url: 'https://acme.dev', label: '' }],
      }),
    ).toBe('acme.com, acme.dev');
  });
});
