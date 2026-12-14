import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import {
  type AggregateOperations,
  type UniversalViewFieldRelationScope,
  type ViewCalendarLayout,
  type ViewFilterGroupLogicalOperator,
  type ViewFilterOperand,
  type ViewKey,
  type ViewOpenRecordIn,
  type ViewPresetFilter,
  type ViewSortDirection,
  type ViewType,
} from '@/types';

export type ViewManifestFilterValue =
  | string
  | string[]
  | boolean
  | number
  | Record<string, unknown>;

export type ViewFieldManifest = SyncableEntityOptions & {
  fieldMetadataUniversalIdentifier: string;
  isVisible?: boolean;
  size?: number;
  position: number;
  aggregateOperation?: AggregateOperations;
  viewFieldGroupUniversalIdentifier?: string;
  isCanonical?: boolean;
  relationTargetFieldMetadataUniversalIdentifier?: string;
  relationScope?: UniversalViewFieldRelationScope;
  label?: string;
  conditionalAvailability?: ConditionalEvaluationNode | string;
};

export type StandaloneViewFieldManifest = ViewFieldManifest & {
  viewUniversalIdentifier: string;
};

export type ViewFilterManifest = SyncableEntityOptions & {
  fieldMetadataUniversalIdentifier: string;
  operand: ViewFilterOperand;
  value: ViewManifestFilterValue;
  subFieldName?: string;
  relationTargetFieldMetadataUniversalIdentifier?: string;
  viewFilterGroupUniversalIdentifier?: string;
  positionInViewFilterGroup?: number;
};

export type ViewFilterGroupManifest = SyncableEntityOptions & {
  logicalOperator: ViewFilterGroupLogicalOperator;
  parentViewFilterGroupUniversalIdentifier?: string;
  positionInViewFilterGroup?: number;
};

export type ViewGroupManifest = SyncableEntityOptions & {
  fieldValue: string;
  isVisible?: boolean;
  position: number;
};

export type ViewFieldGroupManifest = SyncableEntityOptions & {
  name?: string;
  position: number;
  isVisible?: boolean;
  isCollapsedByDefault?: boolean;
};

export type ViewSortManifest = SyncableEntityOptions & {
  fieldMetadataUniversalIdentifier: string;
  direction: ViewSortDirection;
  subFieldName?: string;
  relationTargetFieldMetadataUniversalIdentifier?: string;
};

export type ViewManifest = SyncableEntityOptions & {
  name: string;
  objectUniversalIdentifier: string;
  type?: ViewType;
  /**
   * @deprecated View keys (INDEX, FIELDS_WIDGET) are reserved for the
   * engine-owned default views, which the server provisions automatically for
   * every object. This field is ignored: manifest views are always created as
   * additional views.
   */
  key?: ViewKey;
  icon?: string;
  position?: number;
  isCompact?: boolean;
  openRecordIn?: ViewOpenRecordIn;
  mainGroupByFieldMetadataUniversalIdentifier?: string;
  shouldHideEmptyGroups?: boolean;
  shouldDisplayGroupsAsTabs?: boolean;
  presetFilter?: ViewPresetFilter;
  groupLoadLimit?: number;
  anyFieldFilterValue?: string | null;
  kanbanColumnWidth?: number | null;
  kanbanAggregateOperation?: AggregateOperations;
  kanbanAggregateOperationFieldMetadataUniversalIdentifier?: string;
  calendarLayout?: ViewCalendarLayout;
  calendarFieldMetadataUniversalIdentifier?: string;
  calendarEndFieldMetadataUniversalIdentifier?: string;
  listPinnedFieldMetadataUniversalIdentifier?: string;
  fields?: ViewFieldManifest[];
  filters?: ViewFilterManifest[];
  filterGroups?: ViewFilterGroupManifest[];
  groups?: ViewGroupManifest[];
  fieldGroups?: ViewFieldGroupManifest[];
  sorts?: ViewSortManifest[];
};
