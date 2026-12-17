import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type PersistedRecordFilter } from '@/object-record/record-filter/types/PersistedRecordFilter';
import { isDefined } from 'twenty-shared/utils';
import { appendNestedUrlFilterGroupsToQueryParams } from './appendNestedUrlFilterGroupsToQueryParams';
import { mapRecordFilterToUrlFilter } from './mapRecordFilterToUrlFilter';
import { mapRecordFilterGroupToUrlFilterGroup } from './mapRecordFilterGroupToUrlFilterGroup';

export const buildFilterQueryParams = ({
  recordFilters = [],
  recordFilterGroups = [],
  objectMetadataItem,
  fieldMetadataItemByIdMap,
}: {
  recordFilters?: PersistedRecordFilter[];
  recordFilterGroups?: RecordFilterGroup[];
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItemByIdMap: Map<string, FieldMetadataItem>;
}): URLSearchParams => {
  const params = new URLSearchParams();

  const rootGroup = recordFilterGroups.find(
    (group) => !isDefined(group.parentRecordFilterGroupId),
  );

  if (isDefined(rootGroup)) {
    const urlFilterGroup = mapRecordFilterGroupToUrlFilterGroup({
      recordFilterGroupId: rootGroup.id,
      allRecordFilters: recordFilters,
      allRecordFilterGroups: recordFilterGroups,
      objectMetadataItem,
      fieldMetadataItemByIdMap,
    });

    if (isDefined(urlFilterGroup)) {
      params.set('filterGroup[operator]', urlFilterGroup.operator);

      if (isDefined(urlFilterGroup.filters)) {
        for (const [index, filter] of urlFilterGroup.filters.entries()) {
          params.set(`filterGroup[filters][${index}][field]`, filter.field);
          params.set(`filterGroup[filters][${index}][op]`, filter.op);
          params.set(`filterGroup[filters][${index}][value]`, filter.value);
          if (isDefined(filter.subField)) {
            params.set(
              `filterGroup[filters][${index}][subField]`,
              filter.subField,
            );
          }
          if (isDefined(filter.relationTargetField)) {
            params.set(
              `filterGroup[filters][${index}][relationTargetField]`,
              filter.relationTargetField,
            );
          }
        }
      }

      if (isDefined(urlFilterGroup.groups)) {
        appendNestedUrlFilterGroupsToQueryParams(
          urlFilterGroup.groups,
          'filterGroup[groups]',
          params,
        );
      }
    }
  }

  const parentlessFilters = recordFilters.filter(
    (filter) => !isDefined(filter.recordFilterGroupId),
  );

  for (const filter of parentlessFilters) {
    const urlFilter = mapRecordFilterToUrlFilter({
      recordFilter: filter,
      objectMetadataItem,
      fieldMetadataItemByIdMap,
    });

    if (isDefined(urlFilter)) {
      const fieldName = [
        urlFilter.field,
        urlFilter.relationTargetField,
        urlFilter.subField,
      ]
        .filter(isDefined)
        .join('.');

      params.append(`filter[${fieldName}][${urlFilter.op}]`, urlFilter.value);
    }
  }

  return params;
};
