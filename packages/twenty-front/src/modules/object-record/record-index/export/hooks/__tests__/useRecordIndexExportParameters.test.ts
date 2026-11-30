import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type ContextStoreTargetedRecordsRule } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { currentRecordFieldsComponentState } from '@/object-record/record-field/states/currentRecordFieldsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexExportParameters } from '@/object-record/record-index/export/hooks/useRecordIndexExportParameters';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { renderHook } from '@testing-library/react';
import { isDefined } from 'twenty-shared/utils';
import {
  FeatureFlagKey,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import { getJestMetadataAndApolloMocksAndCommandMenuWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksAndCommandMenuWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock(
  '@/object-record/object-options-dropdown/hooks/useObjectOptionsForBoard',
  () => ({
    useObjectOptionsForBoard: () => ({ hiddenBoardFields: [] }),
  }),
);

describe('useRecordIndexExportParameters', () => {
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const getField = ({
    objectMetadataItem,
    fieldName,
  }: {
    objectMetadataItem: typeof person;
    fieldName: string;
  }) => {
    const field = objectMetadataItem.fields.find(
      ({ name }) => name === fieldName,
    );

    if (!isDefined(field)) {
      throw new Error(`Field ${fieldName} not found`);
    }

    return field;
  };
  const name = getField({ objectMetadataItem: person, fieldName: 'name' });
  const city = getField({ objectMetadataItem: person, fieldName: 'city' });
  const emails = getField({ objectMetadataItem: person, fieldName: 'emails' });
  const personCompany = getField({
    objectMetadataItem: person,
    fieldName: 'company',
  });
  const companyName = getField({
    objectMetadataItem: company,
    fieldName: 'name',
  });

  const exportParameters = (selection: ContextStoreTargetedRecordsRule) => {
    const wrapper = getJestMetadataAndApolloMocksAndCommandMenuWrapper({
      apolloMocks: [],
      componentInstanceId: 'recordIndexId',
      contextStoreTargetedRecordsRule: selection,
      contextStoreCurrentObjectMetadataNameSingular: 'person',
      onInitializeJotaiStore: (store) => {
        store.set(currentWorkspaceState.atom, {
          ...mockCurrentWorkspace,
          featureFlags: [
            { key: FeatureFlagKey.IS_LOOKUP_COLUMNS_ENABLED, value: true },
          ],
        });
        store.set(
          currentRecordFieldsComponentState.atomFamily({
            instanceId: 'recordIndexId',
          }),
          [
            {
              id: 'name-column',
              fieldMetadataItemId: name.id,
              position: 1,
              isVisible: true,
              size: 100,
            },
            {
              id: 'city-column',
              fieldMetadataItemId: city.id,
              position: 0,
              isVisible: true,
              size: 100,
              label: 'Town',
            },
            {
              id: 'emails-column',
              fieldMetadataItemId: emails.id,
              position: 2,
              isVisible: false,
              size: 100,
            },
            {
              id: 'company-name-column',
              fieldMetadataItemId: personCompany.id,
              position: 3,
              isVisible: true,
              isCanonical: false,
              size: 100,
              relationTargetFieldMetadataId: companyName.id,
            },
          ],
        );
        store.set(
          currentRecordFiltersComponentState.atomFamily({
            instanceId: 'recordIndexId',
          }),
          [
            {
              id: 'city-filter',
              fieldMetadataId: city.id,
              operand: ViewFilterOperand.CONTAINS,
              value: 'Paris',
              displayValue: 'Paris',
              type: 'TEXT',
              label: 'City',
            },
          ],
        );
        store.set(
          currentRecordSortsComponentState.atomFamily({
            instanceId: 'recordIndexId',
          }),
          [
            {
              id: 'city-sort',
              fieldMetadataId: city.id,
              direction: ViewSortDirection.DESC,
            },
          ],
        );
        store.set(
          anyFieldFilterValueComponentState.atomFamily({
            instanceId: 'recordIndexId',
          }),
          'acme',
        );
      },
    });

    return renderHook(
      () =>
        useRecordIndexExportParameters({
          objectMetadataItem: person,
          recordIndexId: 'recordIndexId',
        }),
      { wrapper },
    ).result;
  };

  it('sends the view as shown, unsaved changes and lookup columns included', () => {
    const result = exportParameters({
      mode: 'selection',
      selectedRecordIds: [],
    });

    expect(result.current).toEqual({
      objectMetadataId: person.id,
      view: {
        viewFields: [
          { fieldMetadataId: city.id, label: 'Town' },
          { fieldMetadataId: name.id, label: undefined },
          {
            fieldMetadataId: personCompany.id,
            relationTargetFieldMetadataId: companyName.id,
            label: undefined,
          },
        ],
        viewFilters: [
          expect.objectContaining({
            id: 'city-filter',
            fieldMetadataId: city.id,
            operand: ViewFilterOperand.CONTAINS,
            value: 'Paris',
          }),
        ],
        viewFilterGroups: [],
        viewSorts: [
          expect.objectContaining({
            fieldMetadataId: city.id,
            direction: ViewSortDirection.DESC,
          }),
        ],
        anyFieldFilterValue: 'acme',
        presetFilter: undefined,
      },
      filter: {},
      timeZone: expect.any(String),
    });
  });

  it('narrows the view to explicitly selected records', () => {
    const result = exportParameters({
      mode: 'selection',
      selectedRecordIds: ['first', 'second'],
    });

    expect(result.current.filter).toEqual({ id: { in: ['first', 'second'] } });
  });

  it('keeps exclusions when all records are selected', () => {
    const result = exportParameters({
      mode: 'exclusion',
      excludedRecordIds: ['excluded'],
    });

    expect(result.current.filter).toEqual({
      not: { id: { in: ['excluded'] } },
    });
  });
});
