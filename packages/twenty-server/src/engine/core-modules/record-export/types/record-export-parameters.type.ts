import {
  type ObjectRecordFilter,
  type ObjectRecordOrderBy,
} from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type ViewDraftInput } from 'src/engine/metadata-modules/view/dtos/inputs/view-draft.input';

export type RecordExportParameters = {
  objectMetadataId: string;
  fieldMetadataIds?: string[];
  view?: ViewDraftInput;
  filter?: ObjectRecordFilter;
  orderBy?: ObjectRecordOrderBy;
  timeZone?: string;
};
