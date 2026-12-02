import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';
import { compileFormulaExpression, isDefined } from 'twenty-shared/utils';

import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { useFormulaExpressionAnalysis } from '@/settings/data-model/fields/forms/formula/hooks/useFormulaExpressionAnalysis';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

jest.mock('twenty-shared/utils', () => {
  const actualUtils = jest.requireActual('twenty-shared/utils');

  return {
    ...actualUtils,
    compileFormulaExpression: jest.fn(actualUtils.compileFormulaExpression),
  };
});

const compileFormulaExpressionMock = jest.mocked(compileFormulaExpression);

const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const companyObjectMetadataItem = objectMetadataItems.find(
  ({ nameSingular }) => nameSingular === 'company',
);

if (!isDefined(companyObjectMetadataItem)) {
  throw new Error('Missing company object metadata mock');
}

const renderAnalysisHook = (
  values: SettingsDataModelFieldFormulaFormValues,
) => {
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
    ({ objectMetadataItem }) => ({
      analysis: useFormulaExpressionAnalysis({ objectMetadataItem }),
      form: useFormContext<SettingsDataModelFieldFormulaFormValues>(),
    }),
    {
      wrapper: FormWrapper,
      initialProps: { objectMetadataItem: companyObjectMetadataItem },
    },
  );
};

const renderAnalysis = (values: SettingsDataModelFieldFormulaFormValues) =>
  renderAnalysisHook(values).result.current.analysis;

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

  describe('compilation reuse', () => {
    beforeEach(() => {
      compileFormulaExpressionMock.mockClear();
    });

    it('should not compile again when nothing changes', () => {
      const { rerender } = renderAnalysisHook({
        formula: 'employees * 2',
        formulaEvaluation: 'QUERY_TIME',
      });
      const compileCount = compileFormulaExpressionMock.mock.calls.length;

      rerender({ objectMetadataItem: companyObjectMetadataItem });

      expect(compileFormulaExpressionMock).toHaveBeenCalledTimes(compileCount);
    });

    it('should compile again when the mode changes', () => {
      const { result } = renderAnalysisHook({
        formula: 'employees * 2',
        formulaEvaluation: 'QUERY_TIME',
      });

      result.current.analysis.compileExpression('employees * 2');
      result.current.analysis.compileExpression('employees * 2');
      const compileCount = compileFormulaExpressionMock.mock.calls.length;

      act(() => {
        result.current.form.setValue('formulaEvaluation', 'STORED');
      });
      result.current.analysis.compileExpression('employees * 2');
      result.current.analysis.compileExpression('employees * 2');

      expect(compileFormulaExpressionMock).toHaveBeenCalledTimes(
        compileCount + 1,
      );
      expect(compileFormulaExpressionMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          expression: 'employees * 2',
          evaluation: 'STORED',
        }),
      );
    });

    it('should compile again when the object metadata item reference changes', () => {
      const { rerender } = renderAnalysisHook({
        formula: 'employees * 2',
        formulaEvaluation: 'QUERY_TIME',
      });
      const compileCount = compileFormulaExpressionMock.mock.calls.length;

      rerender({ objectMetadataItem: { ...companyObjectMetadataItem } });

      expect(compileFormulaExpressionMock.mock.calls.length).toBeGreaterThan(
        compileCount,
      );
    });
  });
});
