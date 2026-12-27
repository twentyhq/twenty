import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ViewFilterOperand } from 'twenty-shared/types';

import { useGetRecordFilterDisplayValue } from '@/object-record/record-filter/hooks/useGetRecordFilterDisplayValue';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { messages } from '~/locales/generated/en';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
});

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <BaseWrapper>{children}</BaseWrapper>
  </I18nProvider>
);

const buildActorSourceFilter = (
  sourceIds: string[],
  displayValue: string,
): RecordFilter => ({
  id: 'actor-source-filter',
  fieldMetadataId: 'created-by-field',
  value: JSON.stringify(sourceIds),
  displayValue,
  type: 'ACTOR',
  operand: ViewFilterOperand.IS,
  label: 'Created by',
  subFieldName: 'source',
});

const renderGetRecordFilterDisplayValue = () =>
  renderHook(() => useGetRecordFilterDisplayValue(), { wrapper: Wrapper })
    .result.current.getRecordFilterDisplayValue;

describe('useGetRecordFilterDisplayValue', () => {
  describe('actor source filters', () => {
    it('displays the label of every known source', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(
          buildActorSourceFilter(['EMAIL', 'API'], 'stored label'),
        ),
      ).toBe('API, Email');
    });

    it('keeps the stored label for a source that has no filter option', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(buildActorSourceFilter(['AGENT'], 'Agent')),
      ).toBe('Agent');
    });

    it('keeps the stored label when known and unknown sources are mixed', () => {
      const getRecordFilterDisplayValue = renderGetRecordFilterDisplayValue();

      expect(
        getRecordFilterDisplayValue(
          buildActorSourceFilter(
            ['EMAIL', 'APPLICATION'],
            'Email, Application',
          ),
        ),
      ).toBe('Email, Application');
    });
  });

  it.each([
    { value: 'true', expected: 'True' },
    { value: 'false', expected: 'False' },
  ])('displays $expected for a saved yes/no filter', ({ value, expected }) => {
    expect(
      renderGetRecordFilterDisplayValue()({
        id: 'boolean-filter',
        fieldMetadataId: 'boolean-field',
        value,
        displayValue: value,
        type: 'BOOLEAN',
        operand: ViewFilterOperand.IS,
        label: 'Good with kids',
      }),
    ).toBe(expected);
  });

  it.each([
    { countries: ['France', 'Spain'], expected: 'France, Spain' },
    {
      countries: ['France', 'Spain', 'Italy', 'Peru', 'Chile', 'Japan'],
      expected: '6 countries',
    },
  ])('displays $expected for a country filter', ({ countries, expected }) => {
    const value = JSON.stringify(countries);

    expect(
      renderGetRecordFilterDisplayValue()({
        id: 'country-filter',
        fieldMetadataId: 'address-field',
        value,
        displayValue: value,
        type: 'ADDRESS',
        operand: ViewFilterOperand.CONTAINS,
        label: 'Address',
        subFieldName: 'addressCountry',
      }),
    ).toBe(expected);
  });
});
