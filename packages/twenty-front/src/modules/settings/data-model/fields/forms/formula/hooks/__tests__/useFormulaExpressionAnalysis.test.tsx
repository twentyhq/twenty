import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { useFormulaExpressionAnalysis } from '@/settings/data-model/fields/forms/formula/hooks/useFormulaExpressionAnalysis';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyObjectMetadataItem = objectMetadataItems.find(
  ({ nameSingular }) => nameSingular === 'company',
);

if (!isDefined(companyObjectMetadataItem)) {
  throw new Error('Missing company object metadata mock');
}

const renderAnalysis = (values: SettingsDataModelFieldFormulaFormValues) => {
  const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
    objectMetadataItems,
  });

  const FormWrapper = ({ children }: { children: ReactNode }) => {
    const formConfig = useForm<SettingsDataModelFieldFormulaFormValues>({
      defaultValues: values,
    });

    return (
      <MetadataWrapper>
        {/* oxlint-disable-next-line react/jsx-props-no-spreading */}
        <FormProvider {...formConfig}>{children}</FormProvider>
      </MetadataWrapper>
    );
  };

  return renderHook(
    () =>
      useFormulaExpressionAnalysis({
        objectMetadataItem: companyObjectMetadataItem,
      }),
    { wrapper: FormWrapper },
  ).result.current;
};

describe('useFormulaExpressionAnalysis', () => {
  it('should compute a formula on read when no mode is chosen', () => {
    const analysis = renderAnalysis({ formula: 'employees * 2' });

    expect(analysis.hasFormula).toBe(true);
    expect(analysis.isAggregating).toBe(false);
    expect(analysis.isComputableOnSave).toBe(true);
    expect(analysis.evaluation).toBe('QUERY_TIME');
  });

  it('should keep the chosen mode of a formula that does not aggregate', () => {
    const analysis = renderAnalysis({
      formula: 'employees * 2',
      formulaEvaluation: 'WRITE_TIME',
    });

    expect(analysis.evaluation).toBe('WRITE_TIME');
  });

  it('should compute an aggregate in the background, whatever mode is chosen', () => {
    const analysis = renderAnalysis({
      formula: 'count(people)',
      formulaEvaluation: 'QUERY_TIME',
    });

    expect(analysis.isAggregating).toBe(true);
    expect(analysis.isComputableOnSave).toBe(false);
    expect(analysis.evaluation).toBe('STORED');
  });

  it('should not compute on save a formula that reads a related record', () => {
    const analysis = renderAnalysis({
      formula: 'accountOwner.userEmail',
    });

    expect(analysis.compileExpression('accountOwner.userEmail').isValid).toBe(
      true,
    );
    expect(analysis.isAggregating).toBe(false);
    expect(analysis.isComputableOnSave).toBe(false);
  });

  it('should take the currency expression into account', () => {
    const analysis = renderAnalysis({
      formula: 'employees * 2',
      formulaCurrencyCode: 'accountOwner.userEmail',
    });

    expect(analysis.isComputableOnSave).toBe(false);
  });

  it('should have no formula when only the currency expression is set', () => {
    const analysis = renderAnalysis({ formulaCurrencyCode: '"USD"' });

    expect(analysis.hasFormula).toBe(false);
  });

  it('should compile an expression against the chosen mode', () => {
    const analysis = renderAnalysis({
      formula: 'count(people)',
      formulaEvaluation: 'QUERY_TIME',
    });

    expect(analysis.compileExpression('count(people)')).toMatchObject({
      isValid: false,
      errorCode: 'AGGREGATE_IN_LIVE_FORMULA',
    });
    expect(analysis.compileExpression('employees * 2').isValid).toBe(true);
  });

  it('should tell which expressions aggregate related records', () => {
    const analysis = renderAnalysis({});

    expect(analysis.isAggregatingExpression('count(people)')).toBe(true);
    expect(analysis.isAggregatingExpression('employees * 2')).toBe(false);
    expect(analysis.isAggregatingExpression('missing * 2')).toBe(false);
    expect(analysis.isAggregatingExpression('')).toBe(false);
  });
});
