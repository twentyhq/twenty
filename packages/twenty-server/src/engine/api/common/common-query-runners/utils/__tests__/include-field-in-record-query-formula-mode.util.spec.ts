import { type FieldMetadataFormula } from 'twenty-shared/types';

import { type RecordQueryFormulaMode } from 'src/engine/api/common/common-query-runners/utils/create-record-query-timer.util';
import { includeFieldInRecordQueryFormulaMode } from 'src/engine/api/common/common-query-runners/utils/include-field-in-record-query-formula-mode.util';

describe('includeFieldInRecordQueryFormulaMode', () => {
  const tree = { type: 'LITERAL', value: 1 } as const;
  const combine = (...formulas: (FieldMetadataFormula | null)[]) =>
    formulas.reduce<RecordQueryFormulaMode>(
      (mode, formula) =>
        includeFieldInRecordQueryFormulaMode({ mode, formula }),
      'none',
    );

  it('distinguishes no fields from ordinary fields', () => {
    expect(combine()).toBe('none');
    expect(
      combine(
        null,
        {},
        { tree: {} },
        { expression: '' },
        { evaluation: 'STORED' },
      ),
    ).toBe('ordinary');
  });

  it('handles implicit query-time evaluation and expression metadata', () => {
    expect(combine(null, { tree })).toBe('query_time');
    expect(
      combine({ tree: {}, expression: '1', evaluation: 'QUERY_TIME' }),
    ).toBe('query_time');
  });

  it('treats background and synchronous writes as stored reads', () => {
    expect(combine({ tree, evaluation: 'WRITE_TIME' }, null)).toBe('stored');
    expect(combine(null, { tree, evaluation: 'STORED' })).toBe('stored');
  });

  it('retains both modes regardless of field order', () => {
    const stored = { tree, evaluation: 'STORED' } as const;

    expect(combine(stored, { tree }, stored)).toBe('mixed');
    expect(combine({ tree }, stored, { tree })).toBe('mixed');
  });
});
