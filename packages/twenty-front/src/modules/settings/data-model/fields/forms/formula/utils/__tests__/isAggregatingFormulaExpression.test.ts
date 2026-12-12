import { compileFormulaExpression, isDefined } from 'twenty-shared/utils';

import { type FormulaExpressionCompiler } from '@/settings/data-model/fields/forms/formula/types/FormulaExpressionCompiler';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { isAggregatingFormulaExpression } from '@/settings/data-model/fields/forms/formula/utils/isAggregatingFormulaExpression';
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

const isAggregating = (expression: string) =>
  isAggregatingFormulaExpression({ expression, fields, compile });

describe('isAggregatingFormulaExpression', () => {
  it('should tell an aggregate of related records', () => {
    expect(isAggregating('count(people)')).toBe(true);
  });

  it('should not flag a formula on the record itself', () => {
    expect(isAggregating('employees * 2')).toBe(false);
  });

  it('should not flag an invalid or empty expression', () => {
    expect(isAggregating('missing * 2')).toBe(false);
    expect(isAggregating('')).toBe(false);
  });
});
