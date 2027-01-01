import { stripEmptyValues } from 'src/engine/core-modules/tool-provider/output-transforms/strip-empty-values.util';

describe('stripEmptyValues', () => {
  it('should remove null values', () => {
    expect(stripEmptyValues({ a: 1, b: null })).toEqual({ a: 1 });
  });

  it('should remove undefined values', () => {
    expect(stripEmptyValues({ a: 1, b: undefined })).toEqual({ a: 1 });
  });

  it('should remove empty strings', () => {
    expect(stripEmptyValues({ a: 'hello', b: '' })).toEqual({ a: 'hello' });
  });

  it('should remove empty objects', () => {
    expect(stripEmptyValues({ a: 1, b: {} })).toEqual({ a: 1 });
  });

  it('should remove empty arrays', () => {
    expect(stripEmptyValues({ a: 1, b: [] })).toEqual({ a: 1 });
  });

  it('should preserve non-empty values', () => {
    expect(stripEmptyValues({ a: 0, b: false })).toEqual({ a: 0, b: false });
  });

  it('should recursively strip nested objects', () => {
    const input = {
      name: 'Acme',
      address: {
        city: null,
        street: null,
        state: null,
        country: 'US',
      },
      links: {
        primaryLinkUrl: '',
        primaryLinkLabel: '',
        secondaryLinks: [],
      },
    };

    expect(stripEmptyValues(input)).toEqual({
      name: 'Acme',
      address: { country: 'US' },
    });
  });

  it('should remove deeply nested empty objects', () => {
    const input = {
      name: 'Test',
      nested: {
        deep: {
          empty: null,
          alsoEmpty: '',
        },
      },
    };

    expect(stripEmptyValues(input)).toEqual({ name: 'Test' });
  });

  it('should strip empty values from arrays of objects', () => {
    const input = {
      records: [
        { id: '1', name: 'Acme', website: null, industry: '' },
        { id: '2', name: 'Beta', website: 'beta.com', industry: null },
      ],
    };

    expect(stripEmptyValues(input)).toEqual({
      records: [
        { id: '1', name: 'Acme' },
        { id: '2', name: 'Beta', website: 'beta.com' },
      ],
    });
  });

  it('should keep null and empty string items so array positions stay aligned', () => {
    const input = {
      dimensionLabels: ['originCity', 'destinationCity'],
      groups: [
        { dimensions: [null, 'Shanghai'], value: 2 },
        { dimensions: ['Shanghai', null], value: 2 },
        { dimensions: ['', 'Shanghai'], value: 1 },
        { dimensions: [null, null], value: 1 },
      ],
    };

    expect(stripEmptyValues(input)).toStrictEqual(input);
  });

  it('should keep array items that are empty objects', () => {
    const input = { items: [{ a: null }, {}, { a: 1 }] };

    expect(stripEmptyValues(input)).toStrictEqual(input);
  });

  it('should keep array items that are empty arrays', () => {
    const input = {
      rows: [['h1', 'h2'], [], ['a', 'b']],
      groups: [{ dimensions: [[], 'OPEN'], value: 2 }],
    };

    expect(stripEmptyValues(input)).toStrictEqual(input);
  });

  it('should return undefined for entirely empty input', () => {
    expect(stripEmptyValues({ a: null, b: '', c: {} })).toBeUndefined();
  });

  it('should handle a realistic tool output', () => {
    const toolOutput = {
      success: true,
      message: 'Found 2 company records',
      result: {
        records: [
          {
            id: 'abc-123',
            name: 'Acme Corp',
            employees: 500,
            industry: 'Technology',
            website: null,
            address: {
              city: null,
              street: null,
              state: null,
              country: null,
            },
            createdAt: '2024-01-01',
            updatedAt: '2024-01-02',
            deletedAt: null,
          },
        ],
        count: 1,
      },
    };

    expect(stripEmptyValues(toolOutput)).toEqual({
      success: true,
      message: 'Found 2 company records',
      result: {
        records: [
          {
            id: 'abc-123',
            name: 'Acme Corp',
            employees: 500,
            industry: 'Technology',
            createdAt: '2024-01-01',
            updatedAt: '2024-01-02',
          },
        ],
        count: 1,
      },
    });
  });

  it('should preserve Date objects', () => {
    const date = new Date('2024-01-15T10:30:00.000Z');

    expect(stripEmptyValues({ createdAt: date, name: 'Test' })).toEqual({
      createdAt: date,
      name: 'Test',
    });
  });

  it('should preserve Date objects inside nested records', () => {
    const createdAt = new Date('2024-01-15T10:30:00.000Z');
    const updatedAt = new Date('2024-02-20T14:00:00.000Z');

    const input = {
      result: {
        records: [
          {
            id: 'abc-123',
            name: 'Acme',
            createdAt,
            updatedAt,
            deletedAt: null,
          },
        ],
      },
    };

    expect(stripEmptyValues(input)).toEqual({
      result: {
        records: [
          {
            id: 'abc-123',
            name: 'Acme',
            createdAt,
            updatedAt,
          },
        ],
      },
    });
  });

  it('should handle primitive values', () => {
    expect(stripEmptyValues(42)).toBe(42);
    expect(stripEmptyValues('hello')).toBe('hello');
    expect(stripEmptyValues(true)).toBe(true);
    expect(stripEmptyValues(false)).toBe(false);
    expect(stripEmptyValues(null)).toBeUndefined();
    expect(stripEmptyValues(undefined)).toBeUndefined();
    expect(stripEmptyValues('')).toBeUndefined();
  });
});
