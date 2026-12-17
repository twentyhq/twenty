import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type RecordIndexViewScope } from '@/object-record/record-index/types/RecordIndexViewScope';
import { type Atom } from 'jotai';
import { type ColumnDefinition } from '@/object-record/record-table/types/ColumnDefinition';
import { createRequiredContext } from '~/utils/createRequiredContext';
import {
  type ObjectRecordsPermissions,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';

export type RecordIndexContextValue = {
  indexIdentifierUrl: (recordId: string) => string;
  onIndexRecordsLoaded: () => void;
  objectNamePlural: string;
  objectNameSingular: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
  recordIndexId: string;
  viewBarInstanceId: string;
  recordFieldByFieldMetadataItemId: Record<string, RecordField>;
  labelIdentifierFieldMetadataItem: FieldMetadataItem | undefined;
  fieldMetadataItemByFieldMetadataItemId: Record<string, FieldMetadataItem>;
  fieldDefinitionByFieldMetadataItemId: Record<
    string,
    ColumnDefinition<FieldMetadata>
  >;
  recordLimit?: number;
  scopeFilter?: RecordGqlOperationFilter;
  viewScopeAtom?: Atom<RecordIndexViewScope | undefined>;
};

export const [
  RecordIndexContextProvider,
  useRecordIndexContextOrThrow,
  useRecordIndexContextOrUndefined,
] = createRequiredContext<RecordIndexContextValue>('RecordIndexContext');
