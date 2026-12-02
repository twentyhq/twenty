import {
  type AggregateOperations,
  type PageLayoutType,
  type ViewCalendarLayout,
  type ViewFilterGroupLogicalOperator,
  type ViewFilterOperand,
  type ViewSortDirection,
} from 'twenty-shared/types';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type PageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-layout.type';
import { type PageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility.type';
import { type RecordTableWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/record-table-widget-layout.type';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';

export type PageLayoutWidgetToolWidgetOutput = Pick<
  FlatPageLayoutWidget,
  'id' | 'title' | 'type' | 'pageLayoutTabId' | 'position'
> & {
  pageLayoutId: string;
  pageLayoutType: PageLayoutType;
  pageObjectName: string | null;
  layout: PageLayoutWidgetLayout | null;
  fieldName: string | null;
  nestedRelationFieldName: string | null;
  isUIEditable: boolean | null;
  visibility: PageLayoutWidgetVisibility;
  configuration: Record<string, unknown>;
};

export type PageLayoutWidgetToolColumnRelationScopeOutput = {
  filters: {
    id: string;
    fieldName: string;
    operand: ViewFilterOperand;
    value: ViewFilterValue;
    subFieldName: string | null;
    relationTargetFieldName: string | null;
    filterGroupId: string | null;
  }[];
  filterGroups: {
    id: string;
    logicalOperator: ViewFilterGroupLogicalOperator;
    parentFilterGroupId: string | null;
  }[];
  sorts: {
    fieldName: string;
    direction: ViewSortDirection;
    subFieldName: string | null;
    relationTargetFieldName: string | null;
  }[];
  limit: number | null;
  aggregateOperation: AggregateOperations | null;
};

export type PageLayoutWidgetToolViewOutput = {
  objectName: string;
  layout: RecordTableWidgetLayout;
  mainGroupByFieldName: string | null;
  shouldHideEmptyGroups: boolean;
  calendarFieldName: string | null;
  calendarEndFieldName: string | null;
  calendarLayout: ViewCalendarLayout | null;
  kanbanAggregateOperation: AggregateOperations | null;
  kanbanAggregateOperationFieldName: string | null;
  kanbanColumnWidth: number | null;
  isScopedToCurrentRecord: boolean;
  fields: {
    fieldName: string;
    label: string;
    isVisible: boolean;
    size: number;
    aggregateOperation: AggregateOperations | null;
    relationTargetFieldName: string | null;
    relationScope: PageLayoutWidgetToolColumnRelationScopeOutput | null;
    extraColumnId?: string;
  }[];
  filters: {
    id: string;
    fieldName: string;
    operand: ViewFilterOperand;
    value: ViewFilterValue;
    subFieldName: string | null;
    relationTargetFieldName: string | null;
    filterGroupId: string | null;
  }[];
  filterGroups: {
    id: string;
    logicalOperator: ViewFilterGroupLogicalOperator;
    parentFilterGroupId: string | null;
  }[];
  sorts: {
    fieldName: string;
    direction: ViewSortDirection;
    subFieldName: string | null;
    relationTargetFieldName: string | null;
  }[];
};

export type PageLayoutWidgetToolOutput = {
  widget: PageLayoutWidgetToolWidgetOutput;
  view: PageLayoutWidgetToolViewOutput | null;
  viewUnavailableReason: string | null;
};
