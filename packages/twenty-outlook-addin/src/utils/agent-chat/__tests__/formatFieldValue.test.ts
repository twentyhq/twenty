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
    expect(
      formatFieldValue({
        primaryPhoneNumber: '612345678',
        primaryPhoneCallingCode: '+33',
        additionalPhones: [{ number: '700000000', callingCode: '+44' }],
      }),
    ).toBe('+33 612345678, +44 700000000');
  });

  it('shows additional phones when the primary number is empty', () => {
    expect(
      formatFieldValue({
        primaryPhoneNumber: '',
        primaryPhoneCallingCode: '',
        additionalPhones: [{ number: '700000000', callingCode: '+44' }],
      }),
    ).toBe('+44 700000000');
  });

  it('keeps every field of an object that only has a number key', () => {
    expect(formatFieldValue({ number: 'A1', status: 'open' })).toBe('A1, open');
  });
});
