import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRecordFiltersFromQueryParams } from '@/object-record/record-index/utils/getRecordFiltersFromQueryParams';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const companyObjectMetadataItem = getTestEnrichedObjectMetadataItemsMock().find(
  (item) => item.nameSingular === 'company',
);

if (!isDefined(companyObjectMetadataItem)) {
  throw new Error('Missing company object metadata mock');
}

const nameFieldMetadataItem = companyObjectMetadataItem.fields.find(
  (field) => field.name === 'name',
);

if (!isDefined(nameFieldMetadataItem)) {
  throw new Error('Missing company name field mock');
}

describe('getRecordFiltersFromQueryParams', () => {
  it('should put filter group filters first, then the mapped URL filters', () => {
    const filterGroupRecordFilter: RecordFilter = {
      id: 'filter-group-filter',
      fieldMetadataId: nameFieldMetadataItem.id,
      value: 'acme',
      displayValue: 'acme',
      type: 'TEXT',
      operand: ViewFilterOperand.IS,
      label: 'Name',
      recordFilterGroupId: 'filter-group',
    };

    const recordFilters = getRecordFiltersFromQueryParams({
      filterGroupRecordFilters: [filterGroupRecordFilter],
      viewFilters: [
        {
          id: 'url-filter',
          fieldMetadataId: nameFieldMetadataItem.id,
          operand: ViewFilterOperand.CONTAINS,
          value: 'goo',
          displayValue: 'goo',
        },
      ],
      fieldMetadataItems: companyObjectMetadataItem.fields,
    });

    expect(recordFilters).toEqual([
      filterGroupRecordFilter,
      expect.objectContaining({
        id: 'url-filter',
        fieldMetadataId: nameFieldMetadataItem.id,
        value: 'goo',
      }),
    ]);
  });

  it('should drop URL filters whose field is unknown', () => {
    expect(
      getRecordFiltersFromQueryParams({
        filterGroupRecordFilters: [],
        viewFilters: [
          {
            id: 'unknown-field-filter',
            fieldMetadataId: 'unknown-field-id',
            operand: ViewFilterOperand.CONTAINS,
            value: 'goo',
            displayValue: 'goo',
          },
        ],
        fieldMetadataItems: companyObjectMetadataItem.fields,
      }),
    ).toEqual([]);
  });
});
