/* @license Enterprise */

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export type WorkspaceMemberRelationValueLookup = {
  workspaceMemberFlatObjectMetadata: FlatObjectMetadata;
  relatedFlatObjectMetadata: FlatObjectMetadata;
  workspaceMemberColumnName: string;
  relatedColumnName: string;
  valueColumnName: string;
  filter: { columnName: string; values: string[] } | null;
};
