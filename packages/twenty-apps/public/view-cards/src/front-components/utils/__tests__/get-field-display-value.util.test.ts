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
  relationType: undefined,
  relationTarget: undefined,
  ...overrides,
});

const display = (field: Partial<ViewCardField>, value: unknown) =>
  getFieldDisplayValue({ field: buildField(field), value, locale: 'en-US' });

describe('getFieldDisplayValue', () => {
  it('shows nothing for missing and blank values', () => {
    expect(display({ type: 'TEXT' }, null)).toEqual({ kind: 'empty' });
    expect(display({ type: 'TEXT' }, '')).toEqual({ kind: 'empty' });
    expect(
      display({ type: 'FULL_NAME' }, { firstName: '', lastName: '' }),
    ).toEqual({ kind: 'empty' });
  });

  it('formats numbers with their field settings', () => {
    expect(display({ type: 'NUMBER' }, 1234.5)).toEqual({
      kind: 'text',
      text: '1,234.5',
    });
    expect(
      display(
        { type: 'NUMBER', settings: { type: 'percentage', decimals: 0 } },
        0.42,
      ),
    ).toEqual({ kind: 'text', text: '42%' });
    expect(display({ type: 'NUMERIC' }, '12')).toEqual({
      kind: 'text',
      text: '12',
    });
  });

  it('shows currency amounts compact unless the field asks for the full amount', () => {
    const amount = { amountMicros: 1_500_000_000, currencyCode: 'USD' };

    expect(display({ type: 'CURRENCY' }, amount)).toEqual({
      kind: 'text',
      text: '$1.5K',
    });
    expect(
      display({ type: 'CURRENCY', settings: { format: 'full' } }, amount),
    ).toEqual({ kind: 'text', text: '$1,500.00' });
  });

  it('shows dates without their time, and a date as stored', () => {
    expect(display({ type: 'DATE' }, '2026-03-01')).toEqual({
      kind: 'text',
      text: 'Mar 1, 2026',
    });
    expect(display({ type: 'DATE_TIME' }, '2026-03-01T12:00:00.000Z')).toEqual({
      kind: 'text',
      text: 'Mar 1, 2026',
    });
  });

  it('shows the selected options as tags, in the field order', () => {
    const options = [
      { value: 'LOW', label: 'Low', color: 'green' as const },
      { value: 'HIGH', label: 'High', color: 'red' as const },
    ];

    expect(display({ type: 'SELECT', options }, 'HIGH')).toEqual({
      kind: 'tags',
      tags: [{ label: 'High', color: 'red' }],
    });
    expect(display({ type: 'MULTI_SELECT', options }, ['HIGH', 'LOW'])).toEqual(
      {
        kind: 'tags',
        tags: [
          { label: 'Low', color: 'green' },
          { label: 'High', color: 'red' },
        ],
      },
    );
    expect(display({ type: 'SELECT', options }, 'UNKNOWN')).toEqual({
      kind: 'empty',
    });
  });

  it('shows a rating out of five', () => {
    expect(display({ type: 'RATING' }, 'RATING_3')).toEqual({
      kind: 'rating',
      value: 3,
      maximum: 5,
    });
  });

  it('shows composite values by their meaningful parts', () => {
    expect(
      display(
        { type: 'LINKS' },
        { primaryLinkUrl: 'https://twenty.com', primaryLinkLabel: '' },
      ),
    ).toEqual({ kind: 'text', text: 'twenty.com' });
    expect(
      display(
        { type: 'ADDRESS' },
        { addressStreet1: '', addressCity: 'Paris', addressCountry: 'France' },
      ),
    ).toEqual({ kind: 'text', text: 'Paris, France' });
    expect(
      display(
        { type: 'PHONES' },
        { primaryPhoneNumber: '612345678', primaryPhoneCallingCode: '+33' },
      ),
    ).toEqual({ kind: 'text', text: '+33 612345678' });
  });

  it('shows related records as chips labelled by their label identifier', () => {
    const relationTarget = {
      objectNameSingular: 'person',
      labelIdentifierField: { name: 'name', type: 'FULL_NAME' as const },
    };

    expect(
      display(
        { type: 'RELATION', relationTarget },
        { id: 'person-id', name: { firstName: 'Ada', lastName: 'Lovelace' } },
      ),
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
    expect(display({ type: 'RELATION', relationTarget }, [])).toEqual({
      kind: 'empty',
    });
  });
});
