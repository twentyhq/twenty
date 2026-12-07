import { describe, expect, it } from 'vitest';

import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { getFieldDisplayValue } from 'src/front-components/utils/get-field-display-value.util';

const buildField = (overrides: Partial<ViewCardField>): ViewCardField => ({
  id: 'field-id',
  name: 'field',
  label: 'Field',
  type: 'TEXT',
  options: [],
  settings: undefined,
  relationTarget: undefined,
  ...overrides,
});

const display = ({
  field,
  value,
}: {
  field: Partial<ViewCardField>;
  value: unknown;
}) =>
  getFieldDisplayValue({ field: buildField(field), value, locale: 'en-US' });

describe('getFieldDisplayValue', () => {
  it('shows nothing for missing and blank values', () => {
    expect(display({ field: { type: 'TEXT' }, value: null })).toEqual({
      kind: 'empty',
    });
    expect(display({ field: { type: 'TEXT' }, value: '' })).toEqual({
      kind: 'empty',
    });
    expect(
      display({
        field: { type: 'FULL_NAME' },
        value: { firstName: '', lastName: '' },
      }),
    ).toEqual({ kind: 'empty' });
  });

  it('formats numbers with their field settings', () => {
    expect(display({ field: { type: 'NUMBER' }, value: 1234.5 })).toEqual({
      kind: 'text',
      text: '1,234.5',
    });
    expect(
      display({
        field: {
          type: 'NUMBER',
          settings: { type: 'percentage', decimals: 0 },
        },
        value: 0.42,
      }),
    ).toEqual({ kind: 'text', text: '42%' });
    expect(display({ field: { type: 'NUMERIC' }, value: '12' })).toEqual({
      kind: 'text',
      text: '12',
    });
  });

  it('shows currency amounts compact unless the field asks for the full amount', () => {
    const amount = { amountMicros: 1_500_123_400, currencyCode: 'USD' };

    expect(display({ field: { type: 'CURRENCY' }, value: amount })).toEqual({
      kind: 'text',
      text: '$1.5K',
    });
    expect(
      display({
        field: { type: 'CURRENCY', settings: { format: 'full' } },
        value: amount,
      }),
    ).toEqual({ kind: 'text', text: '$1,500' });
    expect(
      display({
        field: { type: 'CURRENCY', settings: { format: 'full', decimals: 4 } },
        value: amount,
      }),
    ).toEqual({ kind: 'text', text: '$1,500.1234' });
  });

  it('shows dates without their time, and a date as stored', () => {
    expect(display({ field: { type: 'DATE' }, value: '2026-03-01' })).toEqual({
      kind: 'text',
      text: 'Mar 1, 2026',
    });
    expect(
      display({
        field: { type: 'DATE_TIME' },
        value: '2026-03-01T12:00:00.000Z',
      }),
    ).toEqual({
      kind: 'text',
      text: 'Mar 1, 2026',
    });
  });

  it('shows the selected options as tags, in the field order', () => {
    const options = [
      { value: 'LOW', label: 'Low', color: 'green' as const },
      { value: 'HIGH', label: 'High', color: 'red' as const },
    ];

    expect(
      display({ field: { type: 'SELECT', options }, value: 'HIGH' }),
    ).toEqual({
      kind: 'tags',
      tags: [{ label: 'High', color: 'red' }],
    });
    expect(
      display({
        field: { type: 'MULTI_SELECT', options },
        value: ['HIGH', 'LOW'],
      }),
    ).toEqual({
      kind: 'tags',
      tags: [
        { label: 'Low', color: 'green' },
        { label: 'High', color: 'red' },
      ],
    });
    expect(
      display({ field: { type: 'SELECT', options }, value: 'UNKNOWN' }),
    ).toEqual({
      kind: 'empty',
    });
  });

  it('shows a rating out of five', () => {
    expect(display({ field: { type: 'RATING' }, value: 'RATING_3' })).toEqual({
      kind: 'rating',
      value: 3,
      maximum: 5,
    });
  });

  it('shows composite values by their meaningful parts', () => {
    expect(
      display({
        field: { type: 'ADDRESS' },
        value: {
          addressStreet1: '',
          addressCity: 'Paris',
          addressCountry: 'France',
        },
      }),
    ).toEqual({ kind: 'text', text: 'Paris, France' });
  });

  it('shows emails, phones and links as links, primary first', () => {
    expect(
      display({
        field: { type: 'EMAILS' },
        value: {
          primaryEmail: 'jane@twenty.com',
          additionalEmails: ['', 'jane@example.com'],
        },
      }),
    ).toEqual({
      kind: 'links',
      links: [
        { href: 'mailto:jane@twenty.com', label: 'jane@twenty.com' },
        { href: 'mailto:jane@example.com', label: 'jane@example.com' },
      ],
    });
    expect(
      display({
        field: { type: 'PHONES' },
        value: {
          primaryPhoneNumber: '612345678',
          primaryPhoneCallingCode: '+33',
          additionalPhones: [{ number: '2025550123', callingCode: '+1' }],
        },
      }),
    ).toEqual({
      kind: 'links',
      links: [
        { href: 'tel:+33612345678', label: '+33 612345678' },
        { href: 'tel:+12025550123', label: '+1 2025550123' },
      ],
    });
    expect(
      display({
        field: { type: 'LINKS' },
        value: {
          primaryLinkUrl: 'https://twenty.com',
          primaryLinkLabel: '',
          secondaryLinks: [{ url: 'docs.twenty.com', label: 'Docs' }],
        },
      }),
    ).toEqual({
      kind: 'links',
      links: [
        { href: 'https://twenty.com', label: 'twenty.com' },
        { href: 'https://docs.twenty.com', label: 'Docs' },
      ],
    });
    expect(
      display({ field: { type: 'EMAILS' }, value: { primaryEmail: '' } }),
    ).toEqual({ kind: 'empty' });
  });

  it('shows related records as chips labelled by their label identifier', () => {
    const relationTarget = {
      objectNameSingular: 'person',
      labelIdentifierField: { name: 'name', type: 'FULL_NAME' as const },
    };

    expect(
      display({
        field: { type: 'RELATION', relationTarget },
        value: {
          id: 'person-id',
          name: { firstName: 'Ada', lastName: 'Lovelace' },
        },
      }),
    ).toEqual({
      kind: 'records',
      records: [
        {
          recordId: 'person-id',
          objectNameSingular: 'person',
          label: 'Ada Lovelace',
        },
      ],
    });
    expect(
      display({ field: { type: 'RELATION', relationTarget }, value: [] }),
    ).toEqual({
      kind: 'empty',
    });
  });
});
