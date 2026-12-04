import { type ContextStoreRecordShowParentView } from '@/context-store/types/ContextStoreRecordShowParentView';
import { type ContextStoreTargetedRecordsRule } from '@/context-store/types/ContextStoreTargetedRecordsRule';
import { type ContextStoreViewType } from '@/context-store/types/ContextStoreViewType';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import {
  type CommandMenuCoreObjectName,
  type ContextStorePageType,
} from 'twenty-shared/types';

export type ContextStoreEntry = {
  anyFieldFilterValue: string;
  currentCoreObjectName: CommandMenuCoreObjectName | null;
  currentObjectMetadataItemId: string | undefined;
  currentPageType: ContextStorePageType | null;
  currentViewId: string | undefined;
  currentViewType: ContextStoreViewType | null;
  filterGroups: RecordFilterGroup[];
  filters: RecordFilter[];
  numberOfSelectedRecords: number;
  recordIdsInSelectionOrder: string[];
  recordShowParentView: ContextStoreRecordShowParentView | undefined | null;
  targetedRecordsRule: ContextStoreTargetedRecordsRule;
};
