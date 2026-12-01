/* @license Enterprise */

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

export type AccessGroupRecordScan = {
  objectMetadataId: string;
  flatObjectMetadata: FlatObjectMetadata;
  recordSQLCondition: SQLCondition | undefined;
};
