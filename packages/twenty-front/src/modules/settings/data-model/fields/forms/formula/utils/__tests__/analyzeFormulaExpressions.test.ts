import { compileFormulaExpression, isDefined } from 'twenty-shared/utils';

import { type FormulaExpressionCompiler } from '@/settings/data-model/fields/forms/formula/types/FormulaExpressionCompiler';
import { analyzeFormulaExpressions } from '@/settings/data-model/fields/forms/formula/utils/analyzeFormulaExpressions';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyObjectMetadataItem = objectMetadataItems.find(
  ({ nameSingular }) => nameSingular === 'company',
);

if (!isDefined(companyObjectMetadataItem)) {
  throw new Error('Missing company object metadata mock');
}

const { fields } = buildFormulaFieldEditorInputs({
  objectMetadataItem: companyObjectMetadataItem,
  objectMetadataItems,
});

const compile: FormulaExpressionCompiler = ({ expression, evaluation }) =>
  compileFormulaExpression({ expression, fields, evaluation });

const analyze = (
  values: Pick<
    Parameters<typeof analyzeFormulaExpressions>[0],
    'formula' | 'formulaCurrencyCode' | 'formulaEvaluation'
  >,
) => analyzeFormulaExpressions({ ...values, fields, compile });

describe('analyzeFormulaExpressions', () => {
  it('should compute a formula on read when no mode is chosen', () => {
    expect(analyze({ formula: 'employees * 2' })).toEqual({
      hasFormula: true,
      isAggregating: false,
      isComputableOnSave: true,
      evaluation: 'QUERY_TIME',
    });
  });

  it('should keep the chosen mode of a formula that does not aggregate', () => {
    expect(
      analyze({ formula: 'employees * 2', formulaEvaluation: 'WRITE_TIME' })
        .evaluation,
    ).toBe('WRITE_TIME');
  });

  it('should compute an aggregate in the background, whatever mode is chosen', () => {
    expect(
      analyze({ formula: 'count(people)', formulaEvaluation: 'QUERY_TIME' }),
    ).toMatchObject({
      isAggregating: true,
      isComputableOnSave: false,
      evaluation: 'STORED',
    });
  });

  it('should not compute on save a formula that reads a related record', () => {
    expect(analyze({ formula: 'accountOwner.userEmail' })).toMatchObject({
      isAggregating: false,
      isComputableOnSave: false,
    });
  });

  it('should take the currency expression into account', () => {
    expect(
      analyze({
        formula: 'employees * 2',
        formulaCurrencyCode: 'accountOwner.userEmail',
      }).isComputableOnSave,
    ).toBe(false);
  });

  it('should have no formula when only the currency expression is set', () => {
    expect(analyze({ formulaCurrencyCode: '"USD"' }).hasFormula).toBe(false);
  });
});
