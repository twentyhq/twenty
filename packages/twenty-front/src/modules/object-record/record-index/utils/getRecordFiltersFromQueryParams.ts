import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';

export const getRecordFiltersFromQueryParams = ({
  filterGroupRecordFilters,
  viewFilters,
  fieldMetadataItems,
}: {
  filterGroupRecordFilters: RecordFilter[];
  viewFilters: ViewFilter[];
  fieldMetadataItems: FieldMetadataItem[];
}): RecordFilter[] => [
  ...filterGroupRecordFilters,
  ...mapViewFiltersToFilters(viewFilters, fieldMetadataItems),
];
