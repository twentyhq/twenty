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
});
