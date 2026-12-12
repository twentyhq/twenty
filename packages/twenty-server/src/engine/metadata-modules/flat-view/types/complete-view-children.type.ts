import {
  type AggregateOperations,
  type ViewFilterGroupLogicalOperator,
  type ViewFilterOperand,
  type ViewSortDirection,
} from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { type ViewFieldRelationScopeInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/view-field-relation-scope.input';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';

// Children specs with field names already resolved to fieldMetadataId
export type CompleteViewFieldSpec = {
  fieldMetadataId: string;
  isCanonical?: boolean;
  relationTargetFieldMetadataId?: string;
  relationScope?: ViewFieldRelationScopeInput | null;
  isVisible?: boolean;
  size?: number;
  aggregateOperation?: AggregateOperations | null;
  label?: string | null;
};

// `id` is an existing filter group id, or a caller-chosen key for a new group
export type CompleteViewFilterGroupSpec = {
  id: string;
  logicalOperator: ViewFilterGroupLogicalOperator;
  parentFilterGroupId?: string;
};

export type CompleteViewFilterSpec = {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string;
  operand: ViewFilterOperand;
  value: ViewFilterValue;
  subFieldName?: string;
  filterGroupId?: string;
};

export type CompleteViewSortSpec = {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string;
  direction: ViewSortDirection;
  subFieldName?: string;
};

export type CompleteViewGroupSpec = {
  fieldValue: string;
  isVisible: boolean;
};

export type CompleteViewChildrenMaps = Pick<
  AllFlatEntityMaps,
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFilterMaps'
  | 'flatViewFilterGroupMaps'
  | 'flatViewSortMaps'
  | 'flatViewGroupMaps'
  | 'flatViewFieldGroupMaps'
>;

export type CompleteViewChildrenFlatOperations = {
  viewField?: FlatEntityToCreateDeleteUpdate<'viewField'>;
  viewFilterGroup?: FlatEntityToCreateDeleteUpdate<'viewFilterGroup'>;
  viewFilter?: FlatEntityToCreateDeleteUpdate<'viewFilter'>;
  viewSort?: FlatEntityToCreateDeleteUpdate<'viewSort'>;
  viewGroup?: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
};
