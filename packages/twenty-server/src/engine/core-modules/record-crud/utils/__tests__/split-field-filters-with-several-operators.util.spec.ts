import { FieldMetadataType } from 'twenty-shared/types';

import { validateAndTransformOperatorAndValue } from 'src/engine/api/common/common-args-processors/filter-arg-processor/utils/validate-and-transform-operator-and-value.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { splitFieldFiltersWithSeveralOperators } from 'src/engine/core-modules/record-crud/utils/split-field-filters-with-several-operators.util';

describe('splitFieldFiltersWithSeveralOperators', () => {
  it('turns a range on one field into one condition per operator, all required', () => {
    expect(
      splitFieldFiltersWithSeveralOperators({
        createdAt: { gte: '2026-01-01', lte: '2026-01-31' },
        stage: { eq: 'WON' },
      }),
    ).toEqual({
      stage: { eq: 'WON' },
      and: [
        { createdAt: { gte: '2026-01-01' } },
        { createdAt: { lte: '2026-01-31' } },
      ],
    });
  });

  it('produces conditions the filter validation accepts where it rejected the range', () => {
    const createdAtField = getFlatFieldMetadataMock({
      universalIdentifier: 'created-at-universal-identifier',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.DATE_TIME,
      name: 'createdAt',
    });
    const from = { gte: '2026-01-01T00:00:00.000Z' };
    const to = { lte: '2026-01-31T00:00:00.000Z' };

    expect(() =>
      validateAndTransformOperatorAndValue(
        'createdAt',
        { ...from, ...to },
        createdAtField,
      ),
    ).toThrow('must have exactly one operator');

    expect(
      splitFieldFiltersWithSeveralOperators({ createdAt: { ...from, ...to } }),
    ).toEqual({ and: [{ createdAt: from }, { createdAt: to }] });

    expect(
      validateAndTransformOperatorAndValue('createdAt', from, createdAtField),
    ).toEqual(from);
    expect(
      validateAndTransformOperatorAndValue('createdAt', to, createdAtField),
    ).toEqual(to);
  });

  it('requires both operators of a pair that is not a range', () => {
    expect(
      splitFieldFiltersWithSeveralOperators({
        name: { ilike: '%acme%', neq: 'Acme Holding' },
      }),
    ).toEqual({
      and: [{ name: { ilike: '%acme%' } }, { name: { neq: 'Acme Holding' } }],
    });
  });

  it('leaves a single operator untouched', () => {
    const filter = { createdAt: { gte: '2026-01-01' } };

    expect(splitFieldFiltersWithSeveralOperators(filter)).toEqual(filter);
  });

  it('keeps the conditions already under and', () => {
    expect(
      splitFieldFiltersWithSeveralOperators({
        and: [{ stage: { eq: 'WON' } }],
        employees: { gt: 10, lt: 50 },
      }),
    ).toEqual({
      and: [
        { stage: { eq: 'WON' } },
        { employees: { gt: 10 } },
        { employees: { lt: 50 } },
      ],
    });
  });

  it('splits inside and, or and not', () => {
    const range = { gte: 1, lte: 5 };
    const splitRange = {
      and: [{ employees: { gte: 1 } }, { employees: { lte: 5 } }],
    };

    expect(
      splitFieldFiltersWithSeveralOperators({
        or: [{ employees: range }, { stage: { eq: 'WON' } }],
        not: { employees: range },
      }),
    ).toEqual({
      or: [splitRange, { stage: { eq: 'WON' } }],
      not: splitRange,
    });
  });

  it.each([
    { stage: { eq: 'WON' } },
    { createdAt: {} },
    { name: { firstName: { ilike: '%a%' }, lastName: { ilike: '%b%' } } },
    { company: { name: { ilike: '%a%' }, employees: { gt: 10 } } },
    { children: { gt: { eq: 1 }, lt: { eq: 2 } } },
    { stage: { in: ['WON'], is: 'NULL' } },
    { employees: { gt: 10, between: 20 } },
    { and: { stage: { eq: 'WON' } }, employees: { gt: 10, lt: 50 } },
  ])('leaves %p unchanged', (filter) => {
    expect(splitFieldFiltersWithSeveralOperators(filter)).toEqual(filter);
  });
});
